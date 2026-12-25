"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff, PhoneOff } from "lucide-react";
import { GoogleGenAI, Modality } from "@google/genai";
import type { DialectId } from "@/db/schema";

const WORKLET_PROCESSOR_SOURCE = `
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(2048);
    this.offset = 0;
  }
  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const channel = input[0];
    let idx = 0;
    while (idx < channel.length) {
      const space = this.buffer.length - this.offset;
      const copyLen = Math.min(space, channel.length - idx);
      this.buffer.set(channel.subarray(idx, idx + copyLen), this.offset);
      this.offset += copyLen;
      idx += copyLen;
      if (this.offset >= this.buffer.length) {
        this.port.postMessage(this.buffer.slice(0));
        this.offset = 0;
      }
    }
    return true;
  }
}
registerProcessor("pcm-capture-processor", PcmCaptureProcessor);
`;

function downsampleTo16k(input: Float32Array, sourceRate: number): Float32Array {
  if (sourceRate <= 16000 || input.length === 0) return input;
  const ratio = sourceRate / 16000;
  const outLength = Math.max(1, Math.round(input.length / ratio));
  const out = new Float32Array(outLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < outLength) {
    const nextOffsetBuffer = Math.min(input.length, Math.round((offsetResult + 1) * ratio));
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer; i += 1) {
      accum += input[i]!;
      count += 1;
    }
    out[offsetResult] =
      count > 0 ? accum / count : input[Math.min(offsetBuffer, input.length - 1)]!;
    offsetResult += 1;
    offsetBuffer = nextOffsetBuffer;
  }
  return out;
}

function floatToPcm16Base64(float32: Float32Array): string {
  const buf = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buf);
  for (let i = 0; i < float32.length; i += 1) {
    const s = Math.max(-1, Math.min(1, float32[i]!));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const count = Math.floor(bytes.length / 2);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    out[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return out;
}

type TranscriptLine = {
  id: number;
  speaker: "you" | "partner" | "system";
  text: string;
  active: boolean;
};

export function LiveVoicePanel({
  dialectId,
  liveUsed,
  onSessionStarted,
}: {
  dialectId: DialectId;
  liveUsed?: number;
  onSessionStarted: () => void;
}) {
  const [status, setStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);

  const mutedRef = useRef(false);
  const errorOccurredRef = useRef(false);
  const connectGenRef = useRef(0);
  const lineIdRef = useRef(1);
  const sessionRef = useRef<{ close?: () => void; sendRealtimeInput?: (p: unknown) => void } | null>(
    null
  );
  const streamRef = useRef<MediaStream | null>(null);
  const ctxInRef = useRef<AudioContext | null>(null);
  const ctxOutRef = useRef<AudioContext | null>(null);
  const workletNodeRef = useRef<AudioNode | null>(null);
  const workletUrlRef = useRef<string | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextPlayTimeRef = useRef(0);

  mutedRef.current = muted;

  const clearPlaybackQueue = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.onended = null;
        src.stop();
      } catch {}
    }
    activeSourcesRef.current.clear();
    nextPlayTimeRef.current = ctxOutRef.current?.currentTime ?? 0;
  }, []);

  const stopSession = useCallback(
    (preserveErrorStatus = false) => {
      connectGenRef.current += 1;
      clearPlaybackQueue();
      try {
        workletNodeRef.current?.disconnect();
      } catch {}
      workletNodeRef.current = null;
      if (workletUrlRef.current) {
        URL.revokeObjectURL(workletUrlRef.current);
        workletUrlRef.current = null;
      }
      try {
        sessionRef.current?.close?.();
      } catch {}
      sessionRef.current = null;
      try {
        streamRef.current?.getTracks().forEach((t) => t.stop());
      } catch {}
      streamRef.current = null;
      try {
        void ctxInRef.current?.close();
      } catch {}
      ctxInRef.current = null;
      try {
        void ctxOutRef.current?.close();
      } catch {}
      ctxOutRef.current = null;
      nextPlayTimeRef.current = 0;
      if (!preserveErrorStatus) {
        setStatus("idle");
      }
    },
    [clearPlaybackQueue]
  );

  useEffect(() => () => stopSession(false), [stopSession]);

  const appendTranscriptChunk = useCallback(
    (speaker: "you" | "partner", chunk: string, finished?: boolean) => {
      if (!chunk) return;
      setTranscript((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.speaker === speaker && last.active) {
          const updated: TranscriptLine = {
            ...last,
            text: last.text + chunk,
            active: !finished,
          };
          return [...prev.slice(0, -1), updated];
        }
        const closed = prev.map((line) => (line.active ? { ...line, active: false } : line));
        const nextLine: TranscriptLine = {
          id: lineIdRef.current++,
          speaker,
          text: chunk,
          active: !finished,
        };
        return [...closed.slice(-15), nextLine];
      });
    },
    []
  );

  const finalizeSpeakerLine = useCallback((speaker?: "you" | "partner") => {
    setTranscript((prev) =>
      prev.map((line) =>
        line.active && (!speaker || line.speaker === speaker) ? { ...line, active: false } : line
      )
    );
  }, []);

  const playPcmChunk = useCallback((b64: string) => {
    const outCtx = ctxOutRef.current;
    if (!outCtx) return;
    const floats = base64Pcm16ToFloat32(b64);
    if (!floats.length) return;
    const buffer = outCtx.createBuffer(1, floats.length, 24000);
    buffer.copyToChannel(floats as Float32Array<ArrayBuffer>, 0);
    const src = outCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(outCtx.destination);
    activeSourcesRef.current.add(src);
    src.onended = () => {
      activeSourcesRef.current.delete(src);
    };
    const startAt = Math.max(outCtx.currentTime, nextPlayTimeRef.current);
    src.start(startAt);
    nextPlayTimeRef.current = startAt + buffer.duration;
  }, []);

  const startLive = async () => {
    const myGen = connectGenRef.current + 1;
    connectGenRef.current = myGen;
    errorOccurredRef.current = false;
    setError(null);
    setTranscript([]);
    setStatus("connecting");
    try {
      const res = await fetch("/api/ai/live-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dialectId }),
      });
      const data = await res.json();
      if (connectGenRef.current !== myGen) return;
      if (!res.ok || !data.token) {
        errorOccurredRef.current = true;
        setError(data.notice ?? data.error ?? "Could not obtain ephemeral Live token.");
        setStatus("error");
        return;
      }
      onSessionStarted();

      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
      if (connectGenRef.current !== myGen) {
        micStream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = micStream;

      const outCtx = new AudioContext({ sampleRate: 24000 });
      ctxOutRef.current = outCtx;
      nextPlayTimeRef.current = outCtx.currentTime;

      const ai = new GoogleGenAI({
        apiKey: data.token,
        httpOptions: { apiVersion: "v1alpha" },
      });

      const liveSession = await ai.live.connect({
        model: `models/${data.model}`,
        config: {
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            if (connectGenRef.current !== myGen) return;
            setStatus("connected");
            setTranscript([
              {
                id: lineIdRef.current++,
                speaker: "system",
                text:
                  "Connected — speak naturally in " +
                  (dialectId === "shami" ? "Shami." : "Algerian Darja."),
                active: false,
              },
            ]);
          },
          onmessage: (msg: {
            serverContent?: {
              interrupted?: boolean;
              turnComplete?: boolean;
              modelTurn?: {
                parts?: Array<{
                  text?: string;
                  inlineData?: { data?: string; mimeType?: string };
                }>;
              };
              outputTranscription?: { text?: string; finished?: boolean };
              inputTranscription?: { text?: string; finished?: boolean };
            };
          }) => {
            const sc = msg.serverContent;
            if (!sc) return;

            if (sc.interrupted) {
              clearPlaybackQueue();
              finalizeSpeakerLine("partner");
              return;
            }

            if (sc.inputTranscription?.text) {
              appendTranscriptChunk(
                "you",
                sc.inputTranscription.text,
                sc.inputTranscription.finished
              );
            }

            const parts = sc.modelTurn?.parts ?? [];
            for (const part of parts) {
              if (part.inlineData?.data && part.inlineData.mimeType?.includes("pcm")) {
                playPcmChunk(part.inlineData.data);
              }
            }

            if (sc.outputTranscription?.text) {
              appendTranscriptChunk(
                "partner",
                sc.outputTranscription.text,
                sc.outputTranscription.finished
              );
            } else {
              for (const part of parts) {
                if (part.text) {
                  appendTranscriptChunk("partner", part.text, sc.turnComplete);
                }
              }
            }

            if (sc.turnComplete) {
              finalizeSpeakerLine();
            }
          },
          onerror: (ev: unknown) => {
            errorOccurredRef.current = true;
            setError(ev instanceof Error ? ev.message : "Live voice WebSocket error.");
            stopSession(true);
            setStatus("error");
          },
          onclose: () => {
            stopSession(errorOccurredRef.current);
          },
        },
      });

      if (connectGenRef.current !== myGen) {
        try {
          (liveSession as { close?: () => void }).close?.();
        } catch {}
        return;
      }

      sessionRef.current = liveSession as unknown as {
        close?: () => void;
        sendRealtimeInput?: (p: unknown) => void;
      };

      // Use native device sample rate and downsample cleanly to 16kHz PCM for Gemini Live.
      const inCtx = new AudioContext();
      ctxInRef.current = inCtx;
      const source = inCtx.createMediaStreamSource(micStream);
      const silentGain = inCtx.createGain();
      silentGain.gain.value = 0;

      const sendChunk = (raw: Float32Array) => {
        if (mutedRef.current || !sessionRef.current?.sendRealtimeInput) return;
        const downsampled = downsampleTo16k(raw, inCtx.sampleRate);
        const pcmB64 = floatToPcm16Base64(downsampled);
        try {
          sessionRef.current.sendRealtimeInput({
            media: { data: pcmB64, mimeType: "audio/pcm;rate=16000" },
          });
        } catch {}
      };

      let attachedWorklet = false;
      if (inCtx.audioWorklet) {
        try {
          const blob = new Blob([WORKLET_PROCESSOR_SOURCE], { type: "application/javascript" });
          const url = URL.createObjectURL(blob);
          workletUrlRef.current = url;
          await inCtx.audioWorklet.addModule(url);
          URL.revokeObjectURL(url);
          workletUrlRef.current = null;
          if (connectGenRef.current !== myGen) return;

          const workletNode = new AudioWorkletNode(inCtx, "pcm-capture-processor", {
            numberOfInputs: 1,
            numberOfOutputs: 1,
            channelCount: 1,
          });
          workletNode.port.onmessage = (ev: MessageEvent<Float32Array>) => {
            if (ev.data) sendChunk(ev.data);
          };
          source.connect(workletNode);
          workletNode.connect(silentGain);
          silentGain.connect(inCtx.destination);
          workletNodeRef.current = workletNode;
          attachedWorklet = true;
        } catch {
          if (workletUrlRef.current) {
            URL.revokeObjectURL(workletUrlRef.current);
            workletUrlRef.current = null;
          }
        }
      }

      if (!attachedWorklet) {
        // Fallback only for environments without AudioWorklet support.
        const processor = inCtx.createScriptProcessor(4096, 1, 1);
        processor.onaudioprocess = (ev) => {
          sendChunk(ev.inputBuffer.getChannelData(0));
        };
        source.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(inCtx.destination);
        workletNodeRef.current = processor;
      }
    } catch (err) {
      errorOccurredRef.current = true;
      stopSession(true);
      setError(err instanceof Error ? err.message : "Microphone or Live session failed.");
      setStatus("error");
    }
  };

  return (
    <div className="nateq-stage flex flex-col items-center gap-4 p-7 text-center">
      <div
        className={`grid h-16 w-16 place-items-center rounded-full border transition-all ${
          status === "connected"
            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-[0_0_30px_var(--accent-glow)]"
            : "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]"
        }`}
      >
        <Mic className={`h-7 w-7 ${status === "connected" && !muted ? "animate-pulse" : ""}`} />
      </div>
      <div>
        <h2 className="m-0 text-[1.2rem] font-semibold">Live Voice Partner</h2>
        <p className="mx-auto mt-1.5 max-w-[30rem] text-[0.8rem] leading-relaxed text-[var(--muted)]">
          Live voice · ready
          {typeof liveUsed === "number" && liveUsed > 0
            ? ` · ${liveUsed} session${liveUsed === 1 ? "" : "s"} today`
            : ""}
        </p>
      </div>

      {status === "connected" ? (
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => setMuted((v) => !v)} className="button button--ghost">
            {muted ? (
              <MicOff className="h-4 w-4 text-[var(--error-strong)]" />
            ) : (
              <Mic className="h-4 w-4 text-[var(--accent)]" />
            )}
            {muted ? "Unmute" : "Mute"}
          </button>
          <button type="button" onClick={() => stopSession(false)} className="button button--danger">
            <PhoneOff className="h-4 w-4" /> End call
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={status === "connecting"}
          onClick={() => void startLive()}
          className="button button--primary"
        >
          {status === "connecting" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
          {status === "connecting" ? "Connecting mic…" : "Start Live Voice Call"}
        </button>
      )}

      {error && (
        <div className="w-full max-w-[32rem] rounded-[12px] border border-[var(--error-line)] bg-[var(--error-soft)] px-4 py-2 text-[0.78rem] text-[var(--error-strong)]">
          {error}
        </div>
      )}

      {transcript.length > 0 && (
        <div className="nateq-card w-full max-w-[32rem] space-y-2 p-3.5 text-left text-[0.8rem]">
          {transcript.map((line) => (
            <div key={line.id} className="leading-[1.7] text-[var(--text-soft)]" dir="auto">
              {line.speaker !== "system" && (
                <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  {line.speaker === "you" ? "You" : "Partner"}
                </span>
              )}
              <span>{line.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

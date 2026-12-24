"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff, PhoneOff } from "lucide-react";
import { GoogleGenAI, Modality } from "@google/genai";
import type { DialectId } from "@/db/schema";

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

export function LiveVoicePanel({
  dialectId,
  liveLimit,
  liveUsed,
  onSessionStarted,
}: {
  dialectId: DialectId;
  liveLimit: number;
  liveUsed: number;
  onSessionStarted: () => void;
}) {
  const [status, setStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string[]>([]);

  const mutedRef = useRef(false);
  const sessionRef = useRef<{ close?: () => void; sendRealtimeInput?: (p: unknown) => void } | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxInRef = useRef<AudioContext | null>(null);
  const ctxOutRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef(0);

  mutedRef.current = muted;

  const stopSession = () => {
    try { sessionRef.current?.close?.(); } catch {}
    sessionRef.current = null;
    try { streamRef.current?.getTracks().forEach((t) => t.stop()); } catch {}
    streamRef.current = null;
    try { void ctxInRef.current?.close(); } catch {}
    ctxInRef.current = null;
    try { void ctxOutRef.current?.close(); } catch {}
    ctxOutRef.current = null;
    nextPlayTimeRef.current = 0;
    setStatus("idle");
  };

  useEffect(() => () => stopSession(), []);

  const playPcmChunk = (b64: string) => {
    const outCtx = ctxOutRef.current;
    if (!outCtx) return;
    const floats = base64Pcm16ToFloat32(b64);
    if (!floats.length) return;
    const buffer = outCtx.createBuffer(1, floats.length, 24000);
    buffer.copyToChannel(floats as Float32Array<ArrayBuffer>, 0);
    const src = outCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(outCtx.destination);
    const startAt = Math.max(outCtx.currentTime, nextPlayTimeRef.current);
    src.start(startAt);
    nextPlayTimeRef.current = startAt + buffer.duration;
  };

  const startLive = async () => {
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
      if (!res.ok || !data.token) {
        setError(data.notice ?? data.error ?? "Could not obtain ephemeral Live token.");
        setStatus("error");
        return;
      }
      onSessionStarted();

      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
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
        },
        callbacks: {
          onopen: () => {
            setStatus("connected");
            setTranscript(["Connected — start speaking slowly in " + (dialectId === "shami" ? "Shami!" : "Algerian Darja!")]);
          },
          onmessage: (msg: {
            serverContent?: {
              modelTurn?: { parts?: Array<{ text?: string; inlineData?: { data?: string; mimeType?: string } }> };
              outputTranscription?: { text?: string };
              inputTranscription?: { text?: string };
            };
          }) => {
            const parts = msg.serverContent?.modelTurn?.parts ?? [];
            for (const part of parts) {
              if (part.inlineData?.data && part.inlineData.mimeType?.includes("pcm")) {
                playPcmChunk(part.inlineData.data);
              }
              if (part.text) {
                setTranscript((prev) => [...prev.slice(-10), part.text!]);
              }
            }
            if (msg.serverContent?.outputTranscription?.text) {
              setTranscript((prev) => [...prev.slice(-10), `Partner: ${msg.serverContent!.outputTranscription!.text}`]);
            }
          },
          onerror: (ev: unknown) => {
            setError(ev instanceof Error ? ev.message : "Live voice WebSocket error.");
            stopSession();
            setStatus("error");
          },
          onclose: () => {
            stopSession();
          },
        },
      });
      sessionRef.current = liveSession as unknown as { close?: () => void; sendRealtimeInput?: (p: unknown) => void };

      // Capture 16kHz PCM mic stream and push to Gemini Live
      const inCtx = new AudioContext({ sampleRate: 16000 });
      ctxInRef.current = inCtx;
      const source = inCtx.createMediaStreamSource(micStream);
      const processor = inCtx.createScriptProcessor(4096, 1, 1);
      processor.onaudioprocess = (ev) => {
        if (mutedRef.current || !sessionRef.current?.sendRealtimeInput) return;
        const inputData = ev.inputBuffer.getChannelData(0);
        const pcmB64 = floatToPcm16Base64(inputData);
        try {
          sessionRef.current.sendRealtimeInput({
            media: { data: pcmB64, mimeType: "audio/pcm;rate=16000" },
          });
        } catch {}
      };
      source.connect(processor);
      processor.connect(inCtx.destination);
    } catch (err) {
      stopSession();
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
        <h2 className="m-0 text-[1.2rem] font-semibold">
          Live Voice Partner (<code className="font-mono text-[0.95rem]">gemini-4-live</code>)
        </h2>
        <p className="mx-auto mt-1.5 max-w-[30rem] text-[0.8rem] leading-relaxed text-[var(--muted)]">
          Real bidirectional mic + spoken reply over a single-use <code className="font-mono">v1alpha</code> ephemeral token ({liveUsed}/{liveLimit} sessions today).
        </p>
      </div>

      {status === "connected" ? (
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => setMuted((v) => !v)} className="button button--ghost">
            {muted ? <MicOff className="h-4 w-4 text-[var(--error-strong)]" /> : <Mic className="h-4 w-4 text-[var(--accent)]" />}
            {muted ? "Unmute" : "Mute"}
          </button>
          <button type="button" onClick={stopSession} className="button button--danger">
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
          {status === "connecting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic className="h-4 w-4" />}
          {status === "connecting" ? "Connecting mic…" : "Start Live Voice Call"}
        </button>
      )}

      {error && (
        <div className="w-full max-w-[32rem] rounded-[12px] border border-[var(--error-line)] bg-[var(--error-soft)] px-4 py-2 text-[0.78rem] text-[var(--error-strong)]">
          {error}
        </div>
      )}

      {transcript.length > 0 && (
        <div className="nateq-card w-full max-w-[32rem] p-3.5 text-left text-[0.78rem] space-y-1">
          {transcript.map((line, i) => (
            <div key={i} className="text-[var(--text-soft)]">{line}</div>
          ))}
        </div>
      )}
    </div>
  );
}

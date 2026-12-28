import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from "@google/genai";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import { ALLOWED_GEMINI_MODELS } from "./models";

export const DEFAULT_LIVE_TTS_SAMPLE_RATE = 24000;
export const DEFAULT_LIVE_TTS_TIMEOUT_MS = 12_000;
export const MAX_LIVE_TTS_PCM_BYTES = DEFAULT_LIVE_TTS_SAMPLE_RATE * 2 * 45; // 45s safety cap
const GENERATION_COMPLETE_GRACE_MS = 150;

const TRACK_PRONUNCIATION_GUIDANCE: Partial<Record<TrackId, string>> = {
  shami:
    "Spoken Levantine Arabic (Shami — Beirut/Damascus/Amman everyday street pronunciation). Strictly NO Modern Standard Arabic (Fusha) drift, NO classical endings, NO tanween unless part of a fixed spoken loanword.",
  algerian:
    "Spoken Algerian Darja (Algiers everyday street pronunciation). Strictly NO Modern Standard Arabic (Fusha) drift, NO Levantine or Egyptian drift, keep authentic Maghrebi vowels and contractions.",
  german:
    "Natural spoken everyday German (clear standard pronunciation with natural cadence and sentence stress, not robotic).",
  bulgarian:
    "Natural spoken everyday Bulgarian (Sofia standard pronunciation with clear vowel reduction and natural stress).",
  lithuanian:
    "Natural spoken everyday Lithuanian (Vilnius standard pronunciation with clear vowel length and natural intonation).",
};

/**
 * Strict verbatim read-aloud system instruction for one-shot gemini-4-live TTS.
 * Prevents intros, outros, commentary, translations, follow-ups, or Fusha drift.
 */
export function buildLiveTtsSystemPrompt(dialectId: TrackId): string {
  const meta = getTrackMeta(dialectId);
  const pack = getPackForTrack(dialectId);
  const guidance =
    TRACK_PRONUNCIATION_GUIDANCE[dialectId] ??
    `Natural spoken ${meta.prompts.liveLabel}.`;

  const lines = [
    "ROLE: You are a silent studio voice-over engine (pure text-to-speech reader).",
    `LANGUAGE & DIALECT: ${guidance}`,
    "STRICT VERBATIM RULES:",
    "- Read ONLY the exact text inside <speak>...</speak> in the user turn, word for word, once.",
    "- Do NOT add any greeting, intro, outro, acknowledgment, filler sound, apology, explanation, or translation.",
    "- Do NOT ask any question, do NOT invite follow-up, and do NOT continue the conversation after reading.",
    "- Do NOT read the <speak> or </speak> tags aloud.",
    pack.features.hasDialectContrast
      ? "- Stay 100% in the requested spoken dialect. ZERO Fusha (MSA) drift and ZERO cross-dialect substitution."
      : `- Stay 100% in natural spoken ${meta.shortName}.`,
    "- Speak clearly at a calm, natural native pace and stop immediately after the final syllable.",
  ];

  return lines.join("\n");
}

/**
 * Wraps the exact target text unambiguously for one-shot verbatim reading.
 */
export function buildLiveTtsUserPrompt(text: string): string {
  return `<speak>${text.trim()}</speak>`;
}

/**
 * Extracts PCM sample rate from mimeType strings like `audio/pcm;rate=24000`.
 * Falls back to 24000 Hz (standard Gemini Live output rate).
 */
export function parsePcmSampleRate(mimeType?: string): number {
  if (!mimeType) return DEFAULT_LIVE_TTS_SAMPLE_RATE;
  const match = mimeType.match(/rate\s*=\s*(\d+)/i);
  if (!match) return DEFAULT_LIVE_TTS_SAMPLE_RATE;
  const parsed = Number(match[1]);
  if (!Number.isFinite(parsed) || parsed < 8000 || parsed > 96000) {
    return DEFAULT_LIVE_TTS_SAMPLE_RATE;
  }
  return Math.floor(parsed);
}

/**
 * Encodes raw little-endian 16-bit signed PCM audio into a valid RIFF/WAVE buffer.
 */
export function encodePcm16ToWav(
  pcmBuffer: Buffer,
  sampleRate = DEFAULT_LIVE_TTS_SAMPLE_RATE,
  numChannels = 1
): Buffer {
  const bitsPerSample = 16;
  const bytesPerSample = bitsPerSample / 8;
  const frameAlign = numChannels * bytesPerSample;
  const alignedLength = pcmBuffer.byteLength - (pcmBuffer.byteLength % frameAlign);
  const data = alignedLength === pcmBuffer.byteLength ? pcmBuffer : pcmBuffer.subarray(0, alignedLength);

  const header = Buffer.alloc(44);
  const byteRate = sampleRate * frameAlign;

  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + data.byteLength, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16); // PCM fmt chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(frameAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(data.byteLength, 40);

  return Buffer.concat([header, data]);
}

export interface LiveTtsSessionLike {
  sendClientContent(params: {
    turns: Array<{ role: string; parts: Array<{ text: string }> }>;
    turnComplete: boolean;
  }): void;
  close(): void;
}

export interface LiveTtsClientLike {
  live: {
    connect(params: {
      model: string;
      config: Record<string, unknown>;
      callbacks: {
        onopen?: () => void;
        onmessage: (msg: LiveServerMessage) => void;
        onerror?: (ev: unknown) => void;
        onclose?: (ev: unknown) => void;
      };
    }): Promise<LiveTtsSessionLike>;
  };
}

export interface LiveTtsResult {
  audioBuffer: Buffer;
  audioBase64: string;
  mimeType: "audio/wav";
  sampleRate: number;
  modelUsed: typeof ALLOWED_GEMINI_MODELS.LIVE;
  voiceName: string;
  latencyMs: number;
}

/**
 * Tight one-shot `gemini-4-live` read-aloud synthesizer.
 * Opens a fresh WebSocket session, sends a single verbatim `<speak>...</speak>` turn,
 * buffers 24kHz PCM16 audio until `turnComplete` (or `generationComplete`), immediately
 * closes the session, and returns a playable RIFF/WAVE buffer.
 */
export async function synthesizeWithLiveTts(params: {
  apiKey: string;
  dialectId: TrackId;
  text: string;
  voiceName: string;
  timeoutMs?: number;
  clientFactory?: (apiKey: string) => LiveTtsClientLike;
}): Promise<LiveTtsResult> {
  const apiKey = params.apiKey.trim();
  if (!apiKey) {
    throw new Error("Missing Gemini API key for Live TTS fallback.");
  }
  const cleanedText = params.text.trim();
  if (!cleanedText) {
    throw new Error("Cannot synthesize empty text with Live TTS.");
  }

  const timeoutMs = params.timeoutMs ?? DEFAULT_LIVE_TTS_TIMEOUT_MS;
  const start = Date.now();
  const model = ALLOWED_GEMINI_MODELS.LIVE;

  const client: LiveTtsClientLike = params.clientFactory
    ? params.clientFactory(apiKey)
    : (new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1alpha" } }) as unknown as {
        live: {
          connect(p: unknown): Promise<Session>;
        };
      } as unknown as LiveTtsClientLike);

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  let sampleRate = DEFAULT_LIVE_TTS_SAMPLE_RATE;
  let session: LiveTtsSessionLike | null = null;
  let settled = false;
  let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
  let genCompleteTimer: ReturnType<typeof setTimeout> | null = null;

  const safeClose = () => {
    if (!session) return;
    const toClose = session;
    session = null;
    try {
      toClose.close();
    } catch {
      // Ignore close errors during teardown.
    }
  };

  const clearTimers = () => {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
      timeoutHandle = null;
    }
    if (genCompleteTimer) {
      clearTimeout(genCompleteTimer);
      genCompleteTimer = null;
    }
  };

  return await new Promise<LiveTtsResult>((resolve, reject) => {
    const finishOk = () => {
      if (settled) return;
      settled = true;
      clearTimers();
      safeClose();

      if (totalBytes === 0) {
        reject(new Error("gemini-4-live returned empty audio."));
        return;
      }

      const rawPcm = Buffer.concat(chunks, totalBytes);
      const wavBuffer = encodePcm16ToWav(rawPcm, sampleRate, 1);
      if (wavBuffer.byteLength <= 44) {
        reject(new Error("gemini-4-live returned incomplete PCM audio."));
        return;
      }

      resolve({
        audioBuffer: wavBuffer,
        audioBase64: wavBuffer.toString("base64"),
        mimeType: "audio/wav",
        sampleRate,
        modelUsed: model,
        voiceName: params.voiceName,
        latencyMs: Date.now() - start,
      });
    };

    const finishError = (err: unknown) => {
      if (settled) return;
      settled = true;
      clearTimers();
      safeClose();
      reject(err instanceof Error ? err : new Error(String(err || "Live TTS failed.")));
    };

    timeoutHandle = setTimeout(() => {
      finishError(new Error(`gemini-4-live TTS timed out after ${timeoutMs}ms.`));
    }, timeoutMs);

    client.live
      .connect({
        model: `models/${model}`,
        config: {
          responseModalities: [Modality.AUDIO],
          temperature: 0,
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: params.voiceName },
            },
          },
          systemInstruction: {
            parts: [{ text: buildLiveTtsSystemPrompt(params.dialectId) }],
          },
        },
        callbacks: {
          onmessage: (msg: LiveServerMessage) => {
            if (settled) return;
            const sc = msg.serverContent;
            if (!sc) return;

            const parts = sc.modelTurn?.parts ?? [];
            for (const part of parts) {
              const inline = part.inlineData;
              if (!inline?.data) continue;
              if (inline.mimeType) {
                sampleRate = parsePcmSampleRate(inline.mimeType);
              }
              const chunk = Buffer.from(inline.data, "base64");
              if (chunk.byteLength === 0) continue;
              totalBytes += chunk.byteLength;
              if (totalBytes > MAX_LIVE_TTS_PCM_BYTES) {
                finishError(new Error("gemini-4-live TTS exceeded maximum audio length."));
                return;
              }
              chunks.push(chunk);
            }

            if (sc.turnComplete) {
              finishOk();
              return;
            }

            if (sc.generationComplete && totalBytes > 0 && !genCompleteTimer) {
              genCompleteTimer = setTimeout(() => {
                finishOk();
              }, GENERATION_COMPLETE_GRACE_MS);
            }
          },
          onerror: (ev: unknown) => {
            if (settled) return;
            const message =
              ev && typeof ev === "object" && "message" in ev
                ? String((ev as { message?: unknown }).message ?? "WebSocket error")
                : "WebSocket error";
            finishError(new Error(`gemini-4-live TTS error: ${message}`));
          },
          onclose: (ev: unknown) => {
            if (settled) return;
            if (totalBytes > 0) {
              finishOk();
              return;
            }
            const reason =
              ev && typeof ev === "object" && "reason" in ev
                ? String((ev as { reason?: unknown }).reason ?? "").trim()
                : "";
            finishError(
              new Error(
                reason
                  ? `gemini-4-live TTS connection closed: ${reason}`
                  : "gemini-4-live TTS connection closed before audio finished."
              )
            );
          },
        },
      })
      .then((connected) => {
        if (settled) {
          try {
            connected.close();
          } catch {
            // Already timed out or errored before connect resolved.
          }
          return;
        }
        session = connected;
        connected.sendClientContent({
          turns: [
            {
              role: "user",
              parts: [{ text: buildLiveTtsUserPrompt(cleanedText) }],
            },
          ],
          turnComplete: true,
        });
      })
      .catch((err) => {
        finishError(err);
      });
  });
}

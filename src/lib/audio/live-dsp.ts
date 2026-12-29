/**
 * Pure audio DSP helpers for Live Voice capture and playback (no DOM dependencies).
 */

export const TARGET_CAPTURE_RATE = 16000;
export const DEFAULT_PLAYBACK_RATE = 24000;
export const INITIAL_JITTER_LOOKAHEAD_SEC = 0.05;
export const SILENCE_RMS_THRESHOLD = 0.008;
export const SILENCE_HANGOVER_MS = 200;
export const SILENCE_END_MS = 1500;

/**
 * Parses `rate=(\d+)` from Gemini Live `inlineData.mimeType` strings
 * (e.g. `audio/pcm;rate=24000`). Defaults to 24000 Hz.
 */
export function parsePcmRate(mimeType?: string): number {
  if (!mimeType) return DEFAULT_PLAYBACK_RATE;
  const match = mimeType.match(/rate\s*=\s*(\d+)/i);
  if (!match) return DEFAULT_PLAYBACK_RATE;
  const parsed = Number(match[1]);
  if (!Number.isFinite(parsed) || parsed < 8000 || parsed > 96000) {
    return DEFAULT_PLAYBACK_RATE;
  }
  return Math.floor(parsed);
}

/**
 * Downsamples mono Float32 PCM audio to 16 kHz using a cascaded 2-pole low-pass
 * anti-alias pre-filter (cutoff ~7.2 kHz) followed by linear interpolation.
 * Preserves Darja fricatives (ح/ع/ش/ص) without the aliasing distortion of box averaging.
 */
export function resampleTo16k(input: Float32Array, sourceRate: number): Float32Array {
  if (
    !Number.isFinite(sourceRate) ||
    sourceRate <= TARGET_CAPTURE_RATE ||
    input.length === 0
  ) {
    return input;
  }
  if (input.length === 1) {
    return new Float32Array([input[0]!]);
  }

  // Two-pass 1-pole IIR low-pass pre-filter (~7.2 kHz cutoff, preserves speech band below 8 kHz Nyquist).
  const cutoffHz = Math.min(7200, TARGET_CAPTURE_RATE * 0.45);
  const dt = 1 / sourceRate;
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const alpha = dt / (rc + dt);

  const filtered = new Float32Array(input.length);
  let y1 = input[0]!;
  let y2 = input[0]!;
  for (let i = 0; i < input.length; i += 1) {
    y1 += alpha * (input[i]! - y1);
    y2 += alpha * (y1 - y2);
    filtered[i] = y2;
  }

  const ratio = sourceRate / TARGET_CAPTURE_RATE;
  const outLength = Math.max(1, Math.round(filtered.length / ratio));
  const out = new Float32Array(outLength);
  const lastIdx = filtered.length - 1;

  for (let i = 0; i < outLength; i += 1) {
    const pos = i * ratio;
    const idx0 = Math.min(lastIdx, Math.floor(pos));
    const idx1 = Math.min(lastIdx, idx0 + 1);
    const frac = pos - idx0;
    const s0 = filtered[idx0]!;
    const s1 = filtered[idx1]!;
    out[i] = s0 + (s1 - s0) * frac;
  }

  return out;
}

/**
 * Computes root-mean-square energy of a mono Float32 PCM frame.
 */
export function computeFloat32Rms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i]!;
    sumSq += s * s;
  }
  return Math.sqrt(sumSq / samples.length);
}

export interface SilenceVadState {
  silentSinceMs: number | null;
  streamEnded: boolean;
}

export function createSilenceVadState(): SilenceVadState {
  return { silentSinceMs: null, streamEnded: false };
}

export interface SilenceVadDecision {
  shouldSendAudio: boolean;
  sendAudioStreamEnd: boolean;
}

/**
 * Tracks sub-threshold client-side silence with hangover protection:
 * - While speech is above threshold, resets silence timer and streams audio.
 * - After silence drops below threshold, continues streaming for `hangoverMs` (~200ms)
 *   to avoid clipping word endings, and keeps streaming until `silenceEndMs` (~1500ms).
 * - At `silenceEndMs`, emits `sendAudioStreamEnd: true` once and suppresses subsequent
 *   silent frames until speech rises above threshold again.
 */
export function evaluateSilenceVad(
  state: SilenceVadState,
  rms: number,
  nowMs: number,
  options?: {
    threshold?: number;
    hangoverMs?: number;
    silenceEndMs?: number;
  }
): SilenceVadDecision {
  const threshold = options?.threshold ?? SILENCE_RMS_THRESHOLD;
  const hangoverMs = options?.hangoverMs ?? SILENCE_HANGOVER_MS;
  const silenceEndMs = options?.silenceEndMs ?? SILENCE_END_MS;

  if (rms >= threshold) {
    state.silentSinceMs = null;
    state.streamEnded = false;
    return { shouldSendAudio: true, sendAudioStreamEnd: false };
  }

  if (state.silentSinceMs === null) {
    state.silentSinceMs = nowMs;
    return { shouldSendAudio: true, sendAudioStreamEnd: false };
  }

  const silentDuration = nowMs - state.silentSinceMs;
  if (silentDuration < hangoverMs) {
    return { shouldSendAudio: true, sendAudioStreamEnd: false };
  }

  if (state.streamEnded) {
    return { shouldSendAudio: false, sendAudioStreamEnd: false };
  }

  if (silentDuration >= silenceEndMs) {
    state.streamEnded = true;
    return { shouldSendAudio: false, sendAudioStreamEnd: true };
  }

  return { shouldSendAudio: true, sendAudioStreamEnd: false };
}

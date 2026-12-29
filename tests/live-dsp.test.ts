import { describe, expect, it } from "vitest";
import {
  DEFAULT_PLAYBACK_RATE,
  SILENCE_END_MS,
  SILENCE_HANGOVER_MS,
  computeFloat32Rms,
  createSilenceVadState,
  evaluateSilenceVad,
  parsePcmRate,
  resampleTo16k,
} from "../src/lib/audio/live-dsp";

function makeSine(freqHz: number, sampleRate: number, numSamples: number): Float32Array {
  const out = new Float32Array(numSamples);
  for (let i = 0; i < numSamples; i += 1) {
    out[i] = Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
  }
  return out;
}

describe("live-dsp helpers", () => {
  it("parses PCM sample rates from mimeType with 24kHz default", () => {
    expect(parsePcmRate("audio/pcm;rate=24000")).toBe(24000);
    expect(parsePcmRate("audio/pcm; rate=16000")).toBe(16000);
    expect(parsePcmRate("audio/L16;rate=48000")).toBe(48000);
    expect(parsePcmRate("audio/pcm")).toBe(DEFAULT_PLAYBACK_RATE);
    expect(parsePcmRate(undefined)).toBe(DEFAULT_PLAYBACK_RATE);
    expect(parsePcmRate("audio/pcm;rate=123")).toBe(DEFAULT_PLAYBACK_RATE);
  });

  it("resamples 44.1kHz and 48kHz to 16kHz with pre-filter + linear interpolation", () => {
    const empty = new Float32Array(0);
    expect(resampleTo16k(empty, 48000)).toBe(empty);

    const already16k = makeSine(1000, 16000, 160);
    expect(resampleTo16k(already16k, 16000)).toBe(already16k);

    const single = new Float32Array([0.42]);
    const dsSingle = resampleTo16k(single, 44100);
    expect(dsSingle.length).toBe(1);
    expect(dsSingle[0]).toBeCloseTo(0.42, 5);

    // 44.1kHz -> 16kHz preserves low-band speech tone energy much better than high-band alias tone.
    const speechBand = makeSine(1000, 44100, 4410); // 100ms
    const aliasBand = makeSine(14000, 44100, 4410); // 100ms (> 8kHz Nyquist)
    const dsSpeech = resampleTo16k(speechBand, 44100);
    const dsAlias = resampleTo16k(aliasBand, 44100);

    expect(dsSpeech.length).toBe(Math.round(4410 / (44100 / 16000)));
    expect(computeFloat32Rms(dsSpeech)).toBeGreaterThan(0.6);
    expect(computeFloat32Rms(dsAlias)).toBeLessThan(computeFloat32Rms(dsSpeech) * 0.4);

    // 48kHz -> 16kHz produces exact 1/3 length and preserves DC.
    const dc = new Float32Array(480).fill(0.5);
    const dsDc = resampleTo16k(dc, 48000);
    expect(dsDc.length).toBe(160);
    expect(Math.abs(dsDc[80]! - 0.5)).toBeLessThan(1e-5);
  });

  it("emits audioStreamEnd once after ~1.5s of silence while honoring ~200ms hangover", () => {
    const state = createSilenceVadState();

    // Active speech resets timer & keeps streaming.
    expect(evaluateSilenceVad(state, 0.05, 0)).toEqual({
      shouldSendAudio: true,
      sendAudioStreamEnd: false,
    });

    // Silence begins at t=100.
    expect(evaluateSilenceVad(state, 0.001, 100)).toEqual({
      shouldSendAudio: true,
      sendAudioStreamEnd: false,
    });

    // Within 200ms hangover, always keep streaming.
    expect(evaluateSilenceVad(state, 0.001, 100 + SILENCE_HANGOVER_MS - 10)).toEqual({
      shouldSendAudio: true,
      sendAudioStreamEnd: false,
    });

    // Still before 1500ms end threshold, keep streaming without ending turn.
    expect(evaluateSilenceVad(state, 0.001, 100 + SILENCE_END_MS - 100)).toEqual({
      shouldSendAudio: true,
      sendAudioStreamEnd: false,
    });

    // At 1500ms of silence, emit audioStreamEnd ONCE and pause audio frames.
    expect(evaluateSilenceVad(state, 0.001, 100 + SILENCE_END_MS)).toEqual({
      shouldSendAudio: false,
      sendAudioStreamEnd: true,
    });

    // Subsequent silent frames stay suppressed without repeating audioStreamEnd.
    expect(evaluateSilenceVad(state, 0.001, 100 + SILENCE_END_MS + 500)).toEqual({
      shouldSendAudio: false,
      sendAudioStreamEnd: false,
    });

    // Speech resuming re-arms the tracker cleanly.
    expect(evaluateSilenceVad(state, 0.03, 100 + SILENCE_END_MS + 600)).toEqual({
      shouldSendAudio: true,
      sendAudioStreamEnd: false,
    });
    expect(state.streamEnded).toBe(false);
    expect(state.silentSinceMs).toBeNull();
  });
});

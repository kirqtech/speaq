import { triggerHaptic, type HapticPattern } from "./haptics";

export type TactileCue =
  | "tap"
  | "tile"
  | "correct"
  | "wrong"
  | "complete"
  | "hint"
  | "streak"
  | "toggle"
  | "select"
  | "call_connect"
  | "dismiss";

export interface PlayTactileOptions {
  streak?: number;
  haptics?: boolean;
}

type AudioContextCtor = typeof AudioContext;

const MASTER_LOWPASS_HZ = 3200;
const PENTATONIC_SEMITONES = [0, 2, 4, 7, 9, 12] as const;

let sharedCtx: AudioContext | null = null;
const masterBusMap = new WeakMap<AudioContext, AudioNode>();

const CUE_TO_HAPTIC: Record<TactileCue, HapticPattern> = {
  tap: "tap",
  tile: "tile",
  correct: "correct",
  streak: "streak",
  wrong: "wrong",
  complete: "complete",
  hint: "detent",
  toggle: "toggle",
  select: "select",
  call_connect: "detent",
  dismiss: "dismiss",
};

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (sharedCtx && sharedCtx.state !== "closed") {
    return sharedCtx;
  }
  const win = window as Window & { webkitAudioContext?: AudioContextCtor };
  const Ctor = window.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedCtx = new Ctor();
    return sharedCtx;
  } catch {
    return null;
  }
}

function getMasterBus(ctx: AudioContext): AudioNode {
  const existing = masterBusMap.get(ctx);
  if (existing) return existing;

  try {
    const canFilter = typeof ctx.createBiquadFilter === "function";
    const canCompress = typeof ctx.createDynamicsCompressor === "function";

    if (canFilter && canCompress) {
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.setValueAtTime(MASTER_LOWPASS_HZ, ctx.currentTime);
      lowpass.Q.setValueAtTime(0.65, ctx.currentTime);

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(3.2, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.12, ctx.currentTime);

      lowpass.connect(compressor);
      compressor.connect(ctx.destination);
      masterBusMap.set(ctx, lowpass);
      return lowpass;
    }

    if (canFilter) {
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.setValueAtTime(MASTER_LOWPASS_HZ, ctx.currentTime);
      lowpass.Q.setValueAtTime(0.65, ctx.currentTime);
      lowpass.connect(ctx.destination);
      masterBusMap.set(ctx, lowpass);
      return lowpass;
    }
  } catch {
    /* fall through to direct destination */
  }

  masterBusMap.set(ctx, ctx.destination);
  return ctx.destination;
}

/**
 * Computes a warm pentatonic pitch multiplier from a streak count.
 * Safely clamps invalid, negative, or very high values so chimes never turn shrill.
 */
export function streakPitchMultiplier(streak?: number): number {
  if (typeof streak !== "number" || !Number.isFinite(streak) || streak <= 1) {
    return 1;
  }
  const idx = Math.min(
    PENTATONIC_SEMITONES.length - 1,
    Math.max(0, Math.floor(streak) - 1),
  );
  const semitones = PENTATONIC_SEMITONES[idx] ?? 0;
  return 2 ** (semitones / 12);
}

interface ToneOptions {
  type?: OscillatorType;
  startFreq: number;
  endFreq?: number;
  delay?: number;
  duration: number;
  gain: number;
  attack?: number;
  lowpassHz?: number;
}

function scheduleTone(
  ctx: AudioContext,
  destination: AudioNode,
  baseTime: number,
  opts: ToneOptions,
): void {
  const {
    type = "sine",
    startFreq,
    endFreq,
    delay = 0,
    duration,
    gain: peakGain,
    attack = 0.006,
    lowpassHz,
  } = opts;

  const t0 = baseTime + delay;
  const tAttack = t0 + attack;
  const tEnd = t0 + duration;

  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, t0);
  if (endFreq !== undefined && endFreq !== startFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), tEnd);
  }

  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(peakGain, tAttack);
  amp.gain.exponentialRampToValueAtTime(0.0001, tEnd);

  if (lowpassHz !== undefined && typeof ctx.createBiquadFilter === "function") {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(lowpassHz, t0);
    filter.Q.setValueAtTime(0.8, t0);
    osc.connect(filter);
    filter.connect(amp);
  } else {
    osc.connect(amp);
  }

  amp.connect(destination);

  osc.start(t0);
  osc.stop(tEnd + 0.015);
}

interface VoiceOptions {
  freq: number;
  endFreq?: number;
  delay?: number;
  duration: number;
  gain: number;
  attack?: number;
  type?: OscillatorType;
  harmonicRatio?: number;
  harmonicGain?: number;
  harmonicType?: OscillatorType;
  harmonicDecayRatio?: number;
  lowpassHz?: number;
}

/**
 * Schedules a fundamental plus optional subtle harmonic overtone for a warm
 * marimba/kalimba-like body rather than bare raw oscillators.
 */
function scheduleVoice(
  ctx: AudioContext,
  destination: AudioNode,
  baseTime: number,
  opts: VoiceOptions,
): void {
  const {
    freq,
    endFreq,
    delay = 0,
    duration,
    gain,
    attack = 0.006,
    type = "sine",
    harmonicRatio,
    harmonicGain = 0.22,
    harmonicType = "triangle",
    harmonicDecayRatio = 0.45,
    lowpassHz,
  } = opts;

  scheduleTone(ctx, destination, baseTime, {
    type,
    startFreq: freq,
    endFreq,
    delay,
    duration,
    gain,
    attack,
    lowpassHz,
  });

  if (harmonicRatio !== undefined && harmonicGain > 0) {
    scheduleTone(ctx, destination, baseTime, {
      type: harmonicType,
      startFreq: freq * harmonicRatio,
      endFreq: endFreq !== undefined ? endFreq * harmonicRatio : undefined,
      delay,
      duration: Math.max(0.018, duration * harmonicDecayRatio),
      gain: gain * harmonicGain,
      attack: Math.max(0.002, attack * 0.65),
      lowpassHz,
    });
  }
}

/**
 * Unlocks/resumes Web Audio synchronously inside a user gesture handler.
 * Useful on iOS Safari and standalone PWAs. SSR-safe and silently resilient.
 */
export function unlockTactileAudio(): void {
  if (typeof window === "undefined") return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {
        /* autoplay blocked until next user gesture */
      });
    }

    if (
      typeof ctx.createBuffer === "function" &&
      typeof ctx.createBufferSource === "function"
    ) {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    }
  } catch {
    /* ignore audio unlock failures */
  }
}

/**
 * Plays a warm, zero-asset Web Audio tactile cue with optional paired haptic feedback.
 * Safe during SSR and silently ignores autoplay or hardware errors.
 */
export function playTactile(
  cue: TactileCue,
  enabled = true,
  opts?: PlayTactileOptions,
): void {
  if (!enabled || typeof window === "undefined") return;

  if (opts?.haptics !== false) {
    triggerHaptic(CUE_TO_HAPTIC[cue], true);
  }

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {
        /* autoplay blocked until next user gesture */
      });
    }

    const bus = getMasterBus(ctx);
    const now = ctx.currentTime;

    switch (cue) {
      case "tap":
        scheduleVoice(ctx, bus, now, {
          type: "sine",
          freq: 540,
          endFreq: 310,
          duration: 0.044,
          gain: 0.055,
          attack: 0.003,
          harmonicRatio: 2,
          harmonicGain: 0.18,
          harmonicType: "sine",
          harmonicDecayRatio: 0.4,
        });
        break;

      case "select":
        scheduleVoice(ctx, bus, now, {
          type: "sine",
          freq: 660,
          endFreq: 480,
          duration: 0.038,
          gain: 0.048,
          attack: 0.003,
          harmonicRatio: 2,
          harmonicGain: 0.16,
          harmonicType: "sine",
          harmonicDecayRatio: 0.42,
        });
        break;

      case "tile":
        scheduleVoice(ctx, bus, now, {
          type: "sine",
          freq: 430,
          endFreq: 255,
          duration: 0.058,
          gain: 0.068,
          attack: 0.004,
          harmonicRatio: 2,
          harmonicGain: 0.24,
          harmonicType: "triangle",
          harmonicDecayRatio: 0.46,
        });
        break;

      case "toggle":
        scheduleVoice(ctx, bus, now, {
          type: "sine",
          freq: 560,
          endFreq: 720,
          duration: 0.042,
          gain: 0.052,
          attack: 0.003,
          harmonicRatio: 2,
          harmonicGain: 0.16,
          harmonicType: "sine",
          harmonicDecayRatio: 0.45,
        });
        break;

      case "dismiss":
        scheduleVoice(ctx, bus, now, {
          type: "sine",
          freq: 410,
          endFreq: 235,
          duration: 0.068,
          gain: 0.034,
          attack: 0.008,
          lowpassHz: 1400,
        });
        break;

      case "correct": {
        const mult = streakPitchMultiplier(opts?.streak);
        scheduleVoice(ctx, bus, now, {
          type: "sine",
          freq: 523.25 * mult, // C5 scaled
          duration: 0.22,
          gain: 0.066,
          attack: 0.007,
          harmonicRatio: 2,
          harmonicGain: 0.22,
          harmonicType: "triangle",
          harmonicDecayRatio: 0.38,
        });
        scheduleVoice(ctx, bus, now, {
          type: "sine",
          freq: 659.25 * mult, // E5 scaled
          delay: 0.062,
          duration: 0.29,
          gain: 0.072,
          attack: 0.007,
          harmonicRatio: 2,
          harmonicGain: 0.2,
          harmonicType: "triangle",
          harmonicDecayRatio: 0.42,
        });
        break;
      }

      case "streak": {
        const mult = streakPitchMultiplier(opts?.streak);
        const notes = [523.25, 659.25, 783.99]; // C5 E5 G5
        notes.forEach((freq, idx) => {
          scheduleVoice(ctx, bus, now, {
            type: "sine",
            freq: freq * mult,
            delay: idx * 0.056,
            duration: idx === notes.length - 1 ? 0.34 : 0.22,
            gain: 0.058 + idx * 0.008,
            attack: 0.007,
            harmonicRatio: 2,
            harmonicGain: 0.22,
            harmonicType: "triangle",
            harmonicDecayRatio: 0.4,
          });
        });
        break;
      }

      case "wrong":
        // Soft muffled double wood-thud (warm low-pass, never harsh buzzing)
        scheduleVoice(ctx, bus, now, {
          type: "triangle",
          freq: 215,
          endFreq: 162,
          duration: 0.095,
          gain: 0.068,
          attack: 0.006,
          harmonicRatio: 1.5,
          harmonicGain: 0.14,
          harmonicType: "sine",
          harmonicDecayRatio: 0.45,
          lowpassHz: 480,
        });
        scheduleVoice(ctx, bus, now, {
          type: "triangle",
          freq: 172,
          endFreq: 126,
          delay: 0.072,
          duration: 0.115,
          gain: 0.056,
          attack: 0.007,
          lowpassHz: 420,
        });
        break;

      case "complete": {
        // Warm ascending major-9th arpeggio chord shimmer: C5 E5 G5 B5 D6
        const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
        notes.forEach((freq, idx) => {
          const isFinal = idx === notes.length - 1;
          scheduleVoice(ctx, bus, now, {
            type: "sine",
            freq,
            delay: idx * 0.068,
            duration: isFinal ? 0.56 : 0.32,
            gain: isFinal ? 0.064 : 0.052,
            attack: 0.009,
            harmonicRatio: 2,
            harmonicGain: isFinal ? 0.18 : 0.14,
            harmonicType: "triangle",
            harmonicDecayRatio: 0.38,
          });
        });
        break;
      }

      case "call_connect":
        // Subtle warm two-note intercom chime
        scheduleVoice(ctx, bus, now, {
          type: "sine",
          freq: 587.33, // D5
          duration: 0.18,
          gain: 0.052,
          attack: 0.01,
          harmonicRatio: 2,
          harmonicGain: 0.14,
          harmonicType: "sine",
          harmonicDecayRatio: 0.42,
        });
        scheduleVoice(ctx, bus, now, {
          type: "sine",
          freq: 880, // A5
          delay: 0.09,
          duration: 0.28,
          gain: 0.056,
          attack: 0.01,
          harmonicRatio: 2,
          harmonicGain: 0.12,
          harmonicType: "sine",
          harmonicDecayRatio: 0.45,
        });
        break;

      case "hint":
        scheduleVoice(ctx, bus, now, {
          type: "sine",
          freq: 739.99, // F#5
          duration: 0.22,
          gain: 0.044,
          attack: 0.012,
          harmonicRatio: 2,
          harmonicGain: 0.14,
          harmonicType: "sine",
          harmonicDecayRatio: 0.42,
        });
        break;
    }
  } catch {
    /* ignore audio synthesis failures */
  }
}

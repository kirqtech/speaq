export type TactileCue = "tap" | "tile" | "correct" | "wrong" | "complete" | "hint";

type AudioContextCtor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;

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

interface ToneOptions {
  type?: OscillatorType;
  startFreq: number;
  endFreq?: number;
  delay?: number;
  duration: number;
  gain: number;
  attack?: number;
}

function scheduleTone(ctx: AudioContext, baseTime: number, opts: ToneOptions): void {
  const {
    type = "sine",
    startFreq,
    endFreq,
    delay = 0,
    duration,
    gain: peakGain,
    attack = 0.006,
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

  osc.connect(amp);
  amp.connect(ctx.destination);

  osc.start(t0);
  osc.stop(tEnd + 0.015);
}

/**
 * Plays a gentle, low-volume Web Audio tactile cue with zero external assets.
 * Safe during SSR and silently ignores autoplay or hardware errors.
 */
export function playTactile(cue: TactileCue, enabled = true): void {
  if (!enabled || typeof window === "undefined") return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {
        /* autoplay blocked until next user gesture */
      });
    }

    const now = ctx.currentTime;

    switch (cue) {
      case "tap":
        scheduleTone(ctx, now, {
          type: "sine",
          startFreq: 520,
          endFreq: 340,
          duration: 0.045,
          gain: 0.028,
          attack: 0.004,
        });
        break;

      case "tile":
        scheduleTone(ctx, now, {
          type: "sine",
          startFreq: 420,
          endFreq: 265,
          duration: 0.058,
          gain: 0.04,
          attack: 0.004,
        });
        scheduleTone(ctx, now, {
          type: "triangle",
          startFreq: 840,
          endFreq: 680,
          duration: 0.028,
          gain: 0.012,
          attack: 0.003,
        });
        break;

      case "correct":
        scheduleTone(ctx, now, {
          type: "sine",
          startFreq: 523.25, // C5
          duration: 0.19,
          gain: 0.042,
          attack: 0.008,
        });
        scheduleTone(ctx, now, {
          type: "sine",
          startFreq: 659.25, // E5
          delay: 0.065,
          duration: 0.24,
          gain: 0.046,
          attack: 0.008,
        });
        break;

      case "wrong":
        scheduleTone(ctx, now, {
          type: "triangle",
          startFreq: 220,
          endFreq: 185,
          duration: 0.11,
          gain: 0.036,
          attack: 0.007,
        });
        scheduleTone(ctx, now, {
          type: "sine",
          startFreq: 180,
          endFreq: 155,
          delay: 0.065,
          duration: 0.125,
          gain: 0.03,
          attack: 0.008,
        });
        break;

      case "complete": {
        const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
        notes.forEach((freq, idx) => {
          scheduleTone(ctx, now, {
            type: "sine",
            startFreq: freq,
            delay: idx * 0.072,
            duration: idx === notes.length - 1 ? 0.42 : 0.28,
            gain: idx === notes.length - 1 ? 0.042 : 0.034,
            attack: 0.01,
          });
        });
        break;
      }

      case "hint":
        scheduleTone(ctx, now, {
          type: "sine",
          startFreq: 739.99, // F#5
          duration: 0.19,
          gain: 0.026,
          attack: 0.012,
        });
        break;
    }
  } catch {
    /* ignore audio synthesis failures */
  }
}

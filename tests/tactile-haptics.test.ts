import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HapticPattern } from "../src/lib/audio/haptics";
import type { TactileCue } from "../src/lib/audio/tactile";

interface MockOscillator {
  type: OscillatorType;
  frequency: {
    values: number[];
    setValueAtTime: (value: number, time: number) => void;
    exponentialRampToValueAtTime: (value: number, time: number) => void;
  };
  connect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}

interface MockAudioContext {
  state: AudioContextState;
  currentTime: number;
  destination: object;
  oscillators: MockOscillator[];
  filters: Array<{ type: BiquadFilterType; frequency: { setValueAtTime: ReturnType<typeof vi.fn> }; Q: { setValueAtTime: ReturnType<typeof vi.fn> }; connect: ReturnType<typeof vi.fn> }>;
  compressors: Array<{
    threshold: { setValueAtTime: ReturnType<typeof vi.fn> };
    knee: { setValueAtTime: ReturnType<typeof vi.fn> };
    ratio: { setValueAtTime: ReturnType<typeof vi.fn> };
    attack: { setValueAtTime: ReturnType<typeof vi.fn> };
    release: { setValueAtTime: ReturnType<typeof vi.fn> };
    connect: ReturnType<typeof vi.fn>;
  }>;
  resume: ReturnType<typeof vi.fn>;
  createOscillator: ReturnType<typeof vi.fn>;
  createGain: ReturnType<typeof vi.fn>;
  createBiquadFilter: ReturnType<typeof vi.fn>;
  createDynamicsCompressor: ReturnType<typeof vi.fn>;
  createBuffer: ReturnType<typeof vi.fn>;
  createBufferSource: ReturnType<typeof vi.fn>;
}

function createMockAudioContext(state: AudioContextState = "running"): MockAudioContext {
  const oscillators: MockOscillator[] = [];
  const filters: MockAudioContext["filters"] = [];
  const compressors: MockAudioContext["compressors"] = [];

  const mockParam = () => ({
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });

  const ctx: MockAudioContext = {
    state,
    currentTime: 0,
    destination: {},
    oscillators,
    filters,
    compressors,
    resume: vi.fn().mockImplementation(() => {
      ctx.state = "running";
      return Promise.resolve();
    }),
    createOscillator: vi.fn(() => {
      const freqValues: number[] = [];
      const osc: MockOscillator = {
        type: "sine",
        frequency: {
          values: freqValues,
          setValueAtTime: (value: number) => {
            freqValues.push(value);
          },
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(osc);
      return osc;
    }),
    createGain: vi.fn(() => ({
      gain: mockParam(),
      connect: vi.fn(),
    })),
    createBiquadFilter: vi.fn(() => {
      const filter = {
        type: "lowpass" as BiquadFilterType,
        frequency: { setValueAtTime: vi.fn() },
        Q: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
      };
      filters.push(filter);
      return filter;
    }),
    createDynamicsCompressor: vi.fn(() => {
      const compressor = {
        threshold: { setValueAtTime: vi.fn() },
        knee: { setValueAtTime: vi.fn() },
        ratio: { setValueAtTime: vi.fn() },
        attack: { setValueAtTime: vi.fn() },
        release: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
      };
      compressors.push(compressor);
      return compressor;
    }),
    createBuffer: vi.fn(() => ({})),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
    })),
  };

  return ctx;
}

describe("tactile audio & haptics engine", () => {
  const originalWindow = globalThis.window;
  const originalNavigator = globalThis.navigator;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  async function loadModules() {
    const [haptics, tactile] = await Promise.all([
      import("../src/lib/audio/haptics"),
      import("../src/lib/audio/tactile"),
    ]);
    return { ...haptics, ...tactile };
  }

  afterEach(() => {
    Object.defineProperty(globalThis, "window", {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, "navigator", {
      value: originalNavigator,
      configurable: true,
      writable: true,
    });
  });

  function installGlobals(opts: {
    ctx?: MockAudioContext;
    vibrate?: ReturnType<typeof vi.fn>;
    reducedMotion?: boolean;
    audioCtor?: () => unknown;
  }) {
    const winObj: Record<string, unknown> = {
      matchMedia: vi.fn((query: string) => ({
        matches: query.includes("prefers-reduced-motion")
          ? Boolean(opts.reducedMotion)
          : false,
      })),
    };
    if (opts.audioCtor) {
      winObj.AudioContext = opts.audioCtor;
    } else if (opts.ctx) {
      const ctx = opts.ctx;
      winObj.AudioContext = function AudioContextStub() {
        return ctx;
      };
    }

    Object.defineProperty(globalThis, "window", {
      value: winObj,
      configurable: true,
      writable: true,
    });

    const navObj: Record<string, unknown> = {};
    if (opts.vibrate) {
      navObj.vibrate = opts.vibrate;
    }
    Object.defineProperty(globalThis, "navigator", {
      value: navObj,
      configurable: true,
      writable: true,
    });
  }

  it("is SSR-safe when window and navigator are undefined", async () => {
    const { canVibrate, triggerHaptic, unlockTactileAudio, playTactile } = await loadModules();
    Object.defineProperty(globalThis, "window", {
      value: undefined,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, "navigator", {
      value: undefined,
      configurable: true,
      writable: true,
    });

    expect(canVibrate()).toBe(false);
    expect(triggerHaptic("tap")).toBe(false);
    expect(() => unlockTactileAudio()).not.toThrow();
    expect(() => playTactile("correct")).not.toThrow();
  });

  it("gates both audio and haptics when enabled is false", async () => {
    const { triggerHaptic, playTactile } = await loadModules();
    const ctx = createMockAudioContext("running");
    const vibrate = vi.fn().mockReturnValue(true);
    installGlobals({ ctx, vibrate });

    expect(triggerHaptic("correct", false)).toBe(false);
    expect(vibrate).not.toHaveBeenCalled();

    playTactile("correct", false);
    expect(vibrate).not.toHaveBeenCalled();
    expect(ctx.createOscillator).not.toHaveBeenCalled();
  });

  it("suppresses haptics when prefers-reduced-motion: reduce is active", async () => {
    const { canVibrate, triggerHaptic, playTactile } = await loadModules();
    const ctx = createMockAudioContext("running");
    const vibrate = vi.fn().mockReturnValue(true);
    installGlobals({ ctx, vibrate, reducedMotion: true });

    expect(canVibrate()).toBe(true);
    expect(triggerHaptic("complete", true)).toBe(false);
    expect(vibrate).not.toHaveBeenCalled();

    playTactile("complete", true);
    expect(vibrate).not.toHaveBeenCalled();
    expect(ctx.createOscillator).toHaveBeenCalled();
  });

  it("supports all haptic patterns and respects opts.haptics === false", async () => {
    const { triggerHaptic, playTactile } = await loadModules();
    const ctx = createMockAudioContext("running");
    const vibrate = vi.fn().mockReturnValue(true);
    installGlobals({ ctx, vibrate, reducedMotion: false });

    const patterns: HapticPattern[] = [
      "tap",
      "select",
      "tile",
      "toggle",
      "correct",
      "streak",
      "wrong",
      "complete",
      "dismiss",
      "detent",
    ];
    for (const pattern of patterns) {
      expect(triggerHaptic(pattern, true)).toBe(true);
    }
    expect(vibrate).toHaveBeenCalledTimes(patterns.length);

    vibrate.mockClear();
    playTactile("tile", true, { haptics: false });
    expect(vibrate).not.toHaveBeenCalled();

    playTactile("tile", true);
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it("scales streak pitch monotonically up a pentatonic scale and clamps safely", async () => {
    const { streakPitchMultiplier } = await loadModules();
    expect(streakPitchMultiplier(undefined)).toBe(1);
    expect(streakPitchMultiplier(Number.NaN)).toBe(1);
    expect(streakPitchMultiplier(Number.POSITIVE_INFINITY)).toBe(1);
    expect(streakPitchMultiplier(-5)).toBe(1);
    expect(streakPitchMultiplier(0)).toBe(1);
    expect(streakPitchMultiplier(1)).toBe(1);

    const s1 = streakPitchMultiplier(1);
    const s2 = streakPitchMultiplier(2);
    const s3 = streakPitchMultiplier(3);
    const s4 = streakPitchMultiplier(4);
    const s5 = streakPitchMultiplier(5);
    const s6 = streakPitchMultiplier(6);
    const s999 = streakPitchMultiplier(999);

    expect(s1).toBeLessThan(s2);
    expect(s2).toBeLessThan(s3);
    expect(s3).toBeLessThan(s4);
    expect(s4).toBeLessThan(s5);
    expect(s5).toBeLessThan(s6);
    expect(s6).toBeCloseTo(2, 6);
    expect(s999).toBe(s6);
  });

  it("synthesizes all tactile cues through a warm master bus with streak-scaled correct/streak", async () => {
    const { playTactile } = await loadModules();
    const ctx = createMockAudioContext("running");
    installGlobals({ ctx, vibrate: vi.fn().mockReturnValue(true) });

    const cues: TactileCue[] = [
      "tap",
      "tile",
      "correct",
      "wrong",
      "complete",
      "hint",
      "streak",
      "toggle",
      "select",
      "call_connect",
      "dismiss",
    ];

    for (const cue of cues) {
      playTactile(cue, true);
    }

    // Master lowpass + compressor should have been wired once for the context
    expect(ctx.compressors.length).toBeGreaterThanOrEqual(1);
    expect(ctx.filters.length).toBeGreaterThanOrEqual(1);
    expect(ctx.oscillators.length).toBeGreaterThan(cues.length);

    // Compare fundamental frequencies for streak 1 vs streak 999
    ctx.oscillators.length = 0;
    playTactile("correct", true, { streak: 1, haptics: false });
    const baseFreq = ctx.oscillators[0]?.frequency.values[0] ?? 0;

    ctx.oscillators.length = 0;
    playTactile("correct", true, { streak: 999, haptics: false });
    const maxFreq = ctx.oscillators[0]?.frequency.values[0] ?? 0;

    expect(baseFreq).toBeCloseTo(523.25, 1);
    expect(maxFreq).toBeCloseTo(1046.5, 1);
  });

  it("unlocks suspended AudioContext resiliently without throwing on errors", async () => {
    const { unlockTactileAudio, playTactile } = await loadModules();
    // 1. Missing AudioContext constructor
    installGlobals({});
    expect(() => unlockTactileAudio()).not.toThrow();

    // 2. Suspended context resumes and plays silent buffer
    const ctx = createMockAudioContext("suspended");
    installGlobals({ ctx });
    unlockTactileAudio();
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(ctx.createBuffer).toHaveBeenCalledWith(1, 1, 22050);
    expect(ctx.createBufferSource).toHaveBeenCalledTimes(1);

    // 3. Throwing resume is swallowed silently
    ctx.state = "suspended";
    ctx.resume.mockImplementationOnce(() => Promise.reject(new Error("blocked")));
    expect(() => unlockTactileAudio()).not.toThrow();

    // 4. Throwing AudioContext constructor does not throw
    const badCtx = createMockAudioContext("closed");
    installGlobals({
      ctx: badCtx,
      audioCtor: () => {
        throw new Error("no audio");
      },
    });
    expect(() => unlockTactileAudio()).not.toThrow();
    expect(() => playTactile("tap", true, { haptics: false })).not.toThrow();
  });
});

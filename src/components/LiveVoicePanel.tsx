"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coffee,
  Car,
  Crosshair,
  HeartPulse,
  History,
  LifeBuoy,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { VoiceScorecard } from "@/db/schema";
import { BYOK_CHANGED_EVENT, aiFetch, getStoredByokKey } from "@/lib/ai/client";
import {
  INITIAL_JITTER_LOOKAHEAD_SEC,
  computeFloat32Rms,
  createSilenceVadState,
  evaluateSilenceVad,
  parsePcmRate,
  resampleTo16k,
} from "@/lib/audio/live-dsp";
import { stopAllAppAudio } from "@/lib/audio/player";
import { friendlyErrorTag } from "@/lib/copy";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import {
  hasRtlScript,
  joinTranscriptChunk,
  sanitizeLiveTranscriptText,
} from "@/lib/ai/live-voice-transcript";
import { splitScriptSegments } from "@/lib/bidi";
import { isNonLatinTrack, transliterateLiveText } from "@/lib/transliteration/live";
import { BidiText } from "./BidiText";
import { ClickableArabic } from "./ClickableArabic";
import { SpeakButton } from "./SpeakButton";

const LIVE_TRANSLIT_STORAGE_KEY = "speaq:live-translit";
const VOICE_OVERRIDE_PREFIX = "speaq:voice-override:";
const SOFT_LOCK_WORDS_THRESHOLD = 15;
const SOFT_LOCK_BOSS_UNIT_PCT = 70;
const BEGINNER_SLOW_PACE_THRESHOLD = 20;

interface WakeLockSentinelLike {
  release?: () => Promise<void>;
}

function readVoiceOverride(dialectId: TrackId): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(`${VOICE_OVERRIDE_PREFIX}${dialectId}`) === "1";
  } catch {
    return false;
  }
}

function supportsSetSinkId(): boolean {
  if (typeof window === "undefined" || typeof HTMLMediaElement === "undefined") return false;
  return "setSinkId" in HTMLMediaElement.prototype;
}

const GUIDED_ECHO_PHRASES: Record<
  TrackId,
  Array<{ target: string; tr: string; en: string }>
> = {
  shami: [
    { target: "مَرْحَبَا! كِيفَك اليُوم؟", tr: "mar7aba! kifak el-yom?", en: "Hi! How are you today?" },
    { target: "الحَمْدُ لِلَّه، تَمَام.", tr: "el-7amdulillah, tamam.", en: "All good, thanks." },
    { target: "بِدِّي قَهْوَة، لَو سَمَحْت.", tr: "biddi 2ahwe, law sama7t.", en: "I'd like a coffee, please." },
    { target: "مُمْكِن تِحْكِي أَبْطَأ؟", tr: "mumkin ti7ki abta2?", en: "Could you speak slower?" },
    { target: "شُكْرًا كْتِير!", tr: "shukran ktir!", en: "Thanks a lot!" },
  ],
  algerian: [
    { target: "سَلَام! وَاش رَاك اليُوم؟", tr: "salam! wach rak el-youm?", en: "Hi! How are you today?" },
    { target: "لَابَاس الحَمْدُ لِلَّه.", tr: "labas el-7amdulillah.", en: "Doing great, thanks." },
    { target: "نْحَبّ قَهْوَة، يْعَيّشَك.", tr: "n7abb 9ahwa, y3aychek.", en: "I'd like a coffee, please." },
    { target: "تْقَدَّر تَهْضَر بْشْوِيَّة؟", tr: "t9edder tahder b-chwiya?", en: "Could you speak slowly?" },
    { target: "صَحِّيت بَزَّاف!", tr: "sa77it bezzaf!", en: "Thanks a lot!" },
  ],
  german: [
    { target: "Hallo! Wie geht's dir?", tr: "", en: "Hi! How are you?" },
    { target: "Alles gut, danke!", tr: "", en: "All good, thanks!" },
    { target: "Ich hätt gern einen Kaffee.", tr: "", en: "I'd like a coffee, please." },
    { target: "Kannst du bitte langsamer sprechen?", tr: "", en: "Could you speak slower, please?" },
    { target: "Vielen Dank!", tr: "", en: "Thanks a lot!" },
  ],
  bulgarian: [
    { target: "Здравей! Как си днес?", tr: "zdravey! kak si dnes?", en: "Hi! How are you today?" },
    { target: "Добре съм, благодаря.", tr: "dobre sam, blagodarya.", en: "I'm good, thanks." },
    { target: "Едно кафе, моля.", tr: "edno kafe, molya.", en: "One coffee, please." },
    { target: "Може ли по-бавно?", tr: "mozhe li po-bavno?", en: "Could you speak slower?" },
    { target: "Много благодаря!", tr: "mnogo blagodarya!", en: "Thanks a lot!" },
  ],
  lithuanian: [
    { target: "Labas! Kaip sekasi?", tr: "", en: "Hi! How is it going?" },
    { target: "Gerai, ačiū!", tr: "", en: "Good, thanks!" },
    { target: "Vieną kavą, prašau.", tr: "", en: "One coffee, please." },
    { target: "Gal gali lėčiau?", tr: "", en: "Could you speak slower?" },
    { target: "Labai ačiū!", tr: "", en: "Thanks a lot!" },
  ],
};

interface AudioSessionLike {
  type?: "auto" | "playback" | "transient" | "transient-solo" | "ambient" | "play-and-record";
}

interface NavigatorWithAudioSession extends Navigator {
  audioSession?: AudioSessionLike;
}

function setAudioSessionType(type: NonNullable<AudioSessionLike["type"]>) {
  if (typeof navigator === "undefined") return;
  try {
    const nav = navigator as NavigatorWithAudioSession;
    if (nav.audioSession && "type" in nav.audioSession) {
      nav.audioSession.type = type;
    }
  } catch {
    // Some browsers expose read-only audioSession or throw for unsupported values.
  }
}

function readStoredTranslitPref(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(LIVE_TRANSLIT_STORAGE_KEY);
    if (raw === "false" || raw === "0") return false;
    return true;
  } catch {
    return true;
  }
}

function openByokSettings() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("speaq:open-settings", {
      detail: { tab: "settings", section: "byok" },
    })
  );
}

function createAudioContextSafe(preferredSampleRate?: number): AudioContext {
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) {
    throw new Error("AudioContext is not supported in this browser.");
  }
  if (preferredSampleRate) {
    try {
      return new Ctor({ sampleRate: preferredSampleRate });
    } catch {
      return new Ctor();
    }
  }
  return new Ctor();
}

function describeLiveError(err: unknown): { message: string; isKeyIssue: boolean } {
  if (err && typeof err === "object") {
    const name = "name" in err ? String((err as { name?: unknown }).name ?? "") : "";
    const msg = "message" in err ? String((err as { message?: unknown }).message ?? "") : "";

    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return {
        message:
          "Microphone access was denied. Allow mic permission for this site in your browser or device settings, then try again.",
        isKeyIssue: false,
      };
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return {
        message: "No microphone was found on this device. Connect a mic or headset and try again.",
        isKeyIssue: false,
      };
    }
    if (name === "NotReadableError" || name === "TrackStartError") {
      return {
        message:
          "Your microphone is busy in another app. Close it and tap Start Live Call again.",
        isKeyIssue: false,
      };
    }
    if (/429|RESOURCE_EXHAUSTED|rate[- ]?limit|quota/i.test(msg)) {
      return {
        message:
          "Your Gemini API key is temporarily rate-limited. Wait a moment and try again.",
        isKeyIssue: false,
      };
    }
    if (/API_KEY_INVALID|invalid api key|expired|PERMISSION_DENIED|UNAUTHENTICATED|BYOK/i.test(msg)) {
      return {
        message:
          "Your Gemini API key appears missing, invalid, or expired. Update it in Settings to start a live call.",
        isKeyIssue: true,
      };
    }
    if (msg.trim()) {
      return { message: msg.trim(), isKeyIssue: false };
    }
  }
  return {
    message: "Could not start the live voice call. Please check your connection and try again.",
    isKeyIssue: false,
  };
}

function describeCloseEvent(ev: { code?: number; reason?: string } | null | undefined): string {
  const code = typeof ev?.code === "number" ? ev.code : 0;
  const reason = typeof ev?.reason === "string" ? ev.reason.trim() : "";
  if (reason && /API_KEY|invalid|expired|auth|permission/i.test(reason)) {
    return `Live session closed (${reason}). Check your Gemini API key in Settings.`;
  }
  if (reason && /quota|rate|RESOURCE_EXHAUSTED/i.test(reason)) {
    return "Live session closed because your Gemini API key hit a rate limit. Try again shortly.";
  }
  if (reason) {
    return `Live call disconnected: ${reason}${code ? ` (code ${code})` : ""}.`;
  }
  if (code && code !== 1000 && code !== 1005) {
    return `Live call disconnected unexpectedly (code ${code}). Please try again.`;
  }
  return "Live call disconnected unexpectedly. Please try again.";
}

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

// Audio resampling & silence VAD helpers live in @/lib/audio/live-dsp.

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

function computeAnalyserRms(analyser: AnalyserNode | null, buffer: Uint8Array<ArrayBuffer>): number {
  if (!analyser) return 0;
  analyser.getByteTimeDomainData(buffer);
  let sumSq = 0;
  for (let i = 0; i < buffer.length; i += 1) {
    const centered = (buffer[i]! - 128) / 128;
    sumSq += centered * centered;
  }
  return Math.sqrt(sumSq / buffer.length);
}

function clampScore(value: number | null | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function formatSessionDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function safeTeardown(fn: () => void) {
  try {
    fn();
  } catch {
    // Resource may already be stopped or closed during teardown.
  }
}

export type LiveUnitSummary = {
  id: string;
  unitNumber: number;
  title: string;
};

type RegisterMode = "street" | "polite" | "natural";
type PaceMode = "slow" | "natural" | "brisk";
type CallMode = "boss" | "scenario" | "free";

type PresetKey = "cafe" | "taxi" | "pharmacy" | "market" | "weekend" | "boss";

type ScenarioPreset = {
  key: PresetKey;
  label: string;
  subtitle: string;
  mode: CallMode;
  slugs: Partial<Record<TrackId, string>>;
  contexts: Partial<Record<TrackId, string>>;
};

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    key: "cafe",
    label: "Café Order",
    subtitle: "Coffee, sugar & banter",
    mode: "scenario",
    slugs: {
      algerian: "algiers-cafe-order",
      shami: "cafe-order-beirut",
      german: "berlin-corner-cafe",
      bulgarian: "sofia-cafe-order",
      lithuanian: "vilnius-cafe-order",
    },
    contexts: {
      algerian: "Ordering coffee or mint tea at a neighborhood café in Algiers and chatting casually with the waiter.",
      shami: "Ordering coffee and pastries at a cozy café in Beirut or Amman and chatting lightly with the barista.",
      german: "Ordering coffee at a neighborhood café in Berlin and chatting naturally with the barista.",
      bulgarian: "Ordering coffee at a neighborhood café in Sofia and chatting politely with the barista.",
      lithuanian: "Ordering coffee at a specialty café in Vilnius Old Town and chatting warmly with the barista.",
    },
  },
  {
    key: "taxi",
    label: "Taxi & Directions",
    subtitle: "Route, turns & fare",
    mode: "scenario",
    slugs: {
      algerian: "yassir-taxi-algiers",
      shami: "taxi-damascus-directions",
    },
    contexts: {
      algerian: "Taking a taxi across Algiers, giving clear turn-by-turn directions, and confirming the fare.",
      shami: "Riding in a taxi across Damascus or Amman, explaining where to drop you off, and checking the fare.",
      german: "Taking a cab across Berlin, giving clear directions, and checking the fare.",
      bulgarian: "Taking a taxi in Sofia, explaining your destination, and confirming the fare.",
      lithuanian: "Taking a ride across Vilnius, giving directions, and confirming the drop-off.",
    },
  },
  {
    key: "pharmacy",
    label: "Pharmacy",
    subtitle: "Symptoms & advice",
    mode: "scenario",
    slugs: {
      algerian: "pharmacy-algiers-sick",
      shami: "pharmacy-and-market-errands",
    },
    contexts: {
      algerian: "Visiting an Algiers pharmacy to describe a headache or cold and ask how to take the medicine.",
      shami: "Stopping at a neighborhood pharmacy to describe simple symptoms and ask for medicine.",
      german: "Visiting a German Apotheke to describe simple cold symptoms and ask how to take the medicine.",
      bulgarian: "Stopping at a Sofia pharmacy to describe simple symptoms and ask for advice.",
      lithuanian: "Visiting a Vilnius vaistinė to describe simple symptoms and ask how to take medicine.",
    },
  },
  {
    key: "market",
    label: "Market Haggle",
    subtitle: "Prices & produce",
    mode: "scenario",
    slugs: {
      algerian: "hanout-grocery-run",
      shami: "",
    },
    contexts: {
      algerian: "Buying produce at a local hanout or street market in Algiers, asking prices, and politely bargaining down.",
      shami: "Shopping in a lively souq or produce stand, asking prices, and playfully bargaining for a better deal.",
      german: "Buying fresh produce at a Berlin Wochenmarkt, asking prices, and chatting with the vendor.",
      bulgarian: "Buying fresh fruit and vegetables at a Sofia market, asking prices, and choosing quantities.",
      lithuanian: "Shopping for fresh produce at a Vilnius market, asking prices, and paying politely.",
    },
  },
  {
    key: "weekend",
    label: "Weekend Plans",
    subtitle: "Timing & invites",
    mode: "scenario",
    slugs: {
      algerian: "weekend-beach-tipaza",
      shami: "making-weekend-plans",
    },
    contexts: {
      algerian: "Making relaxed weekend plans with a friend in Algiers — choosing a time, spot, and ride.",
      shami: "Planning a weekend meetup with a friend — suggesting times, cafés, and inviting another friend.",
      german: "Making relaxed weekend plans with a friend in Berlin — choosing a time and spot.",
      bulgarian: "Planning a weekend meetup with a friend in Sofia — picking a café and time.",
      lithuanian: "Making weekend plans with a friend in Vilnius — choosing a time and place to meet.",
    },
  },
  {
    key: "boss",
    label: "Boss Call",
    subtitle: "Test active unit goals",
    mode: "boss",
    slugs: {
      algerian: "",
      shami: "",
    },
    contexts: {
      algerian: "Unit Boss Call in Algerian Darja: hold a natural everyday street conversation hitting key vocabulary and follow-ups.",
      shami: "Unit Boss Call in Shami: hold a natural everyday street conversation hitting key vocabulary and follow-ups.",
      german: "Unit Boss Call in spoken German: hold a natural everyday conversation using contractions, particles, and follow-ups.",
      bulgarian: "Unit Boss Call in spoken Bulgarian: hold a natural everyday conversation using Unit 00 phrases and follow-ups.",
      lithuanian: "Unit Boss Call in spoken Lithuanian: hold a natural everyday conversation using Unit 00 phrases and follow-ups.",
    },
  },
];

const REGISTER_OPTIONS: Array<{ value: RegisterMode; label: string }> = [
  { value: "street", label: "Street" },
  { value: "natural", label: "Natural" },
  { value: "polite", label: "Polite" },
];

const PACE_OPTIONS: Array<{ value: PaceMode; label: string }> = [
  { value: "slow", label: "Slow" },
  { value: "natural", label: "Natural" },
  { value: "brisk", label: "Brisk" },
];

type TranscriptLine = {
  id: number;
  speaker: "you" | "partner" | "system";
  text: string;
  rawText?: string;
  tsMs: number;
  active: boolean;
};

type TargetWord = {
  ar: string;
  plain: string;
  tr: string;
  en: string;
};

type CallMetadata = {
  dialectId: TrackId;
  unitId?: string;
  unitTitle?: string | null;
  scenarioSlug?: string;
  scenarioTitle: string;
  mode: CallMode;
  targetWords: TargetWord[];
  activeErrorTags: string[];
};

type DebriefState = {
  loading: boolean;
  error: string | null;
  notice: string | null;
  quotaBlocked: boolean;
  configError: boolean;
  shortCall: boolean;
  sessionId: string | null;
  scorecard: VoiceScorecard | null;
  durationSec: number;
  scenarioTitle: string;
  dialectId: TrackId;
};

type VoiceSessionRecord = {
  id: string;
  scenarioTitle: string;
  mode: string;
  durationSec: number;
  fluencyScore: number | null;
  purityScore: number | null;
  vocabReuseScore: number | null;
  scorecardJson: VoiceScorecard | null;
  completedAt: string | null;
};

function presetIcon(key: PresetKey) {
  switch (key) {
    case "cafe":
      return Coffee;
    case "taxi":
      return Car;
    case "pharmacy":
      return HeartPulse;
    case "market":
      return ShoppingBag;
    case "weekend":
      return Sun;
    case "boss":
      return Trophy;
  }
}

function ScoreBar({
  label,
  value,
  colorVar,
  softVar,
}: {
  label: string;
  value: number;
  colorVar: string;
  softVar: string;
}) {
  const pct = clampScore(value);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[0.78rem]">
        <span className="font-medium text-[var(--text-soft)]">{label}</span>
        <span className="text-[0.78rem] font-semibold tabular-nums" style={{ color: colorVar }}>
          {pct}%
        </span>
      </div>
      <div
        className="h-2.5 w-full overflow-hidden rounded-full border border-white/[0.06]"
        style={{ background: softVar }}
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct}%`, background: colorVar }}
        />
      </div>
    </div>
  );
}

function ScorecardView({
  scorecard,
  dialectId,
  scenarioTitle,
  durationSec,
  completedAt,
  notice,
  onInspectWord,
  savedStates,
  onSaveVocab,
}: {
  scorecard: VoiceScorecard;
  dialectId: TrackId;
  scenarioTitle: string;
  durationSec: number;
  completedAt?: string | null;
  notice?: string | null;
  onInspectWord?: (word: string) => void;
  savedStates: Record<string, "saving" | "saved" | "error">;
  onSaveVocab: (item: { ar: string; plain: string; tr: string; en: string }) => void;
}) {
  const pack = getPackForTrack(dialectId);
  const meta = getTrackMeta(dialectId);
  const textDir = pack.dir;
  const htmlLang = meta.tts.htmlLang;
  const wordCharRegex = pack.scriptAdapter.wordCharRegex;
  const showTranslit = pack.features.hasArabizi || Boolean(pack.features.hasTranslitMode);
  const purityLabel = meta.prompts.dialectPurityLabel ?? "Natural Spoken Fit";
  const registerLabel = meta.prompts.registerComparisonLabel ?? "Textbook phrasing";
  const otherLabel = meta.prompts.judgeOtherLabel ?? "Other variant";
  const leaksHeading = pack.features.hasDialectContrast
    ? "Formal & Other-Dialect Slips"
    : `${registerLabel} & Slips`;

  return (
    <div className="space-y-4 text-left">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="min-w-0">
          <h3 className="m-0 break-words text-[1.05rem] font-semibold text-[var(--text)]">
            {scenarioTitle}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] tabular-nums text-[var(--muted)]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" /> {formatDuration(durationSec)}
            </span>
            {completedAt ? <span>· {formatSessionDate(completedAt)}</span> : null}
          </div>
        </div>
        <span className="voice-pill inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--voice-line)] bg-[var(--voice-soft)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-[var(--voice)]">
          <Sparkles className="h-3 w-3" /> Debrief
        </span>
      </div>

      {notice && (
        <div className="note-card rounded-[12px] border border-[var(--note-line)] bg-[var(--note-soft)] px-3.5 py-2.5 text-[0.78rem] text-[var(--text-soft)]">
          {notice}
        </div>
      )}

      {scorecard.summary && (
        <p className="m-0 text-[0.86rem] leading-relaxed text-[var(--text-soft)]">
          <BidiText text={scorecard.summary} dir={textDir} />
        </p>
      )}

      {/* 3 crisp horizontal score bars */}
      <div className="surface-card space-y-3 rounded-[14px] border border-[var(--border)] bg-white/[0.025] p-3.5">
        <ScoreBar
          label="Fluency"
          value={scorecard.fluencyScore}
          colorVar="var(--voice)"
          softVar="var(--voice-soft)"
        />
        <ScoreBar
          label={purityLabel}
          value={scorecard.purityScore}
          colorVar="var(--correct)"
          softVar="var(--correct-soft)"
        />
        <ScoreBar
          label="Vocab Reuse"
          value={scorecard.vocabReuseScore}
          colorVar="var(--accent)"
          softVar="var(--accent-soft)"
        />
      </div>

      {/* Strengths */}
      {scorecard.strengths?.length > 0 && (
        <div className="space-y-2">
          <h4 className="m-0 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--correct-strong)]">
            Strengths
          </h4>
          <div className="flex flex-wrap gap-2">
            {scorecard.strengths.map((s, idx) => (
              <span
                key={idx}
                className="inline-flex items-start gap-1.5 rounded-[12px] border border-[var(--correct-line)] bg-[var(--correct-soft)] px-3 py-1.5 text-[0.8rem] leading-snug text-[var(--correct-strong)]"
              >
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  <BidiText text={s} dir={textDir} />
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Exact Fixes */}
      {scorecard.fixes?.length > 0 && (
        <div className="space-y-2">
          <h4 className="m-0 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
            Exact Fixes
          </h4>
          <div className="space-y-2.5">
            {scorecard.fixes.map((fix, idx) => (
              <div
                key={idx}
                className="surface-card space-y-2 rounded-[14px] border border-[var(--border)] bg-white/[0.02] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--muted)]">
                    You said → Natural {meta.shortName}
                  </span>
                  {fix.errorTag && (
                    <span className="rounded-full border border-[var(--note-line)] bg-[var(--note-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--note)]">
                      <BidiText text={friendlyErrorTag(fix.errorTag, dialectId)} dir={textDir} />
                    </span>
                  )}
                </div>
                <div className="space-y-1 text-[0.86rem]">
                  <div className="text-[var(--muted)] line-through" dir={textDir}>
                    <BidiText text={fix.said} dir={textDir} />
                  </div>
                  <div
                    className={`${
                      textDir === "rtl" ? "text-[1.08rem] leading-[1.7]" : "text-[0.98rem] leading-[1.5]"
                    } font-semibold text-[var(--accent-strong)]`}
                    dir={textDir}
                    lang={htmlLang}
                  >
                    {onInspectWord ? (
                      <ClickableArabic
                        text={fix.better}
                        dir={textDir}
                        lang={htmlLang}
                        wordCharRegex={wordCharRegex}
                        onInspect={onInspectWord}
                      />
                    ) : (
                      fix.better
                    )}
                  </div>
                </div>
                {fix.why && (
                  <p className="m-0 text-[0.78rem] leading-relaxed text-[var(--text-soft)]">
                    <BidiText text={fix.why} dir={textDir} />
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Register & Variant Slips */}
      {scorecard.leaks?.length > 0 && (
        <div className="space-y-2">
          <h4 className="m-0 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--error-strong)]">
            {leaksHeading}
          </h4>
          <div className="space-y-2">
            {scorecard.leaks.map((leak, idx) => {
              const isFusha = leak.kind === "fusha";
              return (
                <div
                  key={idx}
                  className={`flex flex-wrap items-start justify-between gap-2 rounded-[12px] border px-3.5 py-2.5 text-[0.8rem] ${
                    isFusha
                      ? "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--error-strong)]"
                      : "border-[var(--note-line)] bg-[var(--note-soft)] text-[var(--note)]"
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span className="text-[11px] font-medium uppercase tracking-[0.08em]">
                        {isFusha ? registerLabel : otherLabel}
                      </span>
                    </div>
                    <div className="text-[0.88rem] text-[var(--text)]" dir={textDir} lang={htmlLang}>
                      <span
                        className={`${textDir === "rtl" ? "arabic-inline " : ""}line-through opacity-75`}
                      >
                        {leak.token}
                      </span>
                      <span className="mx-2 opacity-60">→</span>
                      <strong className={textDir === "rtl" ? "leading-[1.7]" : "leading-[1.5]"}>
                        {onInspectWord ? (
                          <ClickableArabic
                            text={leak.suggestion}
                            dir={textDir}
                            lang={htmlLang}
                            wordCharRegex={wordCharRegex}
                            onInspect={onInspectWord}
                          />
                        ) : (
                          leak.suggestion
                        )}
                      </strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Save words for review */}
      {scorecard.saveableVocab?.length > 0 && (
        <div className="space-y-2">
          <h4 className="m-0 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-strong)]">
            Save Words for Review
          </h4>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {scorecard.saveableVocab.map((item, idx) => {
              const key = `${dialectId}:${item.plain || item.ar}`;
              const st = savedStates[key];
              const isSaved = st === "saved";
              const isSaving = st === "saving";
              const isErr = st === "error";
              return (
                <button
                  key={`${key}:${idx}`}
                  type="button"
                  disabled={isSaved || isSaving}
                  onClick={() => onSaveVocab(item)}
                  className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2.5 text-left transition ${
                    isSaved
                      ? "border-[var(--correct-line)] bg-[var(--correct-soft)] text-[var(--correct-strong)]"
                      : isErr
                        ? "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--error-strong)]"
                        : "border-[var(--accent-line)] bg-white/[0.03] text-[var(--text)] hover:bg-[var(--accent-soft)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`${
                        textDir === "rtl"
                          ? "arabic-inline text-[1.04rem] leading-[1.65]"
                          : "text-[0.94rem] leading-[1.45]"
                      } font-semibold`}
                      dir={textDir}
                      lang={htmlLang}
                    >
                      <bdi dir={textDir}>{item.ar}</bdi>
                    </div>
                    <div className="truncate text-[0.74rem] text-[var(--muted)]">
                      {showTranslit && item.tr && item.tr !== item.ar ? (
                        <>
                          <span className="font-medium text-[var(--text-soft)]">{item.tr}</span> ·{" "}
                        </>
                      ) : null}
                      {item.en}
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium">
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isSaved ? (
                      <>
                        <BookmarkCheck className="h-4 w-4" /> Saved
                      </>
                    ) : isErr ? (
                      "Retry"
                    ) : (
                      <>
                        <BookmarkPlus className="h-4 w-4 text-[var(--accent)]" /> Save word
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function LiveVoicePanel({
  dialectId,
  onSessionStarted,
  activeUnitId,
  units,
  onInspectWord,
  forceBossCall = false,
  seenWordsCount: seenWordsProp,
  unitProgressPct: unitProgressProp,
}: {
  dialectId: TrackId;
  liveUsed?: number;
  onSessionStarted?: () => void;
  activeUnitId?: string;
  units?: LiveUnitSummary[];
  onInspectWord?: (word: string) => void;
  forceBossCall?: boolean;
  seenWordsCount?: number;
  unitProgressPct?: number;
}) {
  const [selectedPreset, setSelectedPreset] = useState<PresetKey>(() =>
    forceBossCall || activeUnitId ? "boss" : "cafe"
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string>(() => {
    if (activeUnitId) return activeUnitId;
    return units?.[0]?.id ?? "";
  });
  const [registerMode, setRegisterMode] = useState<RegisterMode>("natural");
  const [pace, setPace] = useState<PaceMode>("natural");
  const paceTouchedRef = useRef(false);
  const [echoOpen, setEchoOpen] = useState(false);
  const [voiceOverride, setVoiceOverride] = useState<boolean>(() =>
    readVoiceOverride(dialectId)
  );
  const [readiness, setReadiness] = useState<{
    seenWordsCount: number;
    unitProgressPct: number;
    loaded: boolean;
  }>(() => ({
    seenWordsCount: seenWordsProp ?? 0,
    unitProgressPct: unitProgressProp ?? 0,
    loaded: seenWordsProp !== undefined,
  }));
  const canSwitchSink = useMemo(() => supportsSetSinkId(), []);
  const savedVocabCountRef = useRef(0);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  const [phase, setPhase] = useState<"setup" | "connecting" | "active" | "debrief" | "error">(
    "setup"
  );
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [translitOn, setTranslitOn] = useState<boolean>(() => readStoredTranslitPref());
  const [rescueOpen, setRescueOpen] = useState(false);
  const [rescueDismissed, setRescueDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorIsKeyIssue, setErrorIsKeyIssue] = useState(false);
  const [keyStatus, setKeyStatus] = useState<"checking" | "ready" | "missing">("checking");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeSpeaker, setActiveSpeaker] = useState<"idle" | "you" | "partner">("idle");
  const [audioSuspended, setAudioSuspended] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [targetStripOpen, setTargetStripOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [callMeta, setCallMeta] = useState<CallMetadata | null>(null);
  const [debrief, setDebrief] = useState<DebriefState | null>(null);
  const [savedVocabMap, setSavedVocabMap] = useState<
    Record<string, "saving" | "saved" | "error">
  >({});

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historySessions, setHistorySessions] = useState<VoiceSessionRecord[]>([]);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  const mutedRef = useRef(false);
  const speakerOnRef = useRef(true);
  const errorOccurredRef = useRef(false);
  const intentionalCloseRef = useRef(false);
  const connectGenRef = useRef(0);
  const lineIdRef = useRef(1);
  const sawOutputTranscriptionInTurnRef = useRef(false);
  const partnerTurnHadProvisionalTextRef = useRef(false);
  const callStartMsRef = useRef(0);
  const callTimerRef = useRef<number | null>(null);
  const transcriptRef = useRef<TranscriptLine[]>([]);
  const callMetaRef = useRef<CallMetadata | null>(null);
  const finalizedLineCacheRef = useRef<
    Map<string, { cleanText: string; latinLine: string | null }>
  >(new Map());
  const clientSessionIdRef = useRef<string | null>(null);
  const resumptionHandleRef = useRef<string | null>(null);
  const expiresAtMsRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const goAwaySeenRef = useRef(false);
  const activeTokenPayloadRef = useRef<{
    dialectId: TrackId;
    unitId?: string;
    scenarioSlug?: string;
    scenarioContext?: string;
    mode: CallMode;
    pace: PaceMode;
    registerMode: RegisterMode;
  } | null>(null);
  const vadStateRef = useRef(createSilenceVadState());
  const lastDebriefInputRef = useRef<{
    meta: CallMetadata;
    durationSec: number;
    turns: Array<{ speaker: "you" | "partner"; text: string; tsMs: number }>;
  } | null>(null);

  const sessionRef = useRef<{
    close?: () => void;
    sendRealtimeInput?: (p: unknown) => void;
    sendClientContent?: (p: unknown) => void;
  } | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxInRef = useRef<AudioContext | null>(null);
  const ctxOutRef = useRef<AudioContext | null>(null);
  const inAnalyserRef = useRef<AnalyserNode | null>(null);
  const outAnalyserRef = useRef<AnalyserNode | null>(null);
  const outGainRef = useRef<GainNode | null>(null);
  const outDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const batchGainRef = useRef<GainNode | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const connectedDirectFallbackRef = useRef(false);
  const workletNodeRef = useRef<AudioNode | null>(null);
  const workletUrlRef = useRef<string | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextPlayTimeRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const transcriptScrollRef = useRef<HTMLDivElement | null>(null);

  const outerRingRef = useRef<HTMLDivElement | null>(null);
  const midRingRef = useRef<HTMLDivElement | null>(null);
  const coreOrbRef = useRef<HTMLDivElement | null>(null);

  const prevDialectRef = useRef<TrackId>(dialectId);
  const mountedRef = useRef(true);
  const historyReqIdRef = useRef(0);
  const historyAbortRef = useRef<AbortController | null>(null);
  const debriefReqIdRef = useRef(0);
  const debriefAbortRef = useRef<AbortController | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  mutedRef.current = muted;
  speakerOnRef.current = speakerOn;

  const activeUnit = useMemo(() => {
    if (!units?.length) return null;
    return units.find((u) => u.id === selectedUnitId) ?? units.find((u) => u.id === activeUnitId) ?? units[0];
  }, [units, selectedUnitId, activeUnitId]);

  // Initialize selectedUnitId when units load or dialect changes, without snapping back manual picks.
  useEffect(() => {
    if (!units?.length) return;
    setSelectedUnitId((prev) => {
      if (prev && units.some((u) => u.id === prev)) return prev;
      if (activeUnitId && units.some((u) => u.id === activeUnitId)) return activeUnitId;
      return units[0]!.id;
    });
  }, [units, activeUnitId]);

  // Explicitly sync to Boss Call preset when triggered.
  useEffect(() => {
    if (!forceBossCall) return;
    setSelectedPreset("boss");
    if (activeUnitId) {
      setSelectedUnitId(activeUnitId);
    } else if (units?.length) {
      setSelectedUnitId(units[0]!.id);
    }
  }, [forceBossCall, activeUnitId, units]);

  const stopMeterLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (outerRingRef.current) {
      outerRingRef.current.style.transform = "";
      outerRingRef.current.style.opacity = "";
    }
    if (midRingRef.current) {
      midRingRef.current.style.transform = "";
      midRingRef.current.style.opacity = "";
    }
    if (coreOrbRef.current) {
      coreOrbRef.current.style.transform = "";
      coreOrbRef.current.style.boxShadow = "";
    }
  }, []);

  const clearPlaybackQueue = useCallback(() => {
    const outCtx = ctxOutRef.current;
    const batchGain = batchGainRef.current;
    batchGainRef.current = null;
    const sources = Array.from(activeSourcesRef.current);
    activeSourcesRef.current.clear();

    if (outCtx && batchGain && sources.length > 0) {
      const now = outCtx.currentTime;
      const stopAt = now + 0.006;
      safeTeardown(() => {
        batchGain.gain.cancelScheduledValues(now);
        batchGain.gain.setValueAtTime(Math.max(0.0001, batchGain.gain.value), now);
        batchGain.gain.linearRampToValueAtTime(0.0001, now + 0.005);
      });
      for (const src of sources) {
        safeTeardown(() => {
          src.onended = () => {
            safeTeardown(() => batchGain.disconnect());
          };
          src.stop(stopAt);
        });
      }
    } else {
      for (const src of sources) {
        safeTeardown(() => {
          src.onended = null;
          src.stop();
        });
      }
      if (batchGain) {
        safeTeardown(() => batchGain.disconnect());
      }
    }
    nextPlayTimeRef.current = outCtx?.currentTime ?? 0;
  }, []);

  const disconnectAudioElRoute = useCallback(() => {
    const gainNode = outGainRef.current;
    const dest = outDestRef.current;
    const audioEl = audioElRef.current;
    if (gainNode && dest) {
      safeTeardown(() => gainNode.disconnect(dest));
    }
    outDestRef.current = null;
    if (audioEl) {
      safeTeardown(() => {
        audioEl.pause();
        audioEl.srcObject = null;
      });
    }
  }, []);

  const connectDirectDestination = useCallback(() => {
    const outCtx = ctxOutRef.current;
    const gainNode = outGainRef.current;
    if (!outCtx || !gainNode) return;
    // Always disconnect outDest first so partner audio is never doubled.
    disconnectAudioElRoute();
    if (!connectedDirectFallbackRef.current) {
      connectedDirectFallbackRef.current = true;
      safeTeardown(() => gainNode.connect(outCtx.destination));
    }
  }, [disconnectAudioElRoute]);

  const applySpeakerRoute = useCallback(
    async (wantSpeaker: boolean) => {
      const outCtx = ctxOutRef.current;
      const gainNode = outGainRef.current;
      const audioEl = audioElRef.current;
      let routedExplicitSink = false;

      if (
        audioEl &&
        outCtx &&
        gainNode &&
        supportsSetSinkId() &&
        typeof audioEl.setSinkId === "function"
      ) {
        try {
          let targetSinkId = "";
          if (navigator.mediaDevices?.enumerateDevices) {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const outputs = devices.filter((d) => d.kind === "audiooutput");
            if (!wantSpeaker) {
              const earpieceDev = outputs.find((d) =>
                /earpiece|receiver|handset|phone/i.test(d.label)
              );
              if (earpieceDev) {
                targetSinkId = earpieceDev.deviceId;
                routedExplicitSink = true;
              }
            }
          }

          if (routedExplicitSink && typeof outCtx.createMediaStreamDestination === "function") {
            if (connectedDirectFallbackRef.current) {
              safeTeardown(() => gainNode.disconnect(outCtx.destination));
              connectedDirectFallbackRef.current = false;
            }
            let dest = outDestRef.current;
            if (!dest) {
              dest = outCtx.createMediaStreamDestination();
              outDestRef.current = dest;
              gainNode.connect(dest);
            }
            audioEl.srcObject = dest.stream;
            audioEl.muted = false;
            audioEl.volume = 1.0;
            await audioEl.setSinkId(targetSinkId);
            await audioEl.play();
            if (audioEl.paused) {
              throw new Error("Audio element stayed paused after play()");
            }
          } else {
            await audioEl.setSinkId("");
            connectDirectDestination();
          }
        } catch {
          routedExplicitSink = false;
          connectDirectDestination();
        }
      } else {
        connectDirectDestination();
      }

      if (gainNode && outCtx) {
        const targetGain = wantSpeaker ? 1.0 : routedExplicitSink ? 1.0 : 0.28;
        safeTeardown(() => {
          gainNode.gain.setTargetAtTime(targetGain, outCtx.currentTime, 0.03);
        });
      }
      if (audioEl) {
        audioEl.volume = wantSpeaker ? 1.0 : routedExplicitSink ? 1.0 : 0.45;
      }
    },
    [connectDirectDestination]
  );

  const toggleSpeaker = useCallback(() => {
    setSpeakerOn((prev) => {
      const next = !prev;
      speakerOnRef.current = next;
      void applySpeakerRoute(next);
      return next;
    });
  }, [applySpeakerRoute]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      if (next) {
        vadStateRef.current = createSilenceVadState();
        safeTeardown(() => {
          sessionRef.current?.sendRealtimeInput?.({ audioStreamEnd: true });
        });
      }
      return next;
    });
  }, []);

  const toggleTranslit = useCallback(() => {
    setTranslitOn((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LIVE_TRANSLIT_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write errors in private mode.
      }
      return next;
    });
  }, []);

  const teardownMedia = useCallback(() => {
    connectGenRef.current += 1;
    intentionalCloseRef.current = true;
    if (callTimerRef.current !== null) {
      window.clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    stopMeterLoop();
    clearPlaybackQueue();
    safeTeardown(() => {
      const node = workletNodeRef.current;
      if (node && "onaudioprocess" in node) {
        (node as ScriptProcessorNode).onaudioprocess = null;
      }
      if (node && "port" in node) {
        (node as AudioWorkletNode).port.onmessage = null;
      }
      node?.disconnect();
    });
    workletNodeRef.current = null;
    safeTeardown(() => inAnalyserRef.current?.disconnect());
    inAnalyserRef.current = null;
    safeTeardown(() => outAnalyserRef.current?.disconnect());
    outAnalyserRef.current = null;
    safeTeardown(() => batchGainRef.current?.disconnect());
    batchGainRef.current = null;
    disconnectAudioElRoute();
    safeTeardown(() => outGainRef.current?.disconnect());
    outGainRef.current = null;
    connectedDirectFallbackRef.current = false;
    setAudioSessionType("auto");
    setAudioSuspended(false);
    setIsReconnecting(false);
    resumptionHandleRef.current = null;
    expiresAtMsRef.current = null;
    reconnectAttemptsRef.current = 0;
    goAwaySeenRef.current = false;
    activeTokenPayloadRef.current = null;
    vadStateRef.current = createSilenceVadState();
    if (workletUrlRef.current) {
      URL.revokeObjectURL(workletUrlRef.current);
      workletUrlRef.current = null;
    }
    safeTeardown(() => sessionRef.current?.close?.());
    sessionRef.current = null;
    if (wakeLockRef.current) {
      const wl = wakeLockRef.current;
      wakeLockRef.current = null;
      safeTeardown(() => void wl.release?.());
    }
    safeTeardown(() => streamRef.current?.getTracks().forEach((t) => t.stop()));
    streamRef.current = null;
    safeTeardown(() => void ctxInRef.current?.close());
    ctxInRef.current = null;
    safeTeardown(() => void ctxOutRef.current?.close());
    ctxOutRef.current = null;
    nextPlayTimeRef.current = 0;
    setActiveSpeaker("idle");
  }, [clearPlaybackQueue, disconnectAudioElRoute, stopMeterLoop]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      historyReqIdRef.current += 1;
      historyAbortRef.current?.abort();
      historyAbortRef.current = null;
      debriefReqIdRef.current += 1;
      debriefAbortRef.current?.abort();
      debriefAbortRef.current = null;
      teardownMedia();
    };
  }, [teardownMedia]);

  useEffect(() => {
    setVoiceOverride(readVoiceOverride(dialectId));
    savedVocabCountRef.current = 0;
  }, [dialectId]);

  useEffect(() => {
    if (seenWordsProp !== undefined) {
      setReadiness({
        seenWordsCount: seenWordsProp,
        unitProgressPct: unitProgressProp ?? 0,
        loaded: true,
      });
      if (!paceTouchedRef.current && seenWordsProp < BEGINNER_SLOW_PACE_THRESHOLD) {
        setPace("slow");
      }
      return;
    }
    const controller = new AbortController();
    const qs = new URLSearchParams({ dialect: dialectId });
    if (activeUnit?.id) qs.set("unitId", activeUnit.id);
    fetch(`/api/ai/live-token?${qs.toString()}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { seenWordsCount?: number; unitProgressPct?: number } | null) => {
        if (!data || !mountedRef.current || controller.signal.aborted) return;
        const count = Number(data.seenWordsCount ?? 0);
        const pct = Number(data.unitProgressPct ?? 0);
        setReadiness({ seenWordsCount: count, unitProgressPct: pct, loaded: true });
        if (!paceTouchedRef.current && count < BEGINNER_SLOW_PACE_THRESHOLD) {
          setPace("slow");
        }
      })
      .catch(() => {
        // Keep unlocked/default state if readiness check fails.
      });
    return () => controller.abort();
  }, [dialectId, activeUnit?.id, seenWordsProp, unitProgressProp]);

  const resumeAudioContexts = useCallback(async () => {
    const inCtx = ctxInRef.current;
    const outCtx = ctxOutRef.current;
    const tasks: Array<Promise<unknown>> = [];
    if (inCtx && inCtx.state !== "running") {
      tasks.push(inCtx.resume().catch(() => undefined));
    }
    if (outCtx && outCtx.state !== "running") {
      tasks.push(outCtx.resume().catch(() => undefined));
    }
    if (tasks.length > 0) {
      await Promise.all(tasks);
    }
    const stillSuspended =
      (ctxInRef.current !== null && ctxInRef.current.state !== "running") ||
      (ctxOutRef.current !== null && ctxOutRef.current.state !== "running");
    if (mountedRef.current) {
      setAudioSuspended(stillSuspended);
    }
  }, []);

  useEffect(() => {
    if (phase !== "active" && phase !== "connecting") return;
    let cancelled = false;

    const acquireWakeLock = () => {
      if (typeof navigator === "undefined" || !navigator.wakeLock?.request) return;
      if (wakeLockRef.current) return;
      navigator.wakeLock
        .request("screen")
        .then((sentinel) => {
          if (cancelled || phaseRef.current !== "active") {
            void sentinel.release?.().catch(() => undefined);
            return;
          }
          wakeLockRef.current = sentinel;
        })
        .catch(() => {
          // Wake lock may be denied on low-battery or unsupported browsers.
        });
    };

    if (phase === "active") {
      acquireWakeLock();
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && phaseRef.current === "active") {
        acquireWakeLock();
        void resumeAudioContexts();
      }
    };

    const onPageHide = () => {
      teardownMedia();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
      if (wakeLockRef.current) {
        const wl = wakeLockRef.current;
        wakeLockRef.current = null;
        void wl.release?.().catch(() => undefined);
      }
    };
  }, [phase, resumeAudioContexts, teardownMedia]);

  const grantVoiceOverride = useCallback(() => {
    setVoiceOverride(true);
    try {
      window.localStorage.setItem(`${VOICE_OVERRIDE_PREFIX}${dialectId}`, "1");
    } catch {
      // Ignore storage errors in private mode.
    }
  }, [dialectId]);

  const sendSlowerHintCue = useCallback(() => {
    const cue =
      "Please repeat your last sentence more slowly in simple words, and give a one-sentence English hint/translation before continuing.";
    if (sessionRef.current?.sendClientContent) {
      safeTeardown(() => {
        sessionRef.current?.sendClientContent?.({
          turns: [{ role: "user", parts: [{ text: cue }] }],
          turnComplete: true,
        });
      });
    } else if (sessionRef.current?.sendRealtimeInput) {
      safeTeardown(() => {
        sessionRef.current?.sendRealtimeInput?.({ text: cue });
      });
    }
    const tsMs = callStartMsRef.current > 0 ? Math.max(0, Date.now() - callStartMsRef.current) : 0;
    const nextLine: TranscriptLine = {
      id: lineIdRef.current++,
      speaker: "system",
      text: "Asked partner to repeat slower with an English hint.",
      tsMs,
      active: false,
    };
    const next = [...transcriptRef.current.slice(-119), nextLine];
    transcriptRef.current = next;
    setTranscript(next);
  }, []);

  const checkKeyReadiness = useCallback(async () => {
    if (typeof window === "undefined") return;
    if (getStoredByokKey()) {
      if (mountedRef.current) setKeyStatus("ready");
      return;
    }
    try {
      const res = await fetch("/api/ai/key", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        serverConfigured?: boolean;
        hasSavedKey?: boolean;
      };
      if (!mountedRef.current) return;
      const hasKey =
        Boolean(getStoredByokKey()) ||
        Boolean(data.serverConfigured) ||
        Boolean(data.hasSavedKey);
      setKeyStatus(hasKey ? "ready" : "missing");
    } catch {
      // Keep current status on transient network failure.
    }
  }, []);

  useEffect(() => {
    void checkKeyReadiness();
    const onFocus = () => {
      void checkKeyReadiness();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void checkKeyReadiness();
      }
    };
    const onStorage = () => {
      void checkKeyReadiness();
    };
    const onByokChanged = () => {
      void checkKeyReadiness();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    window.addEventListener(BYOK_CHANGED_EVENT, onByokChanged);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(BYOK_CHANGED_EVENT, onByokChanged);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [checkKeyReadiness]);

  const loadHistory = useCallback(async (targetDialect: TrackId) => {
    historyAbortRef.current?.abort();
    const controller = new AbortController();
    historyAbortRef.current = controller;
    const reqId = historyReqIdRef.current + 1;
    historyReqIdRef.current = reqId;
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const res = await fetch(
        `/api/ai/voice-sessions?dialect=${encodeURIComponent(targetDialect)}&limit=20`,
        { signal: controller.signal }
      );
      const data = (await res.json()) as {
        sessions?: VoiceSessionRecord[];
        error?: string;
      };
      if (
        controller.signal.aborted ||
        !mountedRef.current ||
        historyReqIdRef.current !== reqId ||
        prevDialectRef.current !== targetDialect
      ) {
        return;
      }
      if (!res.ok) {
        setHistoryError(data.error ?? "Could not load past calls.");
        return;
      }
      setHistorySessions(Array.isArray(data.sessions) ? data.sessions : []);
    } catch {
      if (
        controller.signal.aborted ||
        !mountedRef.current ||
        historyReqIdRef.current !== reqId ||
        prevDialectRef.current !== targetDialect
      ) {
        return;
      }
      setHistoryError("Could not load past calls.");
    } finally {
      if (
        !controller.signal.aborted &&
        mountedRef.current &&
        historyReqIdRef.current === reqId
      ) {
        setHistoryLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (prevDialectRef.current !== dialectId) {
      prevDialectRef.current = dialectId;
      historyReqIdRef.current += 1;
      historyAbortRef.current?.abort();
      historyAbortRef.current = null;
      debriefReqIdRef.current += 1;
      debriefAbortRef.current?.abort();
      debriefAbortRef.current = null;
      teardownMedia();
      sawOutputTranscriptionInTurnRef.current = false;
      partnerTurnHadProvisionalTextRef.current = false;
      finalizedLineCacheRef.current.clear();
      clientSessionIdRef.current = null;
      transcriptRef.current = [];
      callMetaRef.current = null;
      lastDebriefInputRef.current = null;
      setTranscript([]);
      setCallMeta(null);
      setDebrief(null);
      setError(null);
      setErrorIsKeyIssue(false);
      setMuted(false);
      setElapsedSec(0);
      setHistorySessions([]);
      setHistoryError(null);
      setExpandedSessionId(null);
      setSavedVocabMap({});
      setPhase("setup");
    }
    void loadHistory(dialectId);
  }, [dialectId, loadHistory, teardownMedia]);

  useEffect(() => {
    const el = transcriptScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [transcript]);

  // Prevent outer page rubber-band scrolling behind the full-screen mobile studio call.
  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    const isCallOverlay = phase === "active" || phase === "connecting";
    if (!isCallOverlay) return;
    const mq = window.matchMedia("(max-width: 639px)");
    const apply = () => {
      if (mq.matches) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
      }
    };
    const prevOverflow = document.body.style.overflow;
    apply();
    mq.addEventListener("change", apply);
    return () => {
      mq.removeEventListener("change", apply);
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  const startMeterLoop = useCallback(() => {
    stopMeterLoop();
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const inBuf = new Uint8Array(new ArrayBuffer(256));
    const outBuf = new Uint8Array(new ArrayBuffer(256));
    let smoothLevel = 0;
    let lastSpeaker: "idle" | "you" | "partner" = "idle";
    let holdUntil = 0;
    const startTs = performance.now();

    const tick = (now: number) => {
      if (phaseRef.current !== "active") return;
      const inRms = mutedRef.current ? 0 : computeAnalyserRms(inAnalyserRef.current, inBuf);
      const outRms = computeAnalyserRms(outAnalyserRef.current, outBuf);
      const inNorm = Math.min(1, inRms * 4.2);
      const outNorm = Math.min(1, outRms * 3.8);
      const target = Math.max(inNorm, outNorm);
      smoothLevel = smoothLevel * 0.76 + target * 0.24;

      const breath = reduceMotion ? 0 : Math.sin((now - startTs) / 950) * 0.035;
      const outerScale = reduceMotion ? 1 : 1 + breath + smoothLevel * 0.52;
      const midScale = reduceMotion ? 1 : 1 + breath * 0.6 + smoothLevel * 0.28;
      const coreScale = reduceMotion ? 1 : 1 + smoothLevel * 0.1;

      if (outerRingRef.current) {
        outerRingRef.current.style.transform = `scale(${outerScale.toFixed(3)})`;
        outerRingRef.current.style.opacity = `${Math.min(0.9, 0.22 + smoothLevel * 0.68).toFixed(3)}`;
      }
      if (midRingRef.current) {
        midRingRef.current.style.transform = `scale(${midScale.toFixed(3)})`;
        midRingRef.current.style.opacity = `${Math.min(0.95, 0.32 + smoothLevel * 0.6).toFixed(3)}`;
      }
      if (coreOrbRef.current) {
        coreOrbRef.current.style.transform = `scale(${coreScale.toFixed(3)})`;
        const glowPx = Math.round(24 + smoothLevel * 44);
        const glowAlpha = (0.24 + smoothLevel * 0.42).toFixed(2);
        coreOrbRef.current.style.boxShadow = `0 0 ${glowPx}px rgba(var(--voice-rgb), ${glowAlpha}), inset 0 1px 0 rgba(255, 255, 255, 0.18)`;
      }

      let candidate: "idle" | "you" | "partner" = "idle";
      if (outNorm > 0.09 && outNorm >= inNorm * 0.9) {
        candidate = "partner";
      } else if (inNorm > 0.09) {
        candidate = "you";
      }

      if (candidate !== "idle") {
        holdUntil = now + 260;
        if (candidate !== lastSpeaker) {
          lastSpeaker = candidate;
          setActiveSpeaker(candidate);
        }
      } else if (lastSpeaker !== "idle" && now > holdUntil) {
        lastSpeaker = "idle";
        setActiveSpeaker("idle");
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [stopMeterLoop]);

  const appendTranscriptChunk = useCallback(
    (
      speaker: "you" | "partner",
      chunk: string,
      finished?: boolean,
      replaceActive = false
    ) => {
      if (!chunk) return;
      const trackId = prevDialectRef.current;
      const isUser = speaker === "you";
      const prev = transcriptRef.current;
      const last = prev[prev.length - 1];
      let next: TranscriptLine[];
      if (last && last.speaker === speaker && last.active) {
        const rawText = replaceActive
          ? chunk
          : joinTranscriptChunk(last.rawText ?? last.text, chunk);
        const text = sanitizeLiveTranscriptText(rawText, {
          trackId,
          streaming: !finished,
          isUser,
        });
        const updated: TranscriptLine = {
          ...last,
          text,
          rawText,
          active: !finished,
        };
        next = [...prev.slice(0, -1), updated];
      } else {
        const closed = prev.map((line) => {
          if (!line.active) return line;
          const clean =
            line.speaker === "system"
              ? line.text
              : sanitizeLiveTranscriptText(line.rawText ?? line.text, {
                  trackId,
                  streaming: false,
                  isUser: line.speaker === "you",
                });
          return { ...line, text: clean, active: false };
        });
        const tsMs = callStartMsRef.current > 0 ? Math.max(0, Date.now() - callStartMsRef.current) : 0;
        const text = sanitizeLiveTranscriptText(chunk, {
          trackId,
          streaming: !finished,
          isUser,
        });
        const nextLine: TranscriptLine = {
          id: lineIdRef.current++,
          speaker,
          text,
          rawText: chunk,
          tsMs,
          active: !finished,
        };
        next = [...closed.slice(-119), nextLine];
      }
      transcriptRef.current = next;
      setTranscript(next);
    },
    []
  );

  const finalizeSpeakerLine = useCallback((speaker?: "you" | "partner") => {
    const trackId = prevDialectRef.current;
    const prev = transcriptRef.current;
    const next = prev.map((line) => {
      if (!line.active || (speaker && line.speaker !== speaker)) return line;
      const clean =
        line.speaker === "system"
          ? line.text
          : sanitizeLiveTranscriptText(line.rawText ?? line.text, {
              trackId,
              streaming: false,
              isUser: line.speaker === "you",
            });
      return { ...line, text: clean, active: false };
    });
    transcriptRef.current = next;
    setTranscript(next);
  }, []);

  const playPcmChunk = useCallback((b64: string, mimeType?: string) => {
    const outCtx = ctxOutRef.current;
    if (!outCtx) return;
    if (outCtx.state === "suspended") {
      void outCtx.resume().catch(() => undefined);
    }
    const floats = base64Pcm16ToFloat32(b64);
    if (!floats.length) return;
    const sampleRate = parsePcmRate(mimeType);
    const buffer = outCtx.createBuffer(1, floats.length, sampleRate);
    buffer.copyToChannel(floats as Float32Array<ArrayBuffer>, 0);
    const src = outCtx.createBufferSource();
    src.buffer = buffer;

    let batchGain = batchGainRef.current;
    if (!batchGain) {
      batchGain = outCtx.createGain();
      batchGain.gain.value = 1.0;
      batchGain.connect(outAnalyserRef.current ?? outCtx.destination);
      batchGainRef.current = batchGain;
    }
    src.connect(batchGain);

    activeSourcesRef.current.add(src);
    src.onended = () => {
      activeSourcesRef.current.delete(src);
    };
    const isQueueEmpty = nextPlayTimeRef.current <= outCtx.currentTime;
    const startAt = isQueueEmpty
      ? outCtx.currentTime + INITIAL_JITTER_LOOKAHEAD_SEC
      : nextPlayTimeRef.current;
    src.start(startAt);
    nextPlayTimeRef.current = startAt + buffer.duration;
  }, []);

  const runDebrief = useCallback(
    async (
      input: {
        meta: CallMetadata;
        durationSec: number;
        turns: Array<{ speaker: "you" | "partner"; text: string; tsMs: number }>;
      },
      forceRun = false
    ) => {
      lastDebriefInputRef.current = input;
      setPhase("debrief");

      if (input.turns.length === 0 || (!forceRun && input.turns.length < 2)) {
        setDebrief({
          loading: false,
          error: null,
          notice: null,
          quotaBlocked: false,
          configError: false,
          shortCall: true,
          sessionId: null,
          scorecard: null,
          durationSec: input.durationSec,
          scenarioTitle: input.meta.scenarioTitle,
          dialectId: input.meta.dialectId,
        });
        return;
      }

      debriefAbortRef.current?.abort();
      const controller = new AbortController();
      debriefAbortRef.current = controller;
      const reqId = debriefReqIdRef.current + 1;
      debriefReqIdRef.current = reqId;

      setDebrief({
        loading: true,
        error: null,
        notice: null,
        quotaBlocked: false,
        configError: false,
        shortCall: false,
        sessionId: null,
        scorecard: null,
        durationSec: input.durationSec,
        scenarioTitle: input.meta.scenarioTitle,
        dialectId: input.meta.dialectId,
      });

      try {
        const res = await aiFetch("/api/ai/live-debrief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            ...(clientSessionIdRef.current
              ? { clientSessionId: clientSessionIdRef.current }
              : {}),
            dialectId: input.meta.dialectId,
            unitId: input.meta.unitId ?? null,
            scenarioSlug: input.meta.scenarioSlug ?? null,
            scenarioTitle: input.meta.scenarioTitle,
            mode: input.meta.mode,
            durationSec: input.durationSec,
            transcript: input.turns.slice(-120).map((t) => ({
              speaker: t.speaker,
              text: t.text.slice(0, 1000),
              tsMs: t.tsMs,
            })),
            targetWords: input.meta.targetWords.map((w) => w.ar).slice(0, 25),
            savedVocabCount: savedVocabCountRef.current,
          }),
        });
        const data = (await res.json()) as {
          sessionId?: string | null;
          scorecard?: VoiceScorecard;
          quotaBlocked?: boolean;
          configError?: boolean;
          notice?: string;
          error?: string;
        };
        if (
          controller.signal.aborted ||
          !mountedRef.current ||
          debriefReqIdRef.current !== reqId ||
          prevDialectRef.current !== input.meta.dialectId
        ) {
          return;
        }
        // Always render data.scorecard when present (including degraded 429/403 responses)
        // and refresh history so saved sessions appear immediately.
        if (data.scorecard) {
          setDebrief({
            loading: false,
            error: null,
            notice:
              data.notice ??
              (!res.ok
                ? (data.error ??
                  "Saved your call with a basic score — detailed AI coaching was unavailable.")
                : null),
            quotaBlocked: Boolean(data.quotaBlocked || res.status === 429),
            configError: Boolean(data.configError || res.status === 403),
            shortCall: false,
            sessionId: data.sessionId ?? null,
            scorecard: data.scorecard,
            durationSec: input.durationSec,
            scenarioTitle: input.meta.scenarioTitle,
            dialectId: input.meta.dialectId,
          });
          void loadHistory(input.meta.dialectId);
          return;
        }

        if (!res.ok) {
          const isQuota = Boolean(data.quotaBlocked || res.status === 429);
          setDebrief({
            loading: false,
            error: isQuota
              ? null
              : (data.notice ?? data.error ?? "Could not generate debrief scorecard."),
            notice: isQuota
              ? (data.notice ??
                "Daily debrief summaries are paused for today — your call stays available to replay and try again anytime.")
              : (data.notice ?? null),
            quotaBlocked: isQuota,
            configError: Boolean(data.configError),
            shortCall: false,
            sessionId: null,
            scorecard: null,
            durationSec: input.durationSec,
            scenarioTitle: input.meta.scenarioTitle,
            dialectId: input.meta.dialectId,
          });
          return;
        }

        setDebrief({
          loading: false,
          error: null,
          notice: data.notice ?? null,
          quotaBlocked: Boolean(data.quotaBlocked),
          configError: Boolean(data.configError),
          shortCall: false,
          sessionId: data.sessionId ?? null,
          scorecard: null,
          durationSec: input.durationSec,
          scenarioTitle: input.meta.scenarioTitle,
          dialectId: input.meta.dialectId,
        });
        void loadHistory(input.meta.dialectId);
      } catch {
        if (
          controller.signal.aborted ||
          !mountedRef.current ||
          debriefReqIdRef.current !== reqId ||
          prevDialectRef.current !== input.meta.dialectId
        ) {
          return;
        }
        setDebrief({
          loading: false,
          error: "Network error while generating your call debrief.",
          notice: null,
          quotaBlocked: false,
          configError: false,
          shortCall: false,
          sessionId: null,
          scorecard: null,
          durationSec: input.durationSec,
          scenarioTitle: input.meta.scenarioTitle,
          dialectId: input.meta.dialectId,
        });
      }
    },
    [loadHistory]
  );

  const finishAndDebrief = useCallback(() => {
    const trackId = prevDialectRef.current;
    const turns = transcriptRef.current
      .filter((l): l is TranscriptLine & { speaker: "you" | "partner" } => l.speaker !== "system")
      .map((l) => ({
        speaker: l.speaker,
        text: sanitizeLiveTranscriptText(l.rawText ?? l.text, {
          trackId,
          streaming: false,
          isUser: l.speaker === "you",
        }).trim(),
        tsMs: l.tsMs,
      }))
      .filter((l) => l.text.length > 0);
    const durationSec =
      callStartMsRef.current > 0
        ? Math.max(1, Math.round((Date.now() - callStartMsRef.current) / 1000))
        : elapsedSec;
    const meta = callMetaRef.current ?? {
      dialectId,
      scenarioTitle: `${getTrackMeta(dialectId).shortName} Voice Chat`,
      mode: "free" as CallMode,
      targetWords: [],
      activeErrorTags: [],
    };
    teardownMedia();
    void runDebrief({ meta, durationSec, turns });
  }, [dialectId, elapsedSec, runDebrief, teardownMedia]);

  const startLive = async () => {
    stopAllAppAudio();
    debriefReqIdRef.current += 1;
    debriefAbortRef.current?.abort();
    debriefAbortRef.current = null;
    const myGen = connectGenRef.current + 1;
    connectGenRef.current = myGen;
    errorOccurredRef.current = false;
    intentionalCloseRef.current = false;
    setError(null);
    setErrorIsKeyIssue(false);
    setMuted(false);
    mutedRef.current = false;
    setAudioSuspended(false);
    setIsReconnecting(false);
    setElapsedSec(0);
    setDebrief(null);
    setTargetStripOpen(false);
    setRescueOpen(false);
    setRescueDismissed(false);
    sawOutputTranscriptionInTurnRef.current = false;
    partnerTurnHadProvisionalTextRef.current = false;
    finalizedLineCacheRef.current.clear();
    resumptionHandleRef.current = null;
    expiresAtMsRef.current = null;
    reconnectAttemptsRef.current = 0;
    goAwaySeenRef.current = false;
    vadStateRef.current = createSilenceVadState();
    clientSessionIdRef.current =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `vs_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    transcriptRef.current = [];
    setTranscript([]);
    setPhase("connecting");

    // Synchronously unlock AudioContexts inside the user click gesture before ANY await
    // so iOS Safari / PWA standalone never blocks playback.
    // Route outGain directly to outCtx.destination unless supportsSetSinkId() is true
    // and explicit sink switching is requested (eliminates silent partner audio & doubled echo).
    let outCtx: AudioContext | null = null;
    let inCtx: AudioContext | null = null;
    try {
      setAudioSessionType("play-and-record");
      outCtx = createAudioContextSafe(24000);
      ctxOutRef.current = outCtx;
      void outCtx.resume().catch(() => undefined);
      const outAnalyser = outCtx.createAnalyser();
      outAnalyser.fftSize = 256;
      outAnalyser.smoothingTimeConstant = 0.72;
      const outGain = outCtx.createGain();
      outGain.gain.value = speakerOnRef.current ? 1.0 : 0.28;
      outAnalyser.connect(outGain);
      outAnalyserRef.current = outAnalyser;
      outGainRef.current = outGain;
      outGain.connect(outCtx.destination);
      connectedDirectFallbackRef.current = true;
      nextPlayTimeRef.current = outCtx.currentTime;

      inCtx = createAudioContextSafe();
      ctxInRef.current = inCtx;
      void inCtx.resume().catch(() => undefined);

      const syncAudioState = () => {
        if (!mountedRef.current) return;
        const suspended =
          (ctxInRef.current !== null && ctxInRef.current.state !== "running") ||
          (ctxOutRef.current !== null && ctxOutRef.current.state !== "running");
        setAudioSuspended(suspended);
      };
      outCtx.onstatechange = syncAudioState;
      inCtx.onstatechange = syncAudioState;
    } catch (audioErr) {
      errorOccurredRef.current = true;
      teardownMedia();
      const info = describeLiveError(audioErr);
      setError(info.message);
      setErrorIsKeyIssue(info.isKeyIssue);
      setPhase("error");
      return;
    }

    const preset =
      SCENARIO_PRESETS.find((p) => p.key === selectedPreset) ?? SCENARIO_PRESETS[0]!;
    const resolvedUnitId =
      preset.mode === "boss" ? (activeUnit?.id ?? activeUnitId ?? undefined) : undefined;
    const resolvedSlug = preset.slugs[dialectId] || undefined;
    const resolvedContext = preset.contexts[dialectId];
    const resolvedMode: CallMode = preset.mode;

    try {
      const tokenPayload: {
        dialectId: TrackId;
        unitId?: string;
        scenarioSlug?: string;
        scenarioContext?: string;
        mode: CallMode;
        pace: PaceMode;
        registerMode: RegisterMode;
      } = {
        dialectId,
        mode: resolvedMode,
        pace,
        registerMode,
      };
      if (resolvedUnitId) tokenPayload.unitId = resolvedUnitId;
      if (resolvedSlug) tokenPayload.scenarioSlug = resolvedSlug;
      if (resolvedContext) tokenPayload.scenarioContext = resolvedContext;
      activeTokenPayloadRef.current = tokenPayload;

      const res = await aiFetch("/api/ai/live-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tokenPayload),
      });
      const data = (await res.json()) as {
        token?: string;
        model?: string;
        expiresAt?: string;
        code?: string;
        unitTitle?: string | null;
        scenarioTitle?: string | null;
        targetWords?: TargetWord[];
        activeErrorTags?: string[];
        configError?: boolean;
        notice?: string;
        error?: string;
      };
      if (connectGenRef.current !== myGen) return;
      if (!res.ok || !data.token || !data.model) {
        errorOccurredRef.current = true;
        teardownMedia();
        const isKeyIssue =
          Boolean(data.configError) ||
          data.code === "BYOK_REQUIRED" ||
          data.code === "BYOK_INVALID" ||
          res.status === 403;
        if (isKeyIssue && data.code === "BYOK_REQUIRED") {
          setKeyStatus("missing");
        }
        setError(data.notice ?? data.error ?? "Could not obtain ephemeral Live token.");
        setErrorIsKeyIssue(isKeyIssue);
        setPhase("error");
        return;
      }

      expiresAtMsRef.current = data.expiresAt ? Date.parse(data.expiresAt) : null;

      const fallbackTitle =
        preset.mode === "boss" && (data.unitTitle ?? activeUnit?.title)
          ? `Boss Call · ${data.unitTitle ?? activeUnit?.title}`
          : preset.label;
      const meta: CallMetadata = {
        dialectId,
        unitId: resolvedUnitId,
        unitTitle: data.unitTitle ?? activeUnit?.title ?? null,
        scenarioSlug: resolvedSlug,
        scenarioTitle: data.scenarioTitle ?? fallbackTitle,
        mode: resolvedMode,
        targetWords: Array.isArray(data.targetWords) ? data.targetWords : [],
        activeErrorTags: Array.isArray(data.activeErrorTags) ? data.activeErrorTags : [],
      };
      callMetaRef.current = meta;
      setCallMeta(meta);
      onSessionStarted?.();

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone capture is not available in this browser.");
      }

      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
      if (connectGenRef.current !== myGen) {
        micStream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = micStream;

      // Apply speaker/earpiece routing once mic permission grants device labels.
      void applySpeakerRoute(speakerOnRef.current);

      // Verify <audio> is not stuck paused when explicit sink routing is active.
      const routedAudioEl = audioElRef.current;
      if (routedAudioEl && outDestRef.current && routedAudioEl.paused) {
        routedAudioEl.play().catch(() => {
          connectDirectDestination();
        });
      }

      // Ensure contexts stay resumed after async permission prompt on iOS Safari.
      if (outCtx.state === "suspended") {
        void outCtx.resume().catch(() => undefined);
      }
      if (inCtx.state === "suspended") {
        void inCtx.resume().catch(() => undefined);
      }
      nextPlayTimeRef.current = outCtx.currentTime;

      const { GoogleGenAI, Modality } = await import("@google/genai");
      if (connectGenRef.current !== myGen) {
        micStream.getTracks().forEach((t) => t.stop());
        return;
      }

      const pushSystemLine = (text: string) => {
        const tsMs = callStartMsRef.current > 0 ? Math.max(0, Date.now() - callStartMsRef.current) : 0;
        const nextLine: TranscriptLine = {
          id: lineIdRef.current++,
          speaker: "system",
          text,
          tsMs,
          active: false,
        };
        const next = [...transcriptRef.current.slice(-119), nextLine];
        transcriptRef.current = next;
        setTranscript(next);
      };

      const fetchFreshTokenForReconnect = async (): Promise<{
        token: string;
        model: string;
      } | null> => {
        const payload = activeTokenPayloadRef.current;
        if (!payload) return null;
        try {
          const r = await aiFetch("/api/ai/live-token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (!r.ok) return null;
          const d = (await r.json()) as { token?: string; model?: string; expiresAt?: string };
          if (!d.token || !d.model) return null;
          expiresAtMsRef.current = d.expiresAt ? Date.parse(d.expiresAt) : null;
          return { token: d.token, model: d.model };
        } catch {
          return null;
        }
      };

      const connectLiveSession = async (
        initialToken: string,
        modelName: string,
        isReconnect: boolean
      ) => {
        if (connectGenRef.current !== myGen) return;
        const ai = new GoogleGenAI({
          apiKey: initialToken,
          httpOptions: { apiVersion: "v1alpha" },
        });
        const resumeHandle = isReconnect ? resumptionHandleRef.current : null;
        let goAwayTriggeredReconnect = false;

        const liveSession = await ai.live.connect({
          model: `models/${modelName}`,
          config: {
            responseModalities: [Modality.AUDIO],
            outputAudioTranscription: {},
            inputAudioTranscription: {},
            sessionResumption: resumeHandle ? { handle: resumeHandle } : {},
          },
          callbacks: {
            onopen: () => {
              if (connectGenRef.current !== myGen) return;
              setIsReconnecting(false);
              if (!isReconnect) {
                callStartMsRef.current = Date.now();
                setElapsedSec(0);
                phaseRef.current = "active";
                setPhase("active");
                if (callTimerRef.current !== null) {
                  window.clearInterval(callTimerRef.current);
                }
                callTimerRef.current = window.setInterval(() => {
                  setElapsedSec(
                    Math.max(0, Math.floor((Date.now() - callStartMsRef.current) / 1000))
                  );
                }, 1000);
                startMeterLoop();
                sawOutputTranscriptionInTurnRef.current = false;
                partnerTurnHadProvisionalTextRef.current = false;
                transcriptRef.current = [];
                setTranscript([]);
              } else {
                reconnectAttemptsRef.current = 0;
                pushSystemLine("Reconnected — keep speaking!");
              }
            },
            onmessage: (msg: {
              goAway?: { timeLeft?: string };
              sessionResumptionUpdate?: { newHandle?: string; resumable?: boolean };
              serverContent?: {
                interrupted?: boolean;
                turnComplete?: boolean;
                modelTurn?: {
                  parts?: Array<{
                    text?: string;
                    thought?: boolean;
                    inlineData?: { data?: string; mimeType?: string };
                  }>;
                };
                outputTranscription?: { text?: string; finished?: boolean };
                inputTranscription?: { text?: string; finished?: boolean };
              };
            }) => {
              if (connectGenRef.current !== myGen) return;

              if (msg.sessionResumptionUpdate) {
                const { resumable, newHandle } = msg.sessionResumptionUpdate;
                if (resumable && newHandle) {
                  resumptionHandleRef.current = newHandle;
                }
              }

              if (msg.goAway && !goAwaySeenRef.current) {
                goAwaySeenRef.current = true;
                pushSystemLine("Refreshing voice connection…");
              }

              const sc = msg.serverContent;
              if (!sc) return;

              // Always process user STT BEFORE handling barge-in interruption so user speech is not dropped.
              if (sc.inputTranscription?.text) {
                appendTranscriptChunk(
                  "you",
                  sc.inputTranscription.text,
                  sc.inputTranscription.finished
                );
              }

              if (sc.interrupted) {
                sawOutputTranscriptionInTurnRef.current = false;
                partnerTurnHadProvisionalTextRef.current = false;
                clearPlaybackQueue();
                finalizeSpeakerLine("partner");
                return;
              }

              const parts = sc.modelTurn?.parts ?? [];
              for (const part of parts) {
                if (part.inlineData?.data && part.inlineData.mimeType?.includes("pcm")) {
                  playPcmChunk(part.inlineData.data, part.inlineData.mimeType);
                }
              }

              if (sc.outputTranscription?.text) {
                // On the first outputTranscription chunk in a turn, replace any provisional
                // modelTurn.parts[].text instead of concatenating duplicates.
                const shouldReplace =
                  !sawOutputTranscriptionInTurnRef.current &&
                  partnerTurnHadProvisionalTextRef.current;
                sawOutputTranscriptionInTurnRef.current = true;
                partnerTurnHadProvisionalTextRef.current = false;
                appendTranscriptChunk(
                  "partner",
                  sc.outputTranscription.text,
                  sc.outputTranscription.finished,
                  shouldReplace
                );
              } else if (!sawOutputTranscriptionInTurnRef.current) {
                for (const part of parts) {
                  if (part.text && !part.thought) {
                    partnerTurnHadProvisionalTextRef.current = true;
                    appendTranscriptChunk("partner", part.text, sc.turnComplete);
                  }
                }
              }

              if (sc.turnComplete) {
                sawOutputTranscriptionInTurnRef.current = false;
                partnerTurnHadProvisionalTextRef.current = false;
                finalizeSpeakerLine();
              }
            },
            onerror: (ev: ErrorEvent | unknown) => {
              if (connectGenRef.current !== myGen || intentionalCloseRef.current) return;
              errorOccurredRef.current = true;
              const info = describeLiveError(ev);
              setError(info.message || "Live voice WebSocket error.");
              setErrorIsKeyIssue(info.isKeyIssue);
              teardownMedia();
              setPhase("error");
            },
            onclose: (ev?: CloseEvent) => {
              if (connectGenRef.current !== myGen || intentionalCloseRef.current) return;
              if (goAwayTriggeredReconnect) return;

              const code = typeof ev?.code === "number" ? ev.code : 0;
              const reason = typeof ev?.reason === "string" ? ev.reason.trim() : "";
              const isAuthOrQuotaError =
                /API_KEY|invalid|expired|auth|permission|quota|rate|RESOURCE_EXHAUSTED/i.test(
                  reason
                );
              const isAbnormalClose =
                (code !== 1000 && (code !== 0 || reason.length > 0)) || goAwaySeenRef.current;

              // Attempt 1-2 bounded reconnects on abnormal close / goAway before falling into debrief/error.
              if (
                isAbnormalClose &&
                !isAuthOrQuotaError &&
                !errorOccurredRef.current &&
                reconnectAttemptsRef.current < 2
              ) {
                goAwayTriggeredReconnect = true;
                reconnectAttemptsRef.current += 1;
                goAwaySeenRef.current = false;
                setIsReconnecting(true);
                pushSystemLine(
                  `Reconnecting voice session (${reconnectAttemptsRef.current}/2)…`
                );
                void (async () => {
                  if (connectGenRef.current !== myGen) return;
                  // Ephemeral Live tokens are single-use (uses: 1), so always mint a fresh
                  // token before reconnecting with the stored resumptionHandle.
                  const nextCreds = await fetchFreshTokenForReconnect();
                  if (connectGenRef.current !== myGen) return;
                  if (!nextCreds) {
                    setIsReconnecting(false);
                    const turns = transcriptRef.current.filter(
                      (l) => l.speaker !== "system" && l.text.trim().length > 0
                    );
                    if (turns.length >= 2) {
                      finishAndDebrief();
                    } else {
                      setError(describeCloseEvent(ev));
                      teardownMedia();
                      setPhase("error");
                    }
                    return;
                  }
                  try {
                    await connectLiveSession(nextCreds.token, nextCreds.model, true);
                  } catch {
                    if (connectGenRef.current !== myGen) return;
                    setIsReconnecting(false);
                    const turns = transcriptRef.current.filter(
                      (l) => l.speaker !== "system" && l.text.trim().length > 0
                    );
                    if (turns.length >= 2) {
                      finishAndDebrief();
                    } else {
                      setError(describeCloseEvent(ev));
                      teardownMedia();
                      setPhase("error");
                    }
                  }
                })();
                return;
              }

              if (errorOccurredRef.current) {
                teardownMedia();
                setPhase("error");
                return;
              }
              const turns = transcriptRef.current.filter(
                (l) => l.speaker !== "system" && l.text.trim().length > 0
              );
              if (turns.length >= 2) {
                finishAndDebrief();
                return;
              }
              if (code !== 1000 && (code !== 0 || reason.length > 0)) {
                errorOccurredRef.current = true;
                const msg = describeCloseEvent(ev);
                setError(msg);
                setErrorIsKeyIssue(/API_KEY|invalid|expired|auth|permission/i.test(reason));
                teardownMedia();
                setPhase("error");
              } else {
                teardownMedia();
                setPhase("setup");
              }
            },
          },
        });

        if (connectGenRef.current !== myGen) {
          safeTeardown(() => (liveSession as { close?: () => void }).close?.());
          return;
        }

        sessionRef.current = liveSession as unknown as {
          close?: () => void;
          sendRealtimeInput?: (p: unknown) => void;
          sendClientContent?: (p: unknown) => void;
        };
      };

      await connectLiveSession(data.token, data.model, false);
      if (connectGenRef.current !== myGen) return;

      // Use native device sample rate and anti-aliased linear interpolation to 16kHz PCM for Gemini Live.
      const source = inCtx.createMediaStreamSource(micStream);
      const inAnalyser = inCtx.createAnalyser();
      inAnalyser.fftSize = 256;
      inAnalyser.smoothingTimeConstant = 0.72;
      source.connect(inAnalyser);
      inAnalyserRef.current = inAnalyser;

      const silentGain = inCtx.createGain();
      silentGain.gain.value = 0;

      const captureCtx = inCtx;
      const sendChunk = (raw: Float32Array) => {
        if (mutedRef.current || !sessionRef.current?.sendRealtimeInput) return;
        const rms = computeFloat32Rms(raw);
        const vad = evaluateSilenceVad(vadStateRef.current, rms, Date.now());
        if (vad.sendAudioStreamEnd) {
          safeTeardown(() => {
            sessionRef.current?.sendRealtimeInput?.({ audioStreamEnd: true });
          });
        }
        if (!vad.shouldSendAudio) return;

        const downsampled = resampleTo16k(raw, captureCtx.sampleRate);
        const pcmB64 = floatToPcm16Base64(downsampled);
        safeTeardown(() => {
          sessionRef.current?.sendRealtimeInput?.({
            audio: { data: pcmB64, mimeType: "audio/pcm;rate=16000" },
          });
        });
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
      if (connectGenRef.current !== myGen) return;
      errorOccurredRef.current = true;
      teardownMedia();
      const info = describeLiveError(err);
      setError(info.message);
      setErrorIsKeyIssue(info.isKeyIssue);
      setPhase("error");
    }
  };

  const handleSaveVocab = useCallback(
    async (
      targetDialect: TrackId,
      item: { ar: string; plain: string; tr: string; en: string }
    ) => {
      const key = `${targetDialect}:${item.plain || item.ar}`;
      setSavedVocabMap((prev) => ({ ...prev, [key]: "saving" }));
      try {
        const res = await fetch("/api/lexemes/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dialectId: targetDialect,
            arabic: item.ar,
            plain: item.plain || undefined,
            translit: item.tr,
            en: item.en,
          }),
        });
        setSavedVocabMap((prev) => {
          if (res.ok && prev[key] !== "saved") {
            savedVocabCountRef.current += 1;
          }
          return { ...prev, [key]: res.ok ? "saved" : "error" };
        });
      } catch {
        setSavedVocabMap((prev) => ({ ...prev, [key]: "error" }));
      }
    },
    []
  );

  const activePack = getPackForTrack(dialectId);
  const activeMeta = getTrackMeta(dialectId);
  const purityLabel = activeMeta.prompts.dialectPurityLabel ?? "Natural Spoken Fit";
  const supportsTranslit = isNonLatinTrack(dialectId);
  const showLiveTranslit = supportsTranslit && translitOn;
  const isInCallStage = phase === "connecting" || phase === "active";

  const rescuePrompt =
    dialectId === "shami"
      ? {
          tip: "How do you say… in Shami?",
          phraseAr: "كِيف بِيقُولُو… بِالشَّامِي؟",
          phraseTr: "kif bi2ulu… bi-sh-shami?",
        }
      : dialectId === "algerian"
        ? {
            tip: "How do you say… in Darja?",
            phraseAr: "كِيفَاش نْقُول… بِالدَّارْجَة؟",
            phraseTr: "kifash ngul… b-darja?",
          }
        : dialectId === "german"
          ? {
              tip: "How do you say… in German?",
              phraseAr: "Wie sagt man … auf Deutsch?",
              phraseTr: "",
            }
          : dialectId === "bulgarian"
            ? {
                tip: "How do you say… in Bulgarian?",
                phraseAr: "Как се казва … на български?",
                phraseTr: "kak se kazva … na balgarski?",
              }
            : {
                tip: "How do you say… in Lithuanian?",
                phraseAr: "Kaip pasakyti … lietuviškai?",
                phraseTr: "",
              };

  const singleStatusLabel =
    phase === "connecting"
      ? "Connecting"
      : isReconnecting
        ? "Reconnecting"
        : muted
          ? "Muted"
          : activeSpeaker === "partner"
            ? "Speaking"
            : "Listening";

  const hasTargets = Boolean(
    callMeta && (callMeta.targetWords.length > 0 || callMeta.activeErrorTags.length > 0)
  );
  const targetCount =
    (callMeta?.targetWords.length ?? 0) + (callMeta?.activeErrorTags.length ?? 0);

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      {/* Hidden audio element (sr-only, never display:none) for explicit sink switching */}
      <audio ref={audioElRef} playsInline autoPlay className="sr-only" aria-hidden="true" />

      {/* Main Studio Stage (full-screen dedicated studio on mobile while connecting/active) */}
      {(() => {
        const studioStage = (
      <div
        className={
          isInCallStage
            ? "fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--bg)] sm:static sm:inset-auto sm:z-auto sm:h-[min(78dvh,720px)] sm:min-h-[540px] sm:rounded-[22px]"
            : "hero-surface hero-lattice relative flex w-full min-w-0 flex-col overflow-hidden rounded-[22px] p-3.5 sm:p-6"
        }
      >
        <div
          className={
            isInCallStage
              ? "hero-surface hero-lattice relative flex h-full w-full min-h-0 flex-col overflow-hidden rounded-none border-0 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:rounded-[22px] sm:border sm:p-5"
              : "relative z-[1] flex w-full min-w-0 flex-col gap-3 sm:gap-5"
          }
        >
          {/* Top studio bar — only shown outside active call to avoid duplicate status chrome */}
          {!isInCallStage && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[0.8rem] font-medium text-[var(--text-soft)]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    keyStatus === "missing" ? "bg-[var(--note)]" : "bg-[var(--accent)]"
                  }`}
                  aria-hidden="true"
                />
                <span className="text-[var(--text)]">Live Voice Studio</span>
                <span className="text-[12px] font-normal text-[var(--muted)]">
                  {keyStatus === "missing" ? "Key needed" : "Ready"}
                </span>
              </span>
            </div>
          )}

          {/* SETUP / ERROR */}
          {(phase === "setup" || phase === "error") && (
            <div className="flex flex-col gap-4 sm:gap-5">
              {/* Calm breathing orb — compact horizontal row on mobile */}
              <div className="flex flex-row items-center gap-3.5 py-1 text-left sm:justify-center sm:gap-6 sm:py-3">
                <div className="relative grid h-16 w-16 shrink-0 place-items-center sm:h-24 sm:w-24">
                  <div
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(var(--voice-rgb), 0.22) 0%, rgba(var(--voice-rgb), 0.05) 58%, transparent 78%)",
                    }}
                  />
                  <div
                    className="relative grid h-12 w-12 place-items-center rounded-full bg-[var(--voice-soft)] text-[var(--voice)] sm:h-16 sm:w-16"
                    style={{
                      boxShadow:
                        "0 0 32px -4px rgba(var(--voice-rgb), 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.14)",
                    }}
                  >
                    {phase === "error" ? (
                      <AlertTriangle className="h-5 w-5 sm:h-6 sm:w-6" />
                    ) : (
                      <Mic className="h-5 w-5 sm:h-6 sm:w-6" />
                    )}
                  </div>
                </div>
                <div className="min-w-0 max-w-[28rem]">
                  <h2 className="font-display-serif m-0 text-[1.32rem] font-medium tracking-tight text-[var(--text)] sm:text-[1.5rem]">
                    {getTrackMeta(dialectId).shortName} Voice Partner
                  </h2>
                  <p className="m-0 mt-0.5 text-[0.8rem] leading-snug text-[var(--muted)] sm:mt-1 sm:text-[0.84rem] sm:leading-relaxed">
                    Natural spoken conversation with live transcript and feedback.
                  </p>
                </div>
              </div>

              {/* Scenario — recessed tonal segmented tray matching Register & Pace */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                  Scenario
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-white/[0.035] p-1 sm:grid-cols-3">
                  {SCENARIO_PRESETS.map((preset) => {
                    const Icon = presetIcon(preset.key);
                    const active = selectedPreset === preset.key;
                    const unitNum = activeUnit
                      ? String(activeUnit.unitNumber).padStart(2, "0")
                      : "00";
                    const mobileSubtitle =
                      preset.key === "boss" && activeUnit
                        ? `Unit ${unitNum} checkpoint`
                        : preset.subtitle;
                    const desktopSubtitle =
                      preset.key === "boss" && activeUnit
                        ? `Unit ${unitNum} · ${activeUnit.title}`
                        : preset.subtitle;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setSelectedPreset(preset.key)}
                        className={`flex min-h-[52px] w-full min-w-0 flex-col items-start justify-center gap-0.5 rounded-[9px] px-3 py-2 text-left transition sm:min-h-[56px] sm:gap-0.5 sm:px-3.5 sm:py-2 ${
                          active
                            ? "bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.08)]"
                            : "bg-transparent text-[var(--muted)] hover:text-[var(--text-soft)]"
                        }`}
                      >
                        <div className="flex w-full min-w-0 items-center gap-1.5">
                          <Icon
                            className={`h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 ${
                              active ? "text-[var(--text)]" : "text-[var(--muted)]"
                            }`}
                          />
                          <span className="truncate text-[0.82rem] font-medium sm:text-[0.84rem]">
                            {preset.label}
                          </span>
                        </div>
                        <span className="w-full truncate text-[11px] text-[var(--muted)] sm:hidden">
                          {mobileSubtitle}
                        </span>
                        <span className="hidden w-full truncate text-[11px] text-[var(--muted)] sm:block">
                          {desktopSubtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedPreset === "boss" && units && units.length > 1 && (
                  <select
                    aria-label="Unit for Boss Call"
                    value={activeUnit?.id ?? ""}
                    onChange={(e) => setSelectedUnitId(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-[12px] border border-[var(--border)] bg-white/[0.03] px-3.5 text-[1rem] text-[var(--text)] focus:border-[var(--accent-line)] focus:outline-none sm:min-h-[46px]"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        Unit {String(u.unitNumber).padStart(2, "0")}: {u.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Register & Pace — borderless tonal segmented tracks */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                    Register
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-white/[0.035] p-1">
                    {REGISTER_OPTIONS.map((opt) => {
                      const active = registerMode === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setRegisterMode(opt.value)}
                          className={`min-h-[40px] rounded-[9px] px-2 text-[0.81rem] font-medium transition sm:min-h-[42px] ${
                            active
                              ? "bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.08)]"
                              : "bg-transparent text-[var(--muted)] hover:text-[var(--text-soft)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                    Pace
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-white/[0.035] p-1">
                    {PACE_OPTIONS.map((opt) => {
                      const active = pace === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            paceTouchedRef.current = true;
                            setPace(opt.value);
                          }}
                          className={`min-h-[40px] rounded-[9px] px-2 text-[0.81rem] font-medium transition sm:min-h-[42px] ${
                            active
                              ? "bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.08)]"
                              : "bg-transparent text-[var(--muted)] hover:text-[var(--text-soft)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {readiness.loaded &&
                !voiceOverride &&
                (selectedPreset === "boss"
                  ? readiness.seenWordsCount < SOFT_LOCK_WORDS_THRESHOLD &&
                    readiness.unitProgressPct < SOFT_LOCK_BOSS_UNIT_PCT
                  : readiness.seenWordsCount < SOFT_LOCK_WORDS_THRESHOLD) && (
                  <div className="space-y-2.5 rounded-[16px] border border-[var(--note-line)] bg-[var(--note-soft)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[0.86rem] font-semibold text-[var(--text)]">
                        {selectedPreset === "boss"
                          ? `Boss Call · Unit progress ${readiness.unitProgressPct}%`
                          : `Best after Unit 00 · ${readiness.seenWordsCount}/${SOFT_LOCK_WORDS_THRESHOLD} words seen`}
                      </span>
                      <span className="rounded-full border border-[var(--note-line)] px-2 py-0.5 text-[11px] font-medium text-[var(--note)]">
                        Recommended
                      </span>
                    </div>
                    <p className="m-0 text-[0.8rem] leading-relaxed text-[var(--text-soft)]">
                      You can warm up right away with the Guided Intro phrases below, or jump into a slow call whenever you feel ready.
                    </p>
                    <button
                      type="button"
                      onClick={grantVoiceOverride}
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[12px] border border-[var(--border-strong)] bg-white/[0.04] px-3.5 text-[0.82rem] font-semibold text-[var(--text)] transition hover:bg-white/[0.08] sm:w-auto"
                    >
                      Try anyway — I know I haven&apos;t learned everything yet
                    </button>
                  </div>
                )}

              {/* Day-1 Guided Intro / Echo — works even without a Gemini key */}
              <div className="rounded-[14px] border border-[var(--border)] bg-white/[0.025]">
                <button
                  type="button"
                  aria-expanded={echoOpen}
                  onClick={() => setEchoOpen((v) => !v)}
                  className="flex min-h-[46px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-[0.83rem] font-medium text-[var(--text-soft)] transition hover:text-[var(--text)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                    Guided Intro / Echo (Day-1 phrases)
                  </span>
                  {echoOpen ? (
                    <ChevronUp className="h-4 w-4 text-[var(--muted)]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--muted)]" />
                  )}
                </button>
                {echoOpen && (
                  <div className="space-y-2 border-t border-[var(--border)] p-3">
                    <p className="m-0 text-[0.76rem] text-[var(--muted)]">
                      Tap play, listen, and repeat aloud — great warm-up even before your first live call.
                    </p>
                    <div className="space-y-1.5">
                      {GUIDED_ECHO_PHRASES[dialectId].map((phrase, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2.5 rounded-[12px] bg-white/[0.03] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div
                              className={`${
                                activePack.dir === "rtl"
                                  ? "arabic-inline text-[1.02rem] leading-[1.6]"
                                  : "text-[0.9rem] font-semibold"
                              } text-[var(--text)]`}
                              dir={activePack.dir}
                              lang={activeMeta.tts.htmlLang}
                            >
                              {phrase.target}
                            </div>
                            <div className="text-[0.74rem] text-[var(--muted)]">
                              {phrase.tr ? (
                                <>
                                  <span className="text-[var(--text-soft)]">{phrase.tr}</span> ·{" "}
                                </>
                              ) : null}
                              {phrase.en}
                            </div>
                          </div>
                          <SpeakButton
                            text={phrase.target}
                            dialectId={dialectId}
                            variant="icon"
                            className="h-10 w-10 shrink-0"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {keyStatus === "missing" && (
                <div className="flex flex-col gap-3 rounded-[16px] bg-white/[0.035] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="text-[0.88rem] font-semibold text-[var(--text)]">
                      Connect your free Gemini key
                    </div>
                    <p className="m-0 text-[0.8rem] leading-relaxed text-[var(--muted)]">
                      Live Voice runs directly on your personal Gemini API key from Google AI Studio — free tier works, and your key stays private.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openByokSettings}
                    className="button button--primary min-h-[46px] shrink-0 justify-center rounded-[12px] px-4 text-[0.86rem] font-semibold sm:w-auto"
                  >
                    Add free Gemini key
                  </button>
                </div>
              )}

              {error && (
                <div className="flex flex-col gap-2.5 rounded-[14px] border border-[var(--error-line)] bg-[var(--error-soft)] px-4 py-3 text-[0.82rem] leading-relaxed text-[var(--error-strong)]">
                  <span>{error}</span>
                  {errorIsKeyIssue && (
                    <button
                      type="button"
                      onClick={openByokSettings}
                      className="inline-flex min-h-[40px] w-full items-center justify-center rounded-[10px] border border-[var(--error-line)] bg-white/[0.03] px-3.5 text-[0.8rem] font-semibold text-[var(--text)] transition hover:bg-white/[0.07] sm:w-auto sm:self-start"
                    >
                      Open Gemini key settings
                    </button>
                  )}
                </div>
              )}

              {keyStatus !== "missing" &&
                (!readiness.loaded ||
                  voiceOverride ||
                  (selectedPreset === "boss"
                    ? readiness.seenWordsCount >= SOFT_LOCK_WORDS_THRESHOLD ||
                      readiness.unitProgressPct >= SOFT_LOCK_BOSS_UNIT_PCT
                    : readiness.seenWordsCount >= SOFT_LOCK_WORDS_THRESHOLD)) && (
                  <button
                    type="button"
                    onClick={() => void startLive()}
                    className="button button--primary min-h-[52px]! w-full gap-2.5 rounded-[14px]! px-5 text-[0.96rem]!"
                  >
                    <Mic className="h-5 w-5" />
                    Start Live Call
                  </button>
                )}
            </div>
          )}

        {/* CONNECTING / ACTIVE CALL — One-screen focused studio layout */}
        {isInCallStage && (
          <div className="relative z-[1] flex h-full min-h-0 flex-1 flex-col gap-2.5 sm:gap-3">
            {/* Compact Top Bar */}
            <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--border)] pb-2.5">
              <div className="min-w-0 flex-1">
                <h2 className="m-0 truncate text-[1rem] font-semibold leading-tight text-[var(--text)]">
                  {callMeta?.scenarioTitle ??
                    SCENARIO_PRESETS.find((p) => p.key === selectedPreset)?.label ??
                    "Live Voice Call"}
                </h2>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] capitalize text-[var(--muted)]">
                  <span>{registerMode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{pace}</span>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                {supportsTranslit && (
                  <button
                    type="button"
                    aria-pressed={translitOn}
                    onClick={toggleTranslit}
                    title={translitOn ? "Hide Latin transliteration" : "Show Latin transliteration"}
                    className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold tracking-wide transition ${
                      translitOn
                        ? "border border-[var(--accent-line)] bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
                        : "bg-white/[0.05] text-[var(--muted)] hover:text-[var(--text-soft)]"
                    }`}
                  >
                    Abc
                  </button>
                )}

                {hasTargets && (
                  <button
                    type="button"
                    aria-expanded={targetStripOpen}
                    onClick={() => setTargetStripOpen((v) => !v)}
                    className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold tabular-nums transition ${
                      targetStripOpen
                        ? "border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "bg-white/[0.05] text-[var(--text-soft)] hover:bg-white/[0.09]"
                    }`}
                  >
                    <Crosshair className="h-3 w-3" />
                    <span>{targetCount}</span>
                  </button>
                )}

                <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--voice-line)] bg-white/[0.03] px-2.5 text-[12px] font-semibold tabular-nums text-[var(--voice)]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full bg-[var(--voice)] ${
                      phase === "active" ? "motion-safe:animate-pulse" : "opacity-60"
                    }`}
                  />
                  {formatDuration(elapsedSec)}
                </span>
              </div>
            </div>

            {/* Inline Targets Popover Drawer (zero vertical height when closed) */}
            {targetStripOpen && hasTargets && callMeta && (
              <div className="absolute left-0 right-0 top-[54px] z-20 max-h-[55%] overflow-y-auto rounded-[16px] border border-[var(--border-strong)] bg-[var(--panel)] p-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.72)]">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-soft)]">
                    <Crosshair className="h-3.5 w-3.5 text-[var(--accent)]" />
                    Targets &amp; Focus
                  </span>
                  <button
                    type="button"
                    aria-label="Close targets"
                    onClick={() => setTargetStripOpen(false)}
                    className="grid h-7 w-7 place-items-center rounded-full bg-white/[0.06] text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-2.5">
                  {callMeta.targetWords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {callMeta.targetWords.map((w, i) => (
                        <span
                          key={`${w.plain}-${i}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-1 text-[0.76rem]"
                        >
                          <span
                            className={`${
                              activePack.dir === "rtl" ? "arabic-inline leading-[1.45]" : ""
                            } font-semibold text-[var(--text)]`}
                            lang={activeMeta.tts.htmlLang}
                            dir={activePack.dir}
                          >
                            {w.ar}
                          </span>
                          <span className="text-[var(--muted)]">
                            <BidiText text={w.en} dir={activePack.dir} />
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                  {callMeta.activeErrorTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {callMeta.activeErrorTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-[var(--note-line)] bg-[var(--note-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--note)]"
                        >
                          Watch:{" "}
                          <BidiText
                            text={friendlyErrorTag(tag, dialectId)}
                            dir={activePack.dir}
                          />
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Right-sized Reactive Orb + Single Status Word */}
            <div className="flex shrink-0 flex-col items-center gap-1.5 py-1 text-center">
              <div className="relative grid h-[88px] w-[88px] place-items-center sm:h-[104px] sm:w-[104px]">
                <div
                  ref={outerRingRef}
                  className="pointer-events-none absolute inset-0 rounded-full border border-[var(--voice-line)] bg-[var(--voice-soft)] opacity-25 transition-opacity duration-150"
                />
                <div
                  ref={midRingRef}
                  className="pointer-events-none absolute inset-2.5 rounded-full border border-[var(--voice)] opacity-35 transition-opacity duration-150"
                />
                <div
                  ref={coreOrbRef}
                  className={`relative grid h-14 w-14 place-items-center rounded-full border transition-colors duration-200 sm:h-16 sm:w-16 ${
                    phase === "connecting"
                      ? "border-[var(--voice-line)] bg-[var(--voice-soft)] text-[var(--voice)]"
                      : muted
                        ? "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--error-strong)]"
                        : activeSpeaker === "partner"
                          ? "border-[var(--voice)] bg-[var(--voice-soft)] text-[var(--voice)]"
                          : "border-[var(--voice-line)] bg-[var(--voice-soft)] text-[var(--text)]"
                  }`}
                  style={{ boxShadow: "0 0 24px rgba(var(--voice-rgb), 0.24)" }}
                >
                  {phase === "connecting" ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : muted ? (
                    <MicOff className="h-6 w-6" />
                  ) : activeSpeaker === "partner" ? (
                    <Volume2 className="h-6 w-6" />
                  ) : (
                    <Mic className="h-6 w-6" />
                  )}
                </div>
              </div>
              <div
                className={`text-[12px] font-medium tracking-wide ${
                  muted ? "text-[var(--error-strong)]" : "text-[var(--voice)]"
                }`}
              >
                {singleStatusLabel}
              </div>
              {phase === "active" && audioSuspended && (
                <button
                  type="button"
                  onClick={() => void resumeAudioContexts()}
                  className="mt-0.5 inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--note-line)] bg-[var(--note-soft)] px-4 text-[0.78rem] font-medium text-[var(--text)] transition hover:brightness-110"
                >
                  Tap to resume audio
                </button>
              )}
            </div>

            {/* Scrollable Live Transcript Region */}
            <div
              ref={transcriptScrollRef}
              className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain rounded-[16px] bg-white/[0.025] p-3"
            >
              {phase === "connecting" ? (
                <div className="flex flex-1 items-center justify-center text-center text-[0.84rem] text-[var(--muted)]">
                  Setting up microphone and voice partner…
                </div>
              ) : !transcript.some((l) => l.speaker === "system" || l.text.trim().length > 0) ? (
                <div className="flex flex-1 items-center justify-center text-center text-[0.84rem] text-[var(--muted)]">
                  Speak naturally in {activeMeta.shortName} to begin…
                </div>
              ) : (
                transcript.map((line) => {
                  if (line.speaker === "system") {
                    return (
                      <div
                        key={line.id}
                        className="mx-auto rounded-full bg-white/[0.04] px-3 py-1 text-center text-[11px] text-[var(--muted)]"
                      >
                        {line.text}
                      </div>
                    );
                  }
                  const isYou = line.speaker === "you";
                  const cacheKey = `${line.id}:${dialectId}:${showLiveTranslit ? 1 : 0}`;
                  let cleanText: string;
                  let latinLine: string | null;
                  if (!line.active) {
                    const cached = finalizedLineCacheRef.current.get(cacheKey);
                    if (cached) {
                      cleanText = cached.cleanText;
                      latinLine = cached.latinLine;
                    } else {
                      cleanText = sanitizeLiveTranscriptText(line.rawText ?? line.text, {
                        trackId: dialectId,
                        streaming: false,
                        isUser: isYou,
                      }).trim();
                      latinLine =
                        cleanText && showLiveTranslit
                          ? transliterateLiveText(cleanText, dialectId)
                          : null;
                      finalizedLineCacheRef.current.set(cacheKey, { cleanText, latinLine });
                    }
                  } else {
                    cleanText = sanitizeLiveTranscriptText(line.rawText ?? line.text, {
                      trackId: dialectId,
                      streaming: true,
                      isUser: isYou,
                    }).trim();
                    latinLine =
                      cleanText && showLiveTranslit
                        ? transliterateLiveText(cleanText, dialectId)
                        : null;
                  }
                  if (!cleanText) return null;
                  const showClickable = Boolean(onInspectWord);
                  const isRtlTrack = activePack.dir === "rtl";
                  const lineHasRtl = isRtlTrack && hasRtlScript(cleanText);
                  const lineHasLatin = /[A-Za-z]/.test(cleanText);
                  const isMixedBidi = isRtlTrack && lineHasRtl && lineHasLatin;
                  const effectiveDir = isRtlTrack ? (lineHasRtl ? "rtl" : "ltr") : activePack.dir;
                  const effectiveLang =
                    isRtlTrack && !lineHasRtl ? "en" : activeMeta.tts.htmlLang;
                  return (
                    <div
                      key={line.id}
                      className={`max-w-[86%] rounded-[16px] px-3.5 py-2 text-[0.94rem] leading-[1.6] ${
                        isYou
                          ? "ml-auto bg-[var(--accent-soft)] text-[var(--text)] ring-1 ring-inset ring-[var(--accent-line)]"
                          : "mr-auto bg-white/[0.05] text-[var(--text)] ring-1 ring-inset ring-white/[0.06]"
                      }`}
                    >
                      <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                        {isYou ? "You" : "Partner"}
                      </div>
                      <div
                        dir={isMixedBidi ? "auto" : effectiveDir}
                        lang={isMixedBidi ? undefined : effectiveLang}
                        className={`break-words ${
                          lineHasRtl ? "leading-[1.72]" : "leading-[1.5]"
                        }`}
                      >
                        {isMixedBidi ? (
                          splitScriptSegments(cleanText, "rtl").map((seg, idx) =>
                            seg.isRtl ? (
                              showClickable && onInspectWord ? (
                                <ClickableArabic
                                  key={idx}
                                  text={seg.text}
                                  dir="rtl"
                                  lang={activeMeta.tts.htmlLang}
                                  wordCharRegex={activePack.scriptAdapter.wordCharRegex}
                                  onInspect={onInspectWord}
                                />
                              ) : (
                                <bdi key={idx} dir="rtl" lang={activeMeta.tts.htmlLang}>
                                  {seg.text}
                                </bdi>
                              )
                            ) : (
                              <bdi key={idx} dir="ltr" lang="en">
                                {seg.text}
                              </bdi>
                            )
                          )
                        ) : showClickable && onInspectWord && effectiveDir === activePack.dir ? (
                          <ClickableArabic
                            text={cleanText}
                            dir={effectiveDir}
                            lang={effectiveLang}
                            wordCharRegex={activePack.scriptAdapter.wordCharRegex}
                            onInspect={onInspectWord}
                          />
                        ) : (
                          <bdi dir={effectiveDir} lang={effectiveLang}>
                            {cleanText}
                          </bdi>
                        )}
                      </div>
                      {latinLine && (
                        <div
                          dir="ltr"
                          className="mt-1 break-words border-t border-white/[0.07] pt-1 text-[0.78rem] leading-[1.4] text-[var(--text-soft)]/80"
                        >
                          <bdi dir="ltr">{latinLine}</bdi>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Optional 1-line Collapsible / Dismissible Rescue Strip */}
            {phase === "active" && !rescueDismissed && (
              <div className="shrink-0 rounded-[12px] border border-[var(--note-line)] bg-[var(--note-soft)] px-3 py-1.5 text-[0.76rem]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={rescueOpen}
                    onClick={() => setRescueOpen((v) => !v)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <LifeBuoy className="h-3.5 w-3.5 shrink-0 text-[var(--note)]" />
                    <span className="truncate font-medium text-[var(--text)]">
                      Stuck? {rescuePrompt.tip}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={sendSlowerHintCue}
                    className="shrink-0 rounded-full border border-[var(--note-line)] bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] transition hover:bg-white/[0.12]"
                  >
                    Say slower / Hint
                  </button>
                  <button
                    type="button"
                    aria-label="Dismiss tip"
                    onClick={() => setRescueDismissed(true)}
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:bg-white/[0.08] hover:text-[var(--text)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {rescueOpen && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-white/[0.08] pt-1.5 text-[var(--text-soft)]">
                    <span
                      className={
                        activePack.dir === "rtl"
                          ? "arabic-inline text-[0.9rem] leading-[1.55]"
                          : "text-[0.84rem] font-medium"
                      }
                      lang={activeMeta.tts.htmlLang}
                      dir={activePack.dir}
                    >
                      {rescuePrompt.phraseAr}
                    </span>
                    {rescuePrompt.phraseTr && (
                      <span className="text-[11px] text-[var(--muted)]">
                        {rescuePrompt.phraseTr}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Sticky Bottom Call Control Bar (>= 52px pills, zero overlap) */}
            <div className="grid shrink-0 grid-cols-3 gap-2 pt-0.5">
              <button
                type="button"
                aria-pressed={speakerOn}
                onClick={toggleSpeaker}
                className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[18px] border px-2 text-[11px] font-semibold transition active:scale-[0.97] ${
                  speakerOn
                    ? "border-[var(--accent-line)] bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_1px_6px_rgba(0,0,0,0.45)]"
                    : "border-white/[0.08] bg-white/[0.04] text-[var(--muted)] hover:bg-white/[0.07]"
                }`}
              >
                {speakerOn ? (
                  <Volume2 className="h-5 w-5 text-[var(--accent-strong)]" />
                ) : (
                  <VolumeX className="h-5 w-5" />
                )}
                <span>{speakerOn ? "Speaker" : canSwitchSink ? "Earpiece" : "Quiet"}</span>
              </button>

              <button
                type="button"
                aria-pressed={muted}
                disabled={phase !== "active"}
                onClick={toggleMute}
                className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[18px] border px-2 text-[11px] font-semibold transition active:scale-[0.97] disabled:opacity-50 ${
                  muted
                    ? "border-[var(--error-line)] bg-[var(--error-soft)] text-[var(--error-strong)]"
                    : "border-[var(--border-strong)] bg-white/[0.05] text-[var(--text)] hover:bg-white/[0.09]"
                }`}
              >
                {muted ? (
                  <MicOff className="h-5 w-5" />
                ) : (
                  <Mic className="h-5 w-5 text-[var(--voice)]" />
                )}
                <span>{muted ? "Unmute" : "Mute"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (phase === "connecting") {
                    teardownMedia();
                    setPhase("setup");
                  } else {
                    finishAndDebrief();
                  }
                }}
                className="flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[18px] border border-[var(--error-line)] bg-[var(--error-soft)] px-2 text-[11px] font-semibold text-[var(--error-strong)] transition hover:brightness-110 active:scale-[0.97]"
              >
                <PhoneOff className="h-5 w-5" />
                <span>{phase === "connecting" ? "Cancel" : "End"}</span>
              </button>
            </div>
          </div>
        )}

        {/* POST-CALL DEBRIEF SCORECARD */}
        {phase === "debrief" && debrief && (
          <div className="flex flex-col gap-4">
            {debrief.loading ? (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <div className="grid h-14 w-14 place-items-center rounded-full border border-[var(--voice-line)] bg-[var(--voice-soft)] text-[var(--voice)]">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
                <div>
                  <h3 className="m-0 text-[1.05rem] font-semibold text-[var(--text)]">
                    Scoring your call…
                  </h3>
                  <p className="m-0 mt-1 text-[0.82rem] text-[var(--muted)]">
                    Checking fluency, {purityLabel.toLowerCase()}, and vocab reuse.
                  </p>
                </div>
              </div>
            ) : debrief.shortCall ? (
              <div className="space-y-3 py-4 text-center">
                <h3 className="m-0 text-[1.08rem] font-semibold text-[var(--text)]">
                  Quick call ({formatDuration(debrief.durationSec)})
                </h3>
                <p className="mx-auto m-0 max-w-[26rem] text-[0.84rem] leading-relaxed text-[var(--muted)]">
                  Speak at least 2 turns for a full call debrief. You can jump right back in anytime.
                </p>
                {lastDebriefInputRef.current && lastDebriefInputRef.current.turns.length >= 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      lastDebriefInputRef.current &&
                      void runDebrief(lastDebriefInputRef.current, true)
                    }
                    className="mx-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] border border-[var(--border-strong)] bg-white/[0.04] px-4 text-[0.86rem] font-medium text-[var(--text)]"
                  >
                    <RefreshCw className="h-4 w-4" /> Score anyway
                  </button>
                )}
              </div>
            ) : debrief.scorecard ? (
              <ScorecardView
                scorecard={debrief.scorecard}
                dialectId={debrief.dialectId}
                scenarioTitle={debrief.scenarioTitle}
                durationSec={debrief.durationSec}
                notice={debrief.notice}
                onInspectWord={onInspectWord}
                savedStates={savedVocabMap}
                onSaveVocab={(item) => {
                  void handleSaveVocab(debrief.dialectId, item);
                }}
              />
            ) : debrief.quotaBlocked ? (
              <div className="note-card rounded-[12px] px-4 py-3 text-[0.84rem] leading-relaxed text-[var(--text-soft)]">
                {debrief.notice ??
                  "Daily debrief summaries are paused for today — you can keep calling anytime."}
              </div>
            ) : debrief.error ? (
              <div className="space-y-3">
                <div className="rounded-[12px] border border-[var(--error-line)] bg-[var(--error-soft)] px-4 py-3 text-[0.84rem] text-[var(--error-strong)]">
                  {debrief.error}
                </div>
                {lastDebriefInputRef.current && (
                  <button
                    type="button"
                    onClick={() =>
                      lastDebriefInputRef.current &&
                      void runDebrief(lastDebriefInputRef.current, true)
                    }
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] border border-[var(--voice-line)] bg-[var(--voice-soft)] px-4 text-[0.88rem] font-semibold text-[var(--text)]"
                  >
                    <RefreshCw className="h-4 w-4 text-[var(--voice)]" />
                    Retry Debrief
                  </button>
                )}
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setDebrief(null);
                  setPhase("setup");
                }}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] border border-[var(--border-strong)] bg-white/[0.04] px-4 text-[0.88rem] font-medium text-[var(--text)] hover:bg-white/[0.08]"
              >
                New Scenario
              </button>
              <button
                type="button"
                onClick={() => void startLive()}
                className="button button--primary min-h-[48px]! gap-2 rounded-[14px]! px-4 text-[0.88rem]!"
              >
                <Mic className="h-4 w-4" /> Call Again
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
        );
        return isInCallStage && isMobileViewport && typeof document !== "undefined"
          ? createPortal(studioStage, document.body)
          : studioStage;
      })()}

      {/* Quiet Hairline History Accordion */}
      <div className="border-t border-[var(--border)] pt-1">
        <button
          type="button"
          aria-expanded={historyOpen}
          onClick={() => setHistoryOpen((v) => !v)}
          className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[12px] px-2 py-2.5 text-left transition hover:bg-white/[0.03]"
        >
          <span className="inline-flex items-center gap-2 text-[0.85rem] font-medium text-[var(--text-soft)]">
            <History className="h-4 w-4 text-[var(--muted)]" />
            Past Calls &amp; Scorecards
            {historySessions.length > 0 && (
              <span className="text-[12px] tabular-nums text-[var(--muted)]">
                ({historySessions.length})
              </span>
            )}
          </span>
          {historyOpen ? (
            <ChevronUp className="h-4 w-4 text-[var(--muted)]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--muted)]" />
          )}
        </button>

        {historyOpen && (
          <div className="space-y-2 border-t border-[var(--border)] p-3">
            {historyLoading ? (
              <div className="flex items-center justify-center gap-2 py-5 text-[0.82rem] text-[var(--muted)]">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading call history…
              </div>
            ) : historyError ? (
              <div className="rounded-[12px] border border-[var(--error-line)] bg-[var(--error-soft)] px-3 py-2.5 text-[0.8rem] text-[var(--error-strong)]">
                {historyError}
              </div>
            ) : historySessions.length === 0 ? (
              <p className="m-0 py-4 text-center text-[0.82rem] text-[var(--muted)]">
                No debriefed calls yet in {getTrackMeta(dialectId).shortName}. Finish your first call above!
              </p>
            ) : (
              historySessions.map((sess) => {
                const isExpanded = expandedSessionId === sess.id;
                return (
                  <div
                    key={sess.id}
                    className="overflow-hidden rounded-[14px] border border-[var(--border)] bg-white/[0.03]"
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedSessionId(isExpanded ? null : sess.id)}
                      className="flex min-h-[54px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-white/[0.03]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[0.86rem] font-semibold text-[var(--text)]">
                          {sess.scenarioTitle}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] tabular-nums text-[var(--muted)]">
                          <span className="uppercase">{sess.mode}</span>
                          <span>·</span>
                          <span>{formatDuration(sess.durationSec)}</span>
                          {sess.completedAt && (
                            <>
                              <span>·</span>
                              <span>{formatSessionDate(sess.completedAt)}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium tabular-nums">
                        <span className="rounded-md bg-[var(--voice-soft)] px-1.5 py-0.5 text-[var(--voice)]">
                          F {clampScore(sess.fluencyScore)}
                        </span>
                        <span className="rounded-md bg-[var(--correct-soft)] px-1.5 py-0.5 text-[var(--correct-strong)]">
                          {activePack.features.hasDialectContrast ? "P" : "N"} {clampScore(sess.purityScore)}
                        </span>
                        <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent-strong)]">
                          V {clampScore(sess.vocabReuseScore)}
                        </span>
                      </div>
                    </button>
                    {isExpanded && sess.scorecardJson && (
                      <div className="border-t border-[var(--border)] p-3.5">
                        <ScorecardView
                          scorecard={sess.scorecardJson}
                          dialectId={dialectId}
                          scenarioTitle={sess.scenarioTitle}
                          durationSec={sess.durationSec}
                          completedAt={sess.completedAt}
                          onInspectWord={onInspectWord}
                          savedStates={savedVocabMap}
                          onSaveVocab={(item) => {
                            void handleSaveVocab(dialectId, item);
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

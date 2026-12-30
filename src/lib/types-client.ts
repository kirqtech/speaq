import type { ArabiziSettings } from "@/db/schema";
import { getTrackMeta, listTrackMetas } from "@/lib/languages/meta-registry";
import type { TrackId } from "@/lib/languages/types";

export type ArabicFont = "modern" | "classical" | "display";
export type HarakatMode = "adaptive" | "full" | "plain";

export interface UserPrefsDTO {
  activeDialect: TrackId;
  arabicFont: ArabicFont;
  arabicSize: string;
  harakatMode: HarakatMode;
  showArabiziHint: boolean;
  soundEffects: boolean;
  reducedMotion: boolean;
  targetCefr: "A1" | "A2";
  dailyGoalCards: number;
  invisibleInkDefault: boolean;
  scriptMode: "latin" | "arabic";
  arabiziSettings: ArabiziSettings;
}

export interface AuthUserDTO {
  id: string;
  username: string;
  displayName: string;
}

export const DISPLAY_NAME_MAX_LENGTH = 40;

export function formatGreetingName(
  displayName?: string | null,
  username?: string | null
): string {
  const custom = displayName?.trim() ?? "";
  const handle = username?.trim() ?? "";
  if (custom && custom.toLowerCase() !== handle.toLowerCase()) {
    return custom;
  }
  const raw = custom || handle;
  if (!raw) return "";
  return raw === raw.toLowerCase()
    ? raw.charAt(0).toUpperCase() + raw.slice(1)
    : raw;
}

export function getLocalizedGreetingForHour(trackId: string, hour: number): string {
  const period: "morning" | "afternoon" | "evening" =
    hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";

  switch (trackId) {
    case "algerian":
      return period === "morning"
        ? "Sabah l-khir"
        : period === "afternoon"
          ? "Marhaba"
          : "Masa l-khir";
    case "shami":
      return period === "morning"
        ? "Sabah el-kheir"
        : period === "afternoon"
          ? "Marhaba"
          : "Masa el-kheir";
    case "german":
      return period === "morning"
        ? "Guten Morgen"
        : period === "afternoon"
          ? "Hallo"
          : "Guten Abend";
    case "bulgarian":
      return period === "morning"
        ? "Добро утро"
        : period === "afternoon"
          ? "Здравей"
          : "Добър вечер";
    case "lithuanian":
      return period === "morning"
        ? "Labas rytas"
        : period === "afternoon"
          ? "Labas"
          : "Labas vakaras";
    default:
      return "Marhaba";
  }
}

export const ARABIC_SIZE_MAP: Record<string, string> = {
  S: "clamp(1.6rem, 4.2vw, 2.2rem)",
  M: "clamp(1.9rem, 5vw, 2.75rem)",
  L: "clamp(2.25rem, 5.8vw, 3.25rem)",
  XL: "clamp(2.6rem, 6.6vw, 3.85rem)",
};

export const DAILY_GOAL_DEFAULT_CARDS = 20;

export interface DailyGoalPreset {
  id: "light" | "steady" | "deep";
  label: string;
  cards: number;
}

export const DAILY_GOAL_PRESETS: ReadonlyArray<DailyGoalPreset> = [
  { id: "light", label: "Light", cards: 10 },
  { id: "steady", label: "Steady", cards: DAILY_GOAL_DEFAULT_CARDS },
  { id: "deep", label: "Deep", cards: 40 },
];

/**
 * Estimates daily study minutes honestly from a card goal (~22 sec/card).
 * 10 -> 4 min, 20 -> 7 min, 40 -> 15 min.
 */
export function estimateDailyGoalMinutes(cards: number): number {
  const safeCards = Number.isFinite(cards) && cards > 0 ? cards : DAILY_GOAL_DEFAULT_CARDS;
  return Math.max(1, Math.round((safeCards * 22) / 60));
}

export const DEFAULT_PREFS: UserPrefsDTO = {
  activeDialect: "algerian",
  arabicFont: "modern",
  arabicSize: "M",
  harakatMode: "adaptive",
  showArabiziHint: false,
  soundEffects: true,
  reducedMotion: false,
  targetCefr: "A2",
  dailyGoalCards: DAILY_GOAL_DEFAULT_CARDS,
  invisibleInkDefault: false,
  scriptMode: "latin",
  arabiziSettings: { gh: "gh", kh: "kh", qaf: "q", haa: "7" },
};

export interface DialectMetaEntry {
  id: TrackId;
  name: string;
  shortName: string;
  nativeName: string;
  region: string;
  description: string;
  accent: string;
}

export const DIALECT_META: Record<TrackId, DialectMetaEntry> = Object.fromEntries(
  listTrackMetas().map((meta) => [
    meta.id,
    {
      id: meta.id,
      name: meta.name,
      shortName: meta.shortName,
      nativeName: meta.nativeName,
      region: meta.region,
      description: meta.description,
      accent: meta.accent,
    },
  ])
) as Record<TrackId, DialectMetaEntry>;

export function getClientTrackMeta(trackId: string | null | undefined): DialectMetaEntry {
  const meta = getTrackMeta(trackId);
  return {
    id: meta.id,
    name: meta.name,
    shortName: meta.shortName,
    nativeName: meta.nativeName,
    region: meta.region,
    description: meta.description,
    accent: meta.accent,
  };
}

export interface ReadinessSummaryInput {
  a1ReadinessPct: number;
  a1MasteredCount?: number;
  a1Tier1Count?: number;
  a2ReadinessPct?: number;
  masteredCount: number;
  tier1Count?: number;
  tier1Lexemes: number;
}

export function resolveReadinessMilestone(
  targetCefr: "A1" | "A2",
  summary: ReadinessSummaryInput
): { level: "A1" | "A2"; pct: number; masteredCount: number; coreWordTotal: number } {
  const a2Total = summary.tier1Count ?? summary.tier1Lexemes;
  if (targetCefr === "A1" || summary.a1ReadinessPct < 100) {
    return {
      level: "A1",
      pct: summary.a1ReadinessPct,
      masteredCount: summary.a1MasteredCount ?? summary.masteredCount,
      coreWordTotal: summary.a1Tier1Count ?? a2Total,
    };
  }
  return {
    level: "A2",
    pct: summary.a2ReadinessPct ?? summary.a1ReadinessPct,
    masteredCount: summary.masteredCount,
    coreWordTotal: a2Total,
  };
}

import type { ArabiziSettings, DialectId } from "@/db/schema";
import { getTrackMeta } from "@/lib/languages/registry";

export type ArabicFont = "modern" | "classical" | "display";
export type HarakatMode = "adaptive" | "full" | "plain";

export interface UserPrefsDTO {
  activeDialect: DialectId;
  arabicFont: ArabicFont;
  arabicSize: string;
  harakatMode: HarakatMode;
  /** @deprecated Kept optional during migration; UI no longer uses German hints. */
  showGermanHints?: boolean;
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

export const ARABIC_SIZE_MAP: Record<string, string> = {
  S: "clamp(1.6rem, 4.2vw, 2.2rem)",
  M: "clamp(1.9rem, 5vw, 2.75rem)",
  L: "clamp(2.25rem, 5.8vw, 3.25rem)",
  XL: "clamp(2.6rem, 6.6vw, 3.85rem)",
};

export const DEFAULT_PREFS: UserPrefsDTO = {
  activeDialect: "algerian",
  arabicFont: "modern",
  arabicSize: "M",
  harakatMode: "adaptive",
  showArabiziHint: false,
  soundEffects: true,
  reducedMotion: false,
  targetCefr: "A2",
  dailyGoalCards: 40,
  invisibleInkDefault: false,
  scriptMode: "latin",
  arabiziSettings: { gh: "gh", kh: "kh", qaf: "q", haa: "7" },
};

const shamiMeta = getTrackMeta("shami");
const algerianMeta = getTrackMeta("algerian");

export const DIALECT_META: Record<
  DialectId,
  {
    id: DialectId;
    name: string;
    shortName: string;
    nativeName: string;
    region: string;
    description: string;
    accent: string;
  }
> = {
  shami: {
    id: "shami",
    name: shamiMeta.name,
    shortName: shamiMeta.shortName,
    nativeName: shamiMeta.nativeName,
    region: shamiMeta.region,
    description: shamiMeta.description,
    accent: shamiMeta.accent,
  },
  algerian: {
    id: "algerian",
    name: algerianMeta.name,
    shortName: algerianMeta.shortName,
    nativeName: algerianMeta.nativeName,
    region: algerianMeta.region,
    description: algerianMeta.description,
    accent: algerianMeta.accent,
  },
};

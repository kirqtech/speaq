import type { ArabiziSettings, DialectId } from "@/db/schema";

export type ArabicFont = "modern" | "classical" | "display";
export type HarakatMode = "adaptive" | "full" | "plain";

export interface UserPrefsDTO {
  activeDialect: DialectId;
  arabicFont: ArabicFont;
  arabicSize: string;
  harakatMode: HarakatMode;
  showGermanHints: boolean;
  showArabiziHint: boolean;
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
  S: "1.9rem",
  M: "2.5rem",
  L: "3.15rem",
  XL: "3.8rem",
};

export const DEFAULT_PREFS: UserPrefsDTO = {
  activeDialect: "shami",
  arabicFont: "modern",
  arabicSize: "M",
  harakatMode: "adaptive",
  showGermanHints: true,
  showArabiziHint: false,
  dailyGoalCards: 40,
  invisibleInkDefault: false,
  scriptMode: "latin",
  arabiziSettings: { gh: "gh", kh: "kh", qaf: "q", haa: "7" },
};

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
    name: "Shami (Levantine)",
    shortName: "Shami",
    nativeName: "شامي",
    region: "Damascus · Beirut · Amman",
    description: "Urban Levantine spoken Arabic — connected to your Nateq corpus (2,500+ entries).",
    accent: "#10b981",
  },
  algerian: {
    id: "algerian",
    name: "Algerian Darja",
    shortName: "Darja",
    nativeName: "دارجة",
    region: "Algiers · Central",
    description: "Authentic everyday Algiers Darja — راني, ن- prefix, ما...ش negation, تاع possessive.",
    accent: "#38bdf8",
  },
};

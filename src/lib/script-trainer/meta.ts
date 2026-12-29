import type { TrackId } from "@/lib/languages/types";

/**
 * Client-safe metadata for optional script primers (zero `zod`, zero full packs).
 * Keeps entry cards in `TodayView` / `PathView` decoupled from `ScriptBootcampModal`
 * and the full `src/data/script-bootcamps.ts` / `src/lib/script-trainer/packs/*` payloads.
 */
export interface ScriptBootcampMeta {
  key: "arabic" | "cyrillic" | (string & {});
  title: string;
  subtitle: string;
  nativeName: string;
  dir: "rtl" | "ltr";
  htmlLang: string;
  defaultTrackId: TrackId;
  estimatedMinutes: number;
  translitLabel?: string;
}

const ARABIC_BOOTCAMP_META: ScriptBootcampMeta = {
  key: "arabic",
  title: "Arabic Script Basics",
  subtitle:
    "Spoken-first primer for everyday Darja and Shami — short vowels, connecting shapes, Arabizi digits, and all 14 sun letters.",
  nativeName: "الحروف العربية",
  dir: "rtl",
  htmlLang: "ar",
  defaultTrackId: "shami",
  estimatedMinutes: 8,
  translitLabel: "Arabizi",
};

const CYRILLIC_BOOTCAMP_META: ScriptBootcampMeta = {
  key: "cyrillic",
  title: "Bulgarian Cyrillic Basics",
  subtitle:
    "Spoken-first primer for everyday Sofia Bulgarian — look-alikes, false friends, unique letters (Ъ, Щ), and stress marks.",
  nativeName: "Българска кирилица",
  dir: "ltr",
  htmlLang: "bg",
  defaultTrackId: "bulgarian",
  estimatedMinutes: 6,
  translitLabel: "Translit",
};

export const SCRIPT_BOOTCAMP_METAS: Record<string, ScriptBootcampMeta> = {
  arabic: ARABIC_BOOTCAMP_META,
  cyrillic: CYRILLIC_BOOTCAMP_META,
};

export function getScriptBootcampMeta(scriptKey: string): ScriptBootcampMeta | null {
  return SCRIPT_BOOTCAMP_METAS[scriptKey.toLowerCase()] ?? null;
}

export function getScriptBootcampMetaForTrack(
  trackId: string,
  script?: string
): ScriptBootcampMeta | null {
  if (script) {
    const normalized = script.toLowerCase();
    if (normalized === "latin") return null;
    return SCRIPT_BOOTCAMP_METAS[normalized] ?? null;
  }

  switch (trackId) {
    case "shami":
    case "algerian":
      return ARABIC_BOOTCAMP_META;
    case "bulgarian":
      return CYRILLIC_BOOTCAMP_META;
    case "german":
    case "lithuanian":
    default:
      return null;
  }
}

import type {
  DialectId,
  LanguageId,
  LanguageSelection,
  LanguageThemeTokens,
  PackFeatures,
  ScriptKind,
  TextDirection,
  TrackId,
  TtsConfig,
} from "./types";

/**
 * Pure, client-safe metadata for a single course track.
 * Contains zero `zod`, zero server prompts, and zero `loadCurriculum()` / data imports
 * so client views (`TodayView`, `PathView`, etc.) never pull server packs into browser bundles.
 */
export interface TrackMeta {
  id: TrackId;
  languageId: LanguageId;
  dialectId?: DialectId;
  name: string;
  shortName: string;
  nativeName: string;
  region: string;
  regionDefault: string;
  description: string;
  accent: string;
  dir: TextDirection;
  script: ScriptKind;
  theme: LanguageThemeTokens;
  tts: TtsConfig;
  features: PackFeatures;
  sortOrder: number;
  idPrefix: string;
}

export interface LanguageMeta {
  id: LanguageId;
  name: string;
  nativeName: string;
  dir: TextDirection;
  script: ScriptKind;
  features: PackFeatures;
  trackIds: readonly TrackId[];
}

export const DEFAULT_TRACK_ID: TrackId = "algerian";

const ARABIC_FEATURES: PackFeatures = {
  hasHarakatFading: true,
  hasArabizi: true,
  nativeScriptLabel: "Arabic",
  hasMorphologyLab: true,
  hasCliticSurgery: true,
  hasMinimalPairs: true,
  hasDialectContrast: true,
  hasNateqSync: true,
  hasVerbLab: true,
};

const GERMAN_FEATURES: PackFeatures = {
  hasHarakatFading: false,
  hasDisplayFading: false,
  hasArabizi: false,
  hasTranslitMode: false,
  nativeScriptLabel: "German",
  hasMorphologyLab: false,
  hasCliticSurgery: false,
  hasMinimalPairs: false,
  hasDialectContrast: false,
  hasNateqSync: false,
  hasVerbLab: true,
};

const BULGARIAN_FEATURES: PackFeatures = {
  hasHarakatFading: false,
  hasDisplayFading: false,
  hasArabizi: false,
  hasTranslitMode: true,
  nativeScriptLabel: "Cyrillic",
  translitLabel: "Latin",
  hasMorphologyLab: false,
  hasCliticSurgery: false,
  hasMinimalPairs: false,
  hasDialectContrast: false,
  hasNateqSync: false,
  hasVerbLab: true,
};

const LITHUANIAN_FEATURES: PackFeatures = {
  hasHarakatFading: false,
  hasDisplayFading: false,
  hasArabizi: false,
  hasTranslitMode: false,
  nativeScriptLabel: "Lithuanian",
  hasMorphologyLab: false,
  hasCliticSurgery: false,
  hasMinimalPairs: false,
  hasDialectContrast: false,
  hasNateqSync: false,
  hasVerbLab: true,
};

export const LANGUAGE_METAS: readonly LanguageMeta[] = [
  {
    id: "arabic",
    name: "Arabic",
    nativeName: "العربية",
    dir: "rtl",
    script: "arabic",
    features: ARABIC_FEATURES,
    trackIds: ["shami", "algerian"],
  },
  {
    id: "german",
    name: "German",
    nativeName: "Deutsch",
    dir: "ltr",
    script: "latin",
    features: GERMAN_FEATURES,
    trackIds: ["german"],
  },
  {
    id: "bulgarian",
    name: "Bulgarian",
    nativeName: "Български",
    dir: "ltr",
    script: "cyrillic",
    features: BULGARIAN_FEATURES,
    trackIds: ["bulgarian"],
  },
  {
    id: "lithuanian",
    name: "Lithuanian",
    nativeName: "Lietuvių",
    dir: "ltr",
    script: "latin",
    features: LITHUANIAN_FEATURES,
    trackIds: ["lithuanian"],
  },
];

export const TRACK_METAS: readonly TrackMeta[] = [
  {
    id: "shami",
    languageId: "arabic",
    dialectId: "shami",
    name: "Shami (Levantine)",
    shortName: "Shami",
    nativeName: "شامي",
    region: "Damascus · Beirut · Amman",
    regionDefault: "Damascus / Beirut / Amman neutral",
    description: "Urban Levantine spoken Arabic — connected to your Nateq corpus (2,500+ entries).",
    accent: "#1ea67a",
    dir: "rtl",
    script: "arabic",
    theme: {
      bg: "#070908",
      panel: "#131815",
      text: "#f4f2ec",
      accent: "#1ea67a",
      accentStrong: "#68d4ae",
      accentRgb: "30, 166, 122",
      inkOnAccent: "#090b0a",
      note: "#e0bd72",
      voice: "#6ac7da",
    },
    tts: {
      geminiVoice: "Kore",
      bcp47Priority: ["ar-lb", "ar-sy", "ar-jo", "ar-ps", "ar"],
      fallbackLang: "ar-LB",
      htmlLang: "ar-LB",
    },
    features: ARABIC_FEATURES,
    sortOrder: 1,
    idPrefix: "sh-",
  },
  {
    id: "algerian",
    languageId: "arabic",
    dialectId: "algerian",
    name: "Algerian Darja",
    shortName: "Darja",
    nativeName: "دارجة",
    region: "Algiers · Central",
    regionDefault: "Algiers / Central",
    description: "Everyday Algiers Darja — spoken verb prefixes, circumfix negation, and street phrasing.",
    accent: "#df7d54",
    dir: "rtl",
    script: "arabic",
    theme: {
      bg: "#090706",
      panel: "#181310",
      text: "#f5f1ea",
      accent: "#df7d54",
      accentStrong: "#f2a482",
      accentRgb: "223, 125, 84",
      inkOnAccent: "#0d0907",
      note: "#e5c074",
      voice: "#a99ff2",
    },
    tts: {
      geminiVoice: "Puck",
      bcp47Priority: ["ar-dz", "ar-tn", "ar-ma", "ar"],
      fallbackLang: "ar-DZ",
      htmlLang: "ar-DZ",
    },
    features: ARABIC_FEATURES,
    sortOrder: 2,
    idPrefix: "dz-",
  },
  {
    id: "german",
    languageId: "german",
    name: "German",
    shortName: "German",
    nativeName: "Deutsch",
    region: "Germany · Austria · Switzerland",
    regionDefault: "Standard everyday German (Hochdeutsch / Umgangssprache)",
    description:
      "Everyday spoken German with modal particles (mal, doch, halt) and natural contractions instead of stiff textbook phrasing.",
    accent: "#cfae62",
    dir: "ltr",
    script: "latin",
    theme: {
      bg: "#090807",
      panel: "#161412",
      text: "#f5f1ea",
      accent: "#cfae62",
      accentStrong: "#e6cc8c",
      accentRgb: "207, 174, 98",
      inkOnAccent: "#0d0907",
      note: "#ca5f57",
      voice: "#8aa3ba",
    },
    tts: {
      geminiVoice: "Charon",
      bcp47Priority: ["de-de", "de-at", "de-ch", "de"],
      fallbackLang: "de-DE",
      htmlLang: "de-DE",
    },
    features: GERMAN_FEATURES,
    sortOrder: 3,
    idPrefix: "de-",
  },
  {
    id: "bulgarian",
    languageId: "bulgarian",
    name: "Bulgarian",
    shortName: "Bulgarian",
    nativeName: "Български",
    region: "Sofia · Plovdiv · Varna",
    regionDefault: "Urban Sofia / standard spoken Bulgarian",
    description:
      "Everyday spoken Bulgarian with Cyrillic + 2009 Latin transliteration, postposed definite articles, and да-clauses.",
    accent: "#5ca37e",
    dir: "ltr",
    script: "cyrillic",
    theme: {
      bg: "#070908",
      panel: "#111613",
      text: "#f5f1ea",
      accent: "#5ca37e",
      accentStrong: "#8ec7a8",
      accentRgb: "92, 163, 126",
      inkOnAccent: "#0d0907",
      note: "#cb5f64",
      voice: "#b8c2c7",
    },
    tts: {
      geminiVoice: "Aoede",
      bcp47Priority: ["bg-bg", "bg"],
      fallbackLang: "bg-BG",
      htmlLang: "bg-BG",
    },
    features: BULGARIAN_FEATURES,
    sortOrder: 4,
    idPrefix: "bg-",
  },
  {
    id: "lithuanian",
    languageId: "lithuanian",
    name: "Lithuanian",
    shortName: "Lithuanian",
    nativeName: "Lietuvių",
    region: "Vilnius · Kaunas · Klaipėda",
    regionDefault: "Everyday standard Lithuanian (Vilnius neutral)",
    description:
      "Everyday spoken Lithuanian with full diacritics (ą č ę ė į š ų ū ž), natural tu/jūs register, and genitive café phrasing.",
    accent: "#d89c46",
    dir: "ltr",
    script: "latin",
    theme: {
      bg: "#090806",
      panel: "#121512",
      text: "#f5f1ea",
      accent: "#d89c46",
      accentStrong: "#ecc07a",
      accentRgb: "216, 156, 70",
      inkOnAccent: "#0d0907",
      note: "#c86258",
      voice: "#3e9a6b",
    },
    tts: {
      geminiVoice: "Leda",
      bcp47Priority: ["lt-lt", "lt"],
      fallbackLang: "lt-LT",
      htmlLang: "lt-LT",
    },
    features: LITHUANIAN_FEATURES,
    sortOrder: 5,
    idPrefix: "lt-",
  },
];

const languageMetaById = new Map<LanguageId, LanguageMeta>(
  LANGUAGE_METAS.map((lang) => [lang.id, lang])
);

const trackMetaById = new Map<TrackId, TrackMeta>(
  TRACK_METAS.map((track) => [track.id, track])
);

export const TRACK_IDS = TRACK_METAS.map((t) => t.id) as [TrackId, ...TrackId[]];

export function isValidTrackId(value: string | null | undefined): value is TrackId {
  if (!value) return false;
  return trackMetaById.has(value as TrackId);
}

export function parseTrackId(value: string | null | undefined): TrackId | null {
  return isValidTrackId(value) ? value : null;
}

export function resolveTrackId(
  requested: string | null | undefined,
  fallback?: string | null | undefined
): TrackId {
  if (isValidTrackId(requested)) return requested;
  if (isValidTrackId(fallback)) return fallback;
  return DEFAULT_TRACK_ID;
}

export function getTrackMeta(trackId: string | null | undefined): TrackMeta {
  if (isValidTrackId(trackId)) {
    const meta = trackMetaById.get(trackId);
    if (meta) return meta;
  }
  return trackMetaById.get(DEFAULT_TRACK_ID)!;
}

export function getLanguageMeta(languageId: LanguageId): LanguageMeta {
  const meta = languageMetaById.get(languageId);
  if (!meta) {
    throw new Error(`Language metadata not registered: "${languageId}"`);
  }
  return meta;
}

export function getLanguageMetaForTrack(trackId: string | null | undefined): LanguageMeta {
  const track = getTrackMeta(trackId);
  return languageMetaById.get(track.languageId)!;
}

export function listTrackMetas(): TrackMeta[] {
  return [...TRACK_METAS].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function listLanguageMetas(): LanguageMeta[] {
  return [...LANGUAGE_METAS];
}

export function getSiblingTrackMeta(trackId: string | null | undefined): TrackMeta | null {
  const resolved = resolveTrackId(trackId);
  const track = getTrackMeta(resolved);
  const lang = getLanguageMeta(track.languageId);
  const siblingId = lang.trackIds.find((id) => id !== resolved);
  return siblingId ? getTrackMeta(siblingId) : null;
}

export function selectionFromTrackId(trackId: TrackId): LanguageSelection {
  const meta = getTrackMeta(trackId);
  return meta.dialectId
    ? { languageId: meta.languageId, dialectId: meta.dialectId }
    : { languageId: meta.languageId };
}

export function trackIdFromSelection(selection: LanguageSelection): TrackId {
  if (selection.languageId === "arabic") {
    const candidate: DialectId = selection.dialectId === "shami" ? "shami" : "algerian";
    return candidate;
  }
  return selection.languageId;
}

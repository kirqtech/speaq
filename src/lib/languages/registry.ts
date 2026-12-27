import { z } from "zod";
import { arabicPack } from "./arabic";
import { bulgarianPack } from "./bulgarian";
import { createGenericDiagnosticsAdapter } from "./defaults";
import { germanPack } from "./german";
import { lithuanianPack } from "./lithuanian";
import type {
  DiagnosticsAdapter,
  DialectId,
  DialectVariantMeta,
  LanguageId,
  LanguagePack,
  LanguageSelection,
  TrackId,
} from "./types";

/**
 * Registered LanguagePacks.
 * Keeps `arabicPack` (Shami + Algerian Darja) as the default flagship track
 * alongside starter Unit 00 packs for German, Bulgarian, and Lithuanian.
 */
export const LANGUAGE_PACKS: readonly LanguagePack[] = [
  arabicPack,
  germanPack,
  bulgarianPack,
  lithuanianPack,
];

export const DEFAULT_TRACK_ID: TrackId = "algerian";

const packByLanguage = new Map<LanguageId, LanguagePack>();
const packByTrack = new Map<TrackId, LanguagePack>();
const metaByTrack = new Map<TrackId, DialectVariantMeta>();

for (const pack of LANGUAGE_PACKS) {
  packByLanguage.set(pack.id, pack);
  for (const track of pack.tracks) {
    packByTrack.set(track.id, pack);
    metaByTrack.set(track.id, track);
  }
}

export const REGISTERED_TRACK_IDS = [...metaByTrack.keys()] as [TrackId, ...TrackId[]];

/**
 * Zod schema backed by currently registered tracks — drop-in replacement for
 * `z.enum(["shami", "algerian"])`.
 */
export const trackIdSchema = z.enum(REGISTERED_TRACK_IDS);

const genericDiagnostics = createGenericDiagnosticsAdapter();

export function isValidTrackId(value: string | null | undefined): value is TrackId {
  if (!value) return false;
  return metaByTrack.has(value as TrackId);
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

export function getPack(languageId: LanguageId): LanguagePack {
  const pack = packByLanguage.get(languageId);
  if (!pack) {
    throw new Error(`Language pack not registered: "${languageId}"`);
  }
  return pack;
}

export function getPackForTrack(trackId: string | null | undefined): LanguagePack {
  if (isValidTrackId(trackId)) {
    const pack = packByTrack.get(trackId);
    if (pack) return pack;
  }
  return packByTrack.get(DEFAULT_TRACK_ID)!;
}

export function getTrackMeta(trackId: string | null | undefined): DialectVariantMeta {
  if (isValidTrackId(trackId)) {
    const meta = metaByTrack.get(trackId);
    if (meta) return meta;
  }
  return metaByTrack.get(DEFAULT_TRACK_ID)!;
}

export function listTracks(): DialectVariantMeta[] {
  return [...metaByTrack.values()].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function listLanguages(): LanguagePack[] {
  return [...LANGUAGE_PACKS];
}

export function getSiblingTrack(
  trackId: string | null | undefined
): DialectVariantMeta | null {
  const resolved = resolveTrackId(trackId);
  const pack = getPackForTrack(resolved);
  return pack.tracks.find((t) => t.id !== resolved) ?? null;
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

export function getDiagnosticsForTrack(
  trackId: string | null | undefined
): DiagnosticsAdapter {
  const pack = getPackForTrack(trackId);
  return pack.diagnostics ?? genericDiagnostics;
}

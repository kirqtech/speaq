import { z } from "zod";
import { arabicPack } from "./arabic";
import { bulgarianPack } from "./bulgarian";
import { createGenericDiagnosticsAdapter } from "./defaults";
import { germanPack } from "./german";
import { lithuanianPack } from "./lithuanian";
import {
  DEFAULT_TRACK_ID,
  isValidTrackId,
  parseTrackId,
  resolveTrackId,
  selectionFromTrackId,
  trackIdFromSelection,
} from "./meta-registry";
import type {
  DiagnosticsAdapter,
  DialectVariantMeta,
  LanguageId,
  LanguagePack,
  TrackId,
} from "./types";

export {
  DEFAULT_TRACK_ID,
  LANGUAGE_METAS,
  TRACK_IDS,
  TRACK_METAS,
  getLanguageMeta,
  getLanguageMetaForTrack,
  getSiblingTrackMeta,
  isValidTrackId,
  listLanguageMetas,
  listTrackMetas,
  parseTrackId,
  resolveTrackId,
  selectionFromTrackId,
  trackIdFromSelection,
  type LanguageMeta,
  type TrackMeta,
} from "./meta-registry";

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

export function getDiagnosticsForTrack(
  trackId: string | null | undefined
): DiagnosticsAdapter {
  const pack = getPackForTrack(trackId);
  return pack.diagnostics ?? genericDiagnostics;
}

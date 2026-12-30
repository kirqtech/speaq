import { EIT_CHECKPOINTS } from "@/data/eit/checkpoints";
import type { EitCheckpointDTO } from "@/lib/types-curriculum";
import type { TrackId } from "@/lib/languages/types";

export { EIT_CHECKPOINTS };

/**
 * Returns all curated EIT milestone checkpoints for a language track, ordered by
 * ascending milestoneNumber (04, 08, 12, 16, 20, 24).
 * Starter packs that currently have fewer than 4 units return an empty array cleanly.
 */
export function getEitCheckpointsForTrack(trackId: TrackId): EitCheckpointDTO[] {
  return EIT_CHECKPOINTS.filter((cp) => cp.trackId === trackId).sort(
    (a, b) => a.milestoneNumber - b.milestoneNumber
  );
}

/**
 * Looks up the optional EIT checkpoint attached to a specific Path unit ID.
 */
export function getEitCheckpointForUnit(
  trackId: TrackId,
  unitId: string
): EitCheckpointDTO | null {
  return (
    EIT_CHECKPOINTS.find((cp) => cp.trackId === trackId && cp.unitId === unitId) ?? null
  );
}

export function getEitCheckpointById(checkpointId: string): EitCheckpointDTO | null {
  return EIT_CHECKPOINTS.find((cp) => cp.id === checkpointId) ?? null;
}

export function hasEitCheckpoints(trackId: TrackId): boolean {
  return EIT_CHECKPOINTS.some((cp) => cp.trackId === trackId);
}

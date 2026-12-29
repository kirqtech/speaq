import { z } from "zod";

export const HANDLE_RE = /^[a-z0-9_]{3,24}$/;
export const BIO_MAX_LENGTH = 160;
export const PROFILE_DISPLAY_NAME_MAX_LENGTH = 40;
export const PROFILE_SEARCH_LIMIT_MAX = 20;

export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

export function validateHandle(
  raw: string
): { ok: true; handle: string } | { ok: false; error: string } {
  const normalized = normalizeHandle(raw);
  if (!HANDLE_RE.test(normalized)) {
    return {
      ok: false,
      error: "Handle must be 3–24 characters using lowercase letters, numbers, or underscores.",
    };
  }
  return { ok: true, handle: normalized };
}

export const handleSchema = z
  .string()
  .transform(normalizeHandle)
  .refine((val) => HANDLE_RE.test(val), {
    message: "Handle must be 3–24 characters using lowercase letters, numbers, or underscores.",
  });

export const profileUpdateSchema = z.object({
  handle: z
    .union([
      z.literal(""),
      z.null(),
      z
        .string()
        .transform(normalizeHandle)
        .refine((val) => val.length === 0 || HANDLE_RE.test(val), {
          message:
            "Handle must be 3–24 characters using lowercase letters, numbers, or underscores.",
        }),
    ])
    .optional(),
  displayName: z
    .string()
    .trim()
    .max(PROFILE_DISPLAY_NAME_MAX_LENGTH, "Display name must be at most 40 characters.")
    .nullable()
    .optional(),
  bio: z
    .union([
      z.null(),
      z.string().trim().max(BIO_MAX_LENGTH, "Bio must be at most 160 characters."),
    ])
    .optional(),
  isPublic: z.boolean().optional(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export interface ActiveDialectSummaryDTO {
  dialectId: string;
  cardsCount: number;
  cardsReviewed: number;
  lastActiveDate: string | null;
}

export interface LearnerStatsSummaryDTO {
  streak: number;
  activityXp: number;
  cardsReviewed: number;
  lessonsCompleted: number;
  minutesStudied: number;
  activeDialects: ActiveDialectSummaryDTO[];
}

export interface OwnProfileDTO {
  userId: string;
  username: string;
  displayName: string;
  handle: string | null;
  bio: string | null;
  isPublic: boolean;
  followersCount: number;
  followingCount: number;
  stats: LearnerStatsSummaryDTO;
  updatedAt: string | null;
}

export interface PublicProfileDTO {
  handle: string;
  displayName: string;
  bio: string | null;
  isPublic: boolean;
  isOwner: boolean;
  isFollowing: boolean;
  followersCount: number;
  followingCount: number;
  stats: LearnerStatsSummaryDTO;
}

export interface ProfileSearchItemDTO {
  handle: string;
  displayName: string;
  bio: string | null;
  isFollowing: boolean;
  followersCount: number;
  activeDialectIds: string[];
}

/**
 * Deterministic Activity XP computed strictly from real persisted learner activity.
 * No invented bonuses or server-fabricated scores.
 */
export function computeActivityXp(totals: {
  cardsReviewed: number;
  lessonsCompleted: number;
  aiTurns: number;
}): number {
  const cards = Math.max(0, Math.trunc(totals.cardsReviewed || 0));
  const lessons = Math.max(0, Math.trunc(totals.lessonsCompleted || 0));
  const turns = Math.max(0, Math.trunc(totals.aiTurns || 0));
  return cards * 2 + lessons * 20 + turns * 3;
}

/**
 * Privacy gate: a private profile is visible only to its owner.
 */
export function canViewFullProfile(
  profile: { userId: string; isPublic: boolean },
  viewerId: string | null
): boolean {
  if (profile.isPublic) return true;
  if (!viewerId) return false;
  return profile.userId === viewerId;
}

/**
 * Guard for follow mutations: reject missing/private targets with 404 and self-follow with 400.
 */
export function validateFollowAttempt(
  viewerId: string,
  target: { userId: string; isPublic: boolean } | null
): { ok: true } | { ok: false; status: 400 | 404; error: string } {
  if (!target) {
    return { ok: false, status: 404, error: "Profile not found." };
  }
  if (target.userId === viewerId) {
    return { ok: false, status: 400, error: "You cannot follow your own profile." };
  }
  if (!target.isPublic) {
    return { ok: false, status: 404, error: "Profile not found." };
  }
  return { ok: true };
}

/**
 * Detects Postgres unique violation (23505), including Drizzle-wrapped `cause` errors.
 */
export function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const candidate = err as { code?: unknown; cause?: unknown };
  if (candidate.code === "23505") return true;
  if (candidate.cause && typeof candidate.cause === "object") {
    const cause = candidate.cause as { code?: unknown };
    if (cause.code === "23505") return true;
  }
  return false;
}

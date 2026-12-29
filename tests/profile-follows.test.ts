import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BIO_MAX_LENGTH,
  canViewFullProfile,
  computeActivityXp,
  isUniqueViolation,
  normalizeHandle,
  profileUpdateSchema,
  validateFollowAttempt,
  validateHandle,
} from "@/lib/profile";

// Mocked auth + DB for API route contract tests
const mockGetSessionUser = vi.fn();
const mockGetDb = vi.fn();
const mockEnsureUserProfile = vi.fn();
const mockGetOwnProfileDTO = vi.fn();
const mockFindProfileByHandle = vi.fn();
const mockGetFollowCounts = vi.fn();
const mockGetPublicProfileByHandle = vi.fn();

vi.mock("@/lib/auth", () => ({
  getSessionUser: () => mockGetSessionUser(),
}));

vi.mock("@/db", async () => {
  const actual = await vi.importActual<typeof import("@/db/schema")>("@/db/schema");
  return {
    getDb: () => mockGetDb(),
    schema: actual,
  };
});

vi.mock("@/lib/profile-server", () => ({
  ensureUserProfile: (...args: unknown[]) => mockEnsureUserProfile(...args),
  getOwnProfileDTO: (...args: unknown[]) => mockGetOwnProfileDTO(...args),
  findProfileByHandle: (...args: unknown[]) => mockFindProfileByHandle(...args),
  getFollowCounts: (...args: unknown[]) => mockGetFollowCounts(...args),
  getPublicProfileByHandle: (...args: unknown[]) => mockGetPublicProfileByHandle(...args),
  listFollowConnections: vi.fn().mockResolvedValue([]),
  searchPublicProfiles: vi.fn().mockResolvedValue([]),
}));

import { PATCH as patchProfile } from "@/app/api/profile/route";
import { GET as getProfileByHandle } from "@/app/api/profile/[handle]/route";
import {
  DELETE as unfollowProfile,
  POST as followProfile,
} from "@/app/api/profile/[handle]/follow/route";
import { resetRateLimitsForTest } from "@/lib/rate-limit";

describe("profile handle & payload validation", () => {
  it("normalizes leading @, whitespace, and uppercase letters", () => {
    expect(normalizeHandle("  @Amine_DZ ")).toBe("amine_dz");
    expect(validateHandle("@Nour_22")).toEqual({ ok: true, handle: "nour_22" });
  });

  it("rejects handles that are too short, too long, or contain invalid characters", () => {
    expect(validateHandle("ab").ok).toBe(false);
    expect(validateHandle("a".repeat(25)).ok).toBe(false);
    expect(validateHandle("bad-handle").ok).toBe(false);
    expect(validateHandle("bad handle").ok).toBe(false);
    expect(validateHandle("name!").ok).toBe(false);
  });

  it("accepts boundary handle lengths (3 and 24 chars)", () => {
    expect(validateHandle("abc")).toEqual({ ok: true, handle: "abc" });
    expect(validateHandle("a".repeat(24))).toEqual({ ok: true, handle: "a".repeat(24) });
  });

  it("enforces bio max length of 160 characters", () => {
    expect(profileUpdateSchema.safeParse({ bio: "x".repeat(BIO_MAX_LENGTH) }).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ bio: "x".repeat(BIO_MAX_LENGTH + 1) }).success).toBe(
      false
    );
  });

  it("computes deterministic honest Activity XP from real totals", () => {
    expect(computeActivityXp({ cardsReviewed: 0, lessonsCompleted: 0, aiTurns: 0 })).toBe(0);
    expect(computeActivityXp({ cardsReviewed: 15, lessonsCompleted: 2, aiTurns: 4 })).toBe(
      15 * 2 + 2 * 20 + 4 * 3
    );
  });

  it("detects Postgres 23505 unique violations directly and via Drizzle cause", () => {
    expect(isUniqueViolation({ code: "23505" })).toBe(true);
    expect(isUniqueViolation({ cause: { code: "23505" } })).toBe(true);
    expect(isUniqueViolation({ code: "22P02" })).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});

describe("privacy & follow guards", () => {
  it("hides private profiles from strangers and unauthenticated viewers, allows owner", () => {
    const priv = { userId: "u-owner", isPublic: false };
    expect(canViewFullProfile(priv, null)).toBe(false);
    expect(canViewFullProfile(priv, "u-stranger")).toBe(false);
    expect(canViewFullProfile(priv, "u-owner")).toBe(true);

    const pub = { userId: "u-owner", isPublic: true };
    expect(canViewFullProfile(pub, null)).toBe(true);
    expect(canViewFullProfile(pub, "u-stranger")).toBe(true);
  });

  it("rejects self-follow with 400 and missing/private follow target with 404", () => {
    expect(validateFollowAttempt("u-1", null)).toEqual({
      ok: false,
      status: 404,
      error: "Profile not found.",
    });
    expect(validateFollowAttempt("u-1", { userId: "u-1", isPublic: true })).toEqual({
      ok: false,
      status: 400,
      error: "You cannot follow your own profile.",
    });
    expect(validateFollowAttempt("u-1", { userId: "u-2", isPublic: false })).toEqual({
      ok: false,
      status: 404,
      error: "Profile not found.",
    });
    expect(validateFollowAttempt("u-1", { userId: "u-2", isPublic: true })).toEqual({ ok: true });
  });
});

describe("profile & follow API route handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTest();
  });

  it("returns 404 for private profiles requested by strangers", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "u-stranger",
      username: "stranger",
      displayName: "Stranger",
    });
    mockGetPublicProfileByHandle.mockResolvedValue(null);

    const res = await getProfileByHandle(
      new Request("http://localhost/api/profile/secret_user"),
      { params: Promise.resolve({ handle: "secret_user" }) }
    );
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body).toEqual({ error: "Profile not found." });
  });

  it("returns 409 when PATCH /api/profile hits a duplicate handle (23505)", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "u-1",
      username: "alice",
      displayName: "Alice",
    });
    mockEnsureUserProfile.mockResolvedValue({
      userId: "u-1",
      handle: null,
      bio: null,
      isPublic: false,
    });
    mockGetDb.mockReturnValue({
      update: () => ({
        set: () => ({
          where: () => Promise.reject({ cause: { code: "23505" } }),
        }),
      }),
    });

    const res = await patchProfile(
      new Request("http://localhost/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle: "taken_handle" }),
      })
    );
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error).toMatch(/already taken/i);
  });

  it("rejects self-follow with 400 on POST /api/profile/[handle]/follow", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "u-1",
      username: "alice",
      displayName: "Alice",
    });
    mockFindProfileByHandle.mockResolvedValue({
      userId: "u-1",
      handle: "alice_dz",
      isPublic: true,
    });

    const res = await followProfile(
      new Request("http://localhost/api/profile/alice_dz/follow", { method: "POST" }),
      { params: Promise.resolve({ handle: "alice_dz" }) }
    );
    expect(res.status).toBe(400);
  });

  it("handles follow and unfollow idempotently with conflict-safe insert/delete", async () => {
    const onConflictDoNothing = vi.fn().mockResolvedValue(undefined);
    const deleteWhere = vi.fn().mockResolvedValue(undefined);

    mockGetSessionUser.mockResolvedValue({
      id: "u-1",
      username: "alice",
      displayName: "Alice",
    });
    mockFindProfileByHandle.mockResolvedValue({
      userId: "u-2",
      handle: "bob_shami",
      isPublic: true,
    });
    mockGetFollowCounts.mockResolvedValue({ followersCount: 1, followingCount: 0 });
    mockGetDb.mockReturnValue({
      insert: () => ({
        values: () => ({ onConflictDoNothing }),
      }),
      delete: () => ({
        where: deleteWhere,
      }),
    });

    const post1 = await followProfile(
      new Request("http://localhost/api/profile/bob_shami/follow", { method: "POST" }),
      { params: Promise.resolve({ handle: "bob_shami" }) }
    );
    const post2 = await followProfile(
      new Request("http://localhost/api/profile/bob_shami/follow", { method: "POST" }),
      { params: Promise.resolve({ handle: "bob_shami" }) }
    );
    expect(post1.status).toBe(200);
    expect(post2.status).toBe(200);
    expect(onConflictDoNothing).toHaveBeenCalledTimes(2);
    expect((await post1.json()).isFollowing).toBe(true);

    mockGetFollowCounts.mockResolvedValue({ followersCount: 0, followingCount: 0 });
    const del1 = await unfollowProfile(
      new Request("http://localhost/api/profile/bob_shami/follow", { method: "DELETE" }),
      { params: Promise.resolve({ handle: "bob_shami" }) }
    );
    const del2 = await unfollowProfile(
      new Request("http://localhost/api/profile/bob_shami/follow", { method: "DELETE" }),
      { params: Promise.resolve({ handle: "bob_shami" }) }
    );
    expect(del1.status).toBe(200);
    expect(del2.status).toBe(200);
    expect(deleteWhere).toHaveBeenCalledTimes(2);
    expect((await del1.json()).isFollowing).toBe(false);
  });

  it("DELETE /api/profile/[handle]/follow returns uniform response for private and missing profiles", async () => {
    const deleteWhere = vi.fn().mockResolvedValue(undefined);
    mockGetSessionUser.mockResolvedValue({
      id: "u-1",
      username: "alice",
      displayName: "Alice",
    });
    mockGetDb.mockReturnValue({
      delete: () => ({
        where: deleteWhere,
      }),
    });

    mockFindProfileByHandle.mockResolvedValueOnce(null);
    const missingRes = await unfollowProfile(
      new Request("http://localhost/api/profile/ghost_user/follow", { method: "DELETE" }),
      { params: Promise.resolve({ handle: "ghost_user" }) }
    );
    const missingBody = await missingRes.json();

    mockFindProfileByHandle.mockResolvedValueOnce({
      userId: "u-private",
      handle: "secret_dz",
      isPublic: false,
    });
    const privateRes = await unfollowProfile(
      new Request("http://localhost/api/profile/secret_dz/follow", { method: "DELETE" }),
      { params: Promise.resolve({ handle: "secret_dz" }) }
    );
    const privateBody = await privateRes.json();

    expect(missingRes.status).toBe(200);
    expect(privateRes.status).toBe(200);
    expect(missingBody).toEqual({ ok: true, isFollowing: false });
    expect(privateBody).toEqual({ ok: true, isFollowing: false });
    // Still cleans up any stale follow edge if the target later went private.
    expect(deleteWhere).toHaveBeenCalledTimes(1);
    expect(mockGetFollowCounts).not.toHaveBeenCalled();
  });
});

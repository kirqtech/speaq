import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitsForTest } from "../src/lib/rate-limit";

const { mockGetSessionUser, mockDestroySession, mockGetDb } = vi.hoisted(() => ({
  mockGetSessionUser: vi.fn(),
  mockDestroySession: vi.fn(),
  mockGetDb: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  getSessionUser: mockGetSessionUser,
  destroySession: mockDestroySession,
  SESSION_COOKIE_NAME: "speaq_session",
}));

vi.mock("@/db", async () => {
  const schema = await import("../src/db/schema");
  return {
    getDb: mockGetDb,
    schema,
  };
});

import * as schema from "../src/db/schema";
import { GET as exportAccountGet } from "../src/app/api/account/export/route";
import { DELETE as deleteAccount } from "../src/app/api/account/route";

describe("account export & delete routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTest();
  });

  it("GET /api/account/export returns 401 when unauthenticated", async () => {
    mockGetSessionUser.mockResolvedValue(null);

    const res = await exportAccountGet(new Request("http://localhost/api/account/export"));
    expect(res.status).toBe(401);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toBe("Unauthorized");
    expect(mockGetDb).not.toHaveBeenCalled();
  });

  it("GET /api/account/export downloads scoped non-secret JSON and excludes secrets", async () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    const today = new Date().toISOString().slice(0, 10);

    mockGetSessionUser.mockResolvedValue({
      id: userId,
      username: "nadia",
      displayName: "Nadia",
    });

    const queriedTables: unknown[] = [];
    const whereClauses: unknown[] = [];
    const selectedFieldsByTable = new Map<unknown, unknown>();

    const fixtureByTable = new Map<unknown, unknown[]>([
      [
        schema.users,
        [
          {
            id: userId,
            username: "nadia",
            displayName: "Nadia",
            createdAt: "2026-01-10T08:00:00.000Z",
            lastLoginAt: "2026-12-29T10:00:00.000Z",
            passwordHash: "secret-salt:secret-hash-should-never-appear",
          },
        ],
      ],
      [
        schema.userPreferences,
        [
          {
            userId,
            activeLanguage: "arabic",
            activeDialect: "algerian",
            soundEffects: true,
            dailyGoalCards: 40,
          },
        ],
      ],
      [
        schema.userFsrsCards,
        [
          {
            id: "card-1",
            userId,
            dialectId: "algerian",
            lexemeId: "dz_salam",
            cardKind: "lexeme",
            cardKey: "dz_salam",
            skill: "recognition",
            reps: 3,
          },
          {
            id: "card-2",
            userId,
            dialectId: "algerian",
            lexemeId: null,
            cardKind: "drill",
            cardKey: "drill:negation_wrap:d1",
            skill: "production",
            reps: 1,
          },
        ],
      ],
      [
        schema.reviewLogs,
        [
          {
            id: "log-1",
            userId,
            dialectId: "algerian",
            cardKind: "drill",
            cardKey: "drill:negation_wrap:d1",
            skill: "production",
            wasCorrect: true,
            rating: 3,
          },
        ],
      ],
      [schema.userSkillProgress, [{ userId, skillId: "dz_u1_s1", stageCompleted: 2 }]],
      [
        schema.learningSessions,
        [{ id: "sess-1", userId, dialectId: "algerian", mode: "review", cardsSeen: 10 }],
      ],
      [
        schema.dailyActivity,
        [{ userId, dialectId: "algerian", date: today, cardsReviewed: 12, lessonsCompleted: 1, aiTurns: 0 }],
      ],
      [schema.userErrorMastery, []],
      [schema.userPassageProgress, []],
      [schema.voiceSessions, []],
      [schema.aiChatSessions, [{ id: "chat-1", userId, dialectId: "algerian", title: "Coffee" }]],
      [schema.aiChatMessages, [{ id: "msg-1", sessionId: "chat-1", role: "user", english: "Salam" }]],
      [schema.userProfiles, [{ userId, handle: "nadia_dz", bio: "Learning Darja", isPublic: false }]],
      [schema.userFollows, [{ followerId: userId, followingId: "22222222-2222-4222-8222-222222222222" }]],
      [schema.userScriptTrainerProgress, [{ userId, scriptKey: "arabic", drillAttempts: 10, drillCorrect: 8 }]],
      [schema.errorEvents, [{ id: "err-1", userId, dialectId: "algerian", errorTag: "fusha_leak" }]],
      [schema.nateqSyncLog, [{ id: "sync-1", userId, direction: "import", entriesSeeded: 4 }]],
    ]);

    mockGetDb.mockReturnValue({
      select: (fields?: Record<string, unknown>) => ({
        from: (table: unknown) => {
          queriedTables.push(table);
          if (fields) selectedFieldsByTable.set(table, fields);

          const rawRows = fixtureByTable.get(table) ?? [];
          const projectRow = (row: unknown) => {
            if (!fields || !row || typeof row !== "object") return row;
            const out: Record<string, unknown> = {};
            for (const key of Object.keys(fields)) {
              out[key] = (row as Record<string, unknown>)[key];
            }
            return out;
          };
          const rows = rawRows.map(projectRow);

          return {
            where: (clause: unknown) => {
              whereClauses.push(clause);
              const result = Promise.resolve(rows);
              return Object.assign(result, {
                limit: async () => rows,
                orderBy: async () => rows,
              });
            },
          };
        },
      }),
    });

    const res = await exportAccountGet(
      new Request("http://localhost/api/account/export?tz=UTC")
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toBe(
      `attachment; filename="speaq-export-${today}.json"`
    );
    expect(res.headers.get("cache-control")).toBe("no-store");

    const rawText = await res.text();
    const data = JSON.parse(rawText) as Record<string, unknown>;

    // Explicit non-secret projection on users table
    const userFields = selectedFieldsByTable.get(schema.users) as Record<string, unknown>;
    expect(userFields).toBeDefined();
    expect(Object.keys(userFields)).not.toContain("passwordHash");

    // Sensitive tables must never be queried
    expect(queriedTables).not.toContain(schema.sessions);
    expect(queriedTables).not.toContain(schema.userAiKeys);

    // Payload never contains password hash / secret tokens / API keys
    expect(rawText).not.toContain("passwordHash");
    expect(rawText).not.toContain("secret-hash-should-never-appear");
    expect(rawText).not.toContain("encryptedKey");

    // Every queried table was scoped with a WHERE clause (userId)
    expect(whereClauses.length).toBe(queriedTables.length);

    expect(data.account).toMatchObject({
      id: userId,
      username: "nadia",
      displayName: "Nadia",
    });
    expect(data.preferences).toMatchObject({ activeDialect: "algerian" });
    expect((data.fsrsCards as unknown[]).length).toBe(2);
    expect((data.reviewLogs as unknown[]).length).toBe(1);
    expect((data.learningSessions as unknown[]).length).toBe(1);
    expect((data.aiChatSessions as unknown[]).length).toBe(1);
    expect((data.aiChatMessages as unknown[]).length).toBe(1);
    expect(data.profile).toMatchObject({ handle: "nadia_dz", isPublic: false });
    expect((data.userFollows as unknown[]).length).toBe(1);
    expect((data.scriptTrainerProgress as unknown[]).length).toBe(1);
    expect((data.errorEvents as unknown[]).length).toBe(1);
    expect((data.nateqSyncLog as unknown[]).length).toBe(1);
    expect(queriedTables).toContain(schema.userProfiles);
    expect(queriedTables).toContain(schema.userFollows);
    expect(queriedTables).toContain(schema.userScriptTrainerProgress);
    expect(queriedTables).toContain(schema.aiChatMessages);
    expect(queriedTables).toContain(schema.errorEvents);
    expect(queriedTables).toContain(schema.nateqSyncLog);
    expect(data.streak).toMatchObject({
      currentStreakDays: 1,
      activeDaysCount: 1,
      lastActiveDate: today,
    });
  });

  it("DELETE /api/account returns 401 when unauthenticated", async () => {
    mockGetSessionUser.mockResolvedValue(null);

    const res = await deleteAccount(
      new Request("http://localhost/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      })
    );
    expect(res.status).toBe(401);
    expect(mockGetDb).not.toHaveBeenCalled();
    expect(mockDestroySession).not.toHaveBeenCalled();
  });

  it("DELETE /api/account rejects missing or wrong confirm token with 400", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      username: "nadia",
      displayName: "Nadia",
    });

    for (const payload of [null, {}, { confirm: "" }, { confirm: "delete" }, { confirm: "YES" }]) {
      const res = await deleteAccount(
        new Request("http://localhost/api/account", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: payload === null ? "not-json" : JSON.stringify(payload),
        })
      );
      expect(res.status).toBe(400);
    }

    expect(mockGetDb).not.toHaveBeenCalled();
    expect(mockDestroySession).not.toHaveBeenCalled();
  });

  it("DELETE /api/account deletes user rows atomically via db.batch and clears the session cookie", async () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    mockGetSessionUser.mockResolvedValue({
      id: userId,
      username: "nadia",
      displayName: "Nadia",
    });

    const batchedTables: unknown[] = [];
    const mockBatch = vi.fn(async (queries: Array<{ table: unknown }>) => {
      for (const q of queries) {
        batchedTables.push(q.table);
      }
      return [];
    });
    mockGetDb.mockReturnValue({
      batch: mockBatch,
      delete: (table: unknown) => ({
        where: () => ({ table }),
      }),
    });
    mockDestroySession.mockResolvedValue(undefined);

    const res = await deleteAccount(
      new Request("http://localhost/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      })
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(mockBatch).toHaveBeenCalledTimes(1);
    expect(batchedTables).toEqual([schema.aiUsageLog, schema.users]);
    expect(mockDestroySession).toHaveBeenCalledTimes(1);
  });
});

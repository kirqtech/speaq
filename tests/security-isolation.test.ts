import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitsForTest } from "../src/lib/rate-limit";
import { escapeLikePattern } from "../src/lib/sql";

const { mockGetSessionUser, mockGetDb, mockVerifyPassword, mockEnsureUserPreferences } = vi.hoisted(
  () => ({
    mockGetSessionUser: vi.fn(),
    mockGetDb: vi.fn(),
    mockVerifyPassword: vi.fn(),
    mockEnsureUserPreferences: vi.fn(),
  })
);

vi.mock("@/lib/auth", () => ({
  getSessionUser: mockGetSessionUser,
  ensureUserPreferences: mockEnsureUserPreferences,
  normalizeUsername: (u: string) => u.trim().toLowerCase(),
  verifyPassword: mockVerifyPassword,
  createSession: vi.fn(),
}));

vi.mock("@/db", async () => {
  const schema = await import("../src/db/schema");
  return {
    getDb: mockGetDb,
    schema,
  };
});

import { POST as saveLexeme } from "../src/app/api/lexemes/save/route";
import { POST as loginPost } from "../src/app/api/auth/login/route";
import { POST as nateqSyncPost } from "../src/app/api/nateq/sync/route";
import { POST as passageProgressPost } from "../src/app/api/passages/progress/route";
import { POST as aiChatPost } from "../src/app/api/ai/chat/route";
import { POST as aiStoryPost } from "../src/app/api/ai/story/route";
import { POST as aiCoachPost } from "../src/app/api/ai/coach/route";
import { getLearnerStatsSummary, searchPublicProfiles } from "../src/lib/profile-server";
import { addIsoDays, localIsoDate } from "../src/lib/date";

describe("escapeLikePattern", () => {
  it("escapes backslash, percent, and underscore metacharacters", () => {
    expect(escapeLikePattern("amine_dz%100\\test")).toBe("amine\\_dz\\%100\\\\test");
    expect(escapeLikePattern("normal")).toBe("normal");
    expect(escapeLikePattern("%%%___\\\\\\")).toBe("\\%\\%\\%\\_\\_\\_\\\\\\\\\\\\");
  });
});

describe("lexemes/save tenant isolation & validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTest();
  });

  it("rejects malformed JSON and oversized plain field with 400", async () => {
    mockGetSessionUser.mockResolvedValue({
      id: "user-a",
      username: "alice",
      displayName: "Alice",
    });

    const badJson = await saveLexeme(
      new Request("http://localhost/api/lexemes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad-json",
      })
    );
    expect(badJson.status).toBe(400);

    const tooLongPlain = await saveLexeme(
      new Request("http://localhost/api/lexemes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectId: "algerian",
          arabic: "سلام",
          plain: "ا".repeat(161),
          translit: "salam",
          en: "hello",
        }),
      })
    );
    expect(tooLongPlain.status).toBe(400);
    expect(mockGetDb).not.toHaveBeenCalled();
  });

  it("uses per-user full SHA-256 hex digest IDs to prevent collisions and cross-tenant pollution", async () => {
    const insertedLexemes: Array<Record<string, unknown>> = [];
    mockGetDb.mockReturnValue({
      insert: () => ({
        values: (row: Record<string, unknown>) => {
          if (typeof row.id === "string" && row.id.startsWith("saved:")) {
            insertedLexemes.push(row);
          }
          return { onConflictDoNothing: async () => undefined };
        },
      }),
    });

    const payloadA = {
      dialectId: "algerian",
      arabic: "صباح الخير يا صاحبي",
      plain: "صباح الخير يا صاحبي",
      translit: "sbah lkhir ya sahbi",
      en: "good morning my friend",
    };
    const payloadSamePrefix = {
      dialectId: "algerian",
      arabic: "صباح الخير يا خويا",
      plain: "صباح الخير يا خويا",
      translit: "sbah lkhir ya khouya",
      en: "good morning my brother",
    };

    mockGetSessionUser.mockResolvedValue({ id: "user-a", username: "a", displayName: "A" });
    const resA1 = await saveLexeme(
      new Request("http://localhost/api/lexemes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadA),
      })
    );
    const resA2 = await saveLexeme(
      new Request("http://localhost/api/lexemes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadSamePrefix),
      })
    );

    mockGetSessionUser.mockResolvedValue({ id: "user-b", username: "b", displayName: "B" });
    const resB1 = await saveLexeme(
      new Request("http://localhost/api/lexemes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadA),
      })
    );

    const idA1 = ((await resA1.json()) as { lexemeId: string }).lexemeId;
    const idA2 = ((await resA2.json()) as { lexemeId: string }).lexemeId;
    const idB1 = ((await resB1.json()) as { lexemeId: string }).lexemeId;

    const expectedA1 = `saved:algerian:${crypto
      .createHash("sha256")
      .update(`user-a:algerian:${payloadA.plain}`)
      .digest("hex")}`;
    expect(idA1).toBe(expectedA1);
    expect(idA1).not.toBe(idA2);
    expect(idA1).not.toBe(idB1);
    expect(idA1.split(":")[2]).toMatch(/^[a-f0-9]{64}$/);
    expect(insertedLexemes).toHaveLength(3);
  });

  it("rate limits excessive save requests with 429", async () => {
    mockGetSessionUser.mockResolvedValue({ id: "user-rl", username: "rl", displayName: "RL" });
    mockGetDb.mockReturnValue({
      insert: () => ({
        values: () => ({ onConflictDoNothing: async () => undefined }),
      }),
    });

    let lastStatus = 200;
    for (let i = 0; i < 61; i += 1) {
      const res = await saveLexeme(
        new Request("http://localhost/api/lexemes/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dialectId: "algerian",
            arabic: "سلام",
            translit: "salam",
            en: "hello",
          }),
        })
      );
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});

describe("auth/login bounds & scrypt DoS protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTest();
  });

  it("rejects password > 128 chars and username > 64 chars with 400 before scrypt", async () => {
    const longPassword = await loginPost(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.1",
        },
        body: JSON.stringify({ username: "alice", password: "a".repeat(129) }),
      })
    );
    expect(longPassword.status).toBe(400);

    const longUsername = await loginPost(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.2",
        },
        body: JSON.stringify({ username: "u".repeat(65), password: "secret" }),
      })
    );
    expect(longUsername.status).toBe(400);
    expect(mockVerifyPassword).not.toHaveBeenCalled();
    expect(mockGetDb).not.toHaveBeenCalled();
  });
});

describe("safe JSON parsing on protected write & AI routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTest();
    mockGetSessionUser.mockResolvedValue({
      id: "user-json",
      username: "u",
      displayName: "U",
    });
    mockEnsureUserPreferences.mockResolvedValue({ activeDialect: "algerian" });
  });

  it("returns 400 instead of 500 on malformed JSON bodies", async () => {
    const makeBadReq = (path: string) =>
      new Request(`http://localhost${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{not-valid-json",
      });

    expect((await nateqSyncPost(makeBadReq("/api/nateq/sync"))).status).toBe(400);
    expect((await passageProgressPost(makeBadReq("/api/passages/progress"))).status).toBe(400);
    expect((await aiChatPost(makeBadReq("/api/ai/chat"))).status).toBe(400);
    expect((await aiStoryPost(makeBadReq("/api/ai/story"))).status).toBe(400);
    expect((await aiCoachPost(makeBadReq("/api/ai/coach"))).status).toBe(400);
  });
});

describe("profile-server SQL aggregation & search hardening", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTest();
  });

  it("searchPublicProfiles returns empty array for <2 char queries without querying DB", async () => {
    expect(await searchPublicProfiles("a", "viewer-1")).toEqual([]);
    expect(await searchPublicProfiles("@a", "viewer-1")).toEqual([]);
    expect(mockGetDb).not.toHaveBeenCalled();
  });

  it("getLearnerStatsSummary uses SQL groupBy and selectDistinct aggregation", async () => {
    const today = localIsoDate(new Date(), 0);
    const yesterday = addIsoDays(today, -1);

    const groupByMock = vi.fn();
    const selectDistinctMock = vi.fn();

    mockGetDb.mockReturnValue({
      select: (fields: Record<string, unknown>) => ({
        from: () => ({
          where: () => ({
            groupBy: (...cols: unknown[]) => {
              groupByMock(cols.length);
              if ("cardsCount" in fields) {
                return Promise.resolve([
                  { dialectId: "algerian", cardsCount: 25 },
                  { dialectId: "shami", cardsCount: 8 },
                ]);
              }
              return Promise.resolve([
                {
                  dialectId: "algerian",
                  cardsReviewed: 10,
                  lessonsCompleted: 2,
                  minutesStudied: 14.6,
                  aiTurns: 3,
                  lastActiveDate: today,
                },
                {
                  dialectId: "shami",
                  cardsReviewed: 5,
                  lessonsCompleted: 0,
                  minutesStudied: 4.1,
                  aiTurns: 1,
                  lastActiveDate: yesterday,
                },
              ]);
            },
          }),
        }),
      }),
      selectDistinct: () => {
        selectDistinctMock();
        return {
          from: () => ({
            where: () => ({
              orderBy: async () => [{ date: today }, { date: yesterday }],
            }),
          }),
        };
      },
    });

    const summary = await getLearnerStatsSummary("user-1", "UTC");
    expect(groupByMock).toHaveBeenCalledTimes(2);
    expect(selectDistinctMock).toHaveBeenCalledTimes(1);
    expect(summary).toEqual({
      streak: 2,
      activityXp: 15 * 2 + 2 * 20 + 4 * 3,
      cardsReviewed: 15,
      lessonsCompleted: 2,
      minutesStudied: 19,
      activeDialects: [
        { dialectId: "algerian", cardsCount: 25, cardsReviewed: 10, lastActiveDate: today },
        { dialectId: "shami", cardsCount: 8, cardsReviewed: 5, lastActiveDate: yesterday },
      ],
    });
  });
});

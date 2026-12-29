import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  FSRS_CARD_KINDS,
  FSRS_DRILL_SUBTYPES,
  MAX_CARD_KEY_LENGTH,
  assertValidCardKey,
  cardKeyFromRow,
  computeEffectiveFsrsRating,
  formatCardKey,
  formatDrillCardKey,
  formatLexemeCardKey,
  formatPatternCardKey,
  formatScenarioCardKey,
  fsrsCardKeySchema,
  inferNonLexemeDescriptor,
  isNonLexemeCardKey,
  isValidCardKey,
  parseCardKey,
  Rating,
  resolveCardRef,
  scheduleFsrsReview,
  toPolymorphicCardColumns,
} from "@/lib/fsrs/scheduler";

type MockFsrsRow = {
  id: string;
  userId: string;
  dialectId: string;
  lexemeId: string | null;
  cardKind: string;
  cardKey: string | null;
  skill: string;
  state: number;
  dueAt: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  lastReviewAt: Date | null;
  harakatStage: number;
  correctStreak: number;
  totalCorrect: number;
  totalWrong: number;
  rawCard: Record<string, unknown> | null;
};

type MockReviewLogRow = {
  userId: string;
  dialectId: string;
  cardId: string | null;
  lexemeId: string | null;
  cardKind: string;
  cardKey: string | null;
  skill: string;
  exerciseType: string;
  wasCorrect: boolean;
  fsrsLog: Record<string, unknown> | null;
  createdAt: Date;
};

type MockSessionRow = {
  id: string;
  userId: string;
  dialectId: string;
  startedAt: Date;
  completedAt: Date | null;
  accuracyPct: number;
  summary: Record<string, unknown> | null;
};

const dbState = vi.hoisted(() => ({
  lexemes: new Map<string, { id: string; grammarTag: string | null }>(),
  fsrsCards: [] as MockFsrsRow[],
  reviewLogs: [] as MockReviewLogRow[],
  sessions: new Map<string, MockSessionRow>(),
  nextCardNum: 1,
}));

function resetDbState() {
  dbState.lexemes.clear();
  dbState.fsrsCards = [];
  dbState.reviewLogs = [];
  dbState.sessions.clear();
  dbState.nextCardNum = 1;
}

vi.mock("drizzle-orm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("drizzle-orm")>();
  return {
    ...actual,
    eq: (col: unknown, value: unknown) => ({ __op: "eq", col, value }),
    and: (...conds: unknown[]) => ({ __op: "and", conds }),
  };
});

function collectEqConditions(
  node: unknown,
  out: Array<{ col: string; value: unknown }> = []
): Array<{ col: string; value: unknown }> {
  if (!node || typeof node !== "object") return out;
  const rec = node as { __op?: string; col?: { col?: string }; value?: unknown; conds?: unknown[] };
  if (rec.__op === "eq" && rec.col && typeof rec.col.col === "string") {
    out.push({ col: rec.col.col, value: rec.value });
  } else if (rec.__op === "and" && Array.isArray(rec.conds)) {
    for (const c of rec.conds) collectEqConditions(c, out);
  }
  return out;
}

function matchRow(
  row: Record<string, unknown>,
  conditions: Array<{ col: string; value: unknown }>
): boolean {
  for (const cond of conditions) {
    if (cond.col in row && row[cond.col] !== cond.value) {
      return false;
    }
  }
  return true;
}

function makeDb() {
  return {
    select: () => {
      let table = "";
      let whereNode: unknown = null;
      const chain: Record<string, unknown> = {
        from: (tbl: { __table?: string }) => {
          table = tbl?.__table ?? "";
          return chain;
        },
        where: (w: unknown) => {
          whereNode = w;
          return chain;
        },
        innerJoin: () => chain,
        orderBy: () => chain,
        limit: () => Promise.resolve(runSelect()),
        then: (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
          Promise.resolve(runSelect()).then(onFulfilled, onRejected),
      };
      function runSelect() {
        const conds = collectEqConditions(whereNode);
        if (table === "lexemes") {
          const idCond = conds.find((c) => c.col === "id");
          if (idCond && typeof idCond.value === "string") {
            const row = dbState.lexemes.get(idCond.value);
            return row ? [row] : [];
          }
          return Array.from(dbState.lexemes.values());
        }
        if (table === "userFsrsCards") {
          return dbState.fsrsCards.filter((r) => matchRow(r as unknown as Record<string, unknown>, conds));
        }
        if (table === "reviewLogs") {
          return dbState.reviewLogs.filter((r) => matchRow(r as unknown as Record<string, unknown>, conds));
        }
        if (table === "learningSessions") {
          return Array.from(dbState.sessions.values()).filter((r) =>
            matchRow(r as unknown as Record<string, unknown>, conds)
          );
        }
        return [];
      }
      return chain;
    },
    insert: (tbl: { __table?: string }) => {
      const table = tbl?.__table ?? "";
      let pending: Record<string, unknown> | Array<Record<string, unknown>> | null = null;
      let onConflictResult: unknown[] = [];

      const applyInsert = (mode: "plain" | "ignore" | "update") => {
        const rows = Array.isArray(pending) ? pending : pending ? [pending] : [];
        const returned: Array<Record<string, unknown>> = [];
        for (const r of rows) {
          if (table === "userFsrsCards") {
            const isLex = r.lexemeId != null;
            const existingIdx = dbState.fsrsCards.findIndex((c) =>
              isLex
                ? c.userId === r.userId && c.lexemeId === r.lexemeId && c.skill === r.skill
                : c.userId === r.userId &&
                  c.dialectId === r.dialectId &&
                  c.cardKey === r.cardKey &&
                  c.skill === r.skill
            );
            if (existingIdx >= 0) {
              if (mode === "ignore") continue;
              if (mode === "update") {
                const prev = dbState.fsrsCards[existingIdx]!;
                const next: MockFsrsRow = {
                  ...prev,
                  ...(r as Partial<MockFsrsRow>),
                  id: prev.id,
                  totalCorrect: prev.totalCorrect + ((r.totalCorrect as number) > prev.totalCorrect ? 1 : 0),
                  totalWrong: prev.totalWrong + ((r.totalWrong as number) > prev.totalWrong ? 1 : 0),
                };
                dbState.fsrsCards[existingIdx] = next;
                returned.push(next as unknown as Record<string, unknown>);
                continue;
              }
            }
            const inserted: MockFsrsRow = {
              id: `card-${dbState.nextCardNum++}`,
              userId: String(r.userId),
              dialectId: String(r.dialectId),
              lexemeId: (r.lexemeId as string | null) ?? null,
              cardKind: String(r.cardKind ?? "lexeme"),
              cardKey: (r.cardKey as string | null) ?? null,
              skill: String(r.skill),
              state: Number(r.state ?? 0),
              dueAt: (r.dueAt as Date) ?? new Date(),
              stability: Number(r.stability ?? 0),
              difficulty: Number(r.difficulty ?? 0),
              elapsedDays: Number(r.elapsedDays ?? 0),
              scheduledDays: Number(r.scheduledDays ?? 0),
              learningSteps: Number(r.learningSteps ?? 0),
              reps: Number(r.reps ?? 0),
              lapses: Number(r.lapses ?? 0),
              lastReviewAt: (r.lastReviewAt as Date | null) ?? null,
              harakatStage: Number(r.harakatStage ?? 0),
              correctStreak: Number(r.correctStreak ?? 0),
              totalCorrect: Number(r.totalCorrect ?? 0),
              totalWrong: Number(r.totalWrong ?? 0),
              rawCard: (r.rawCard as Record<string, unknown> | null) ?? null,
            };
            dbState.fsrsCards.push(inserted);
            returned.push(inserted as unknown as Record<string, unknown>);
          } else if (table === "reviewLogs") {
            const log: MockReviewLogRow = {
              userId: String(r.userId),
              dialectId: String(r.dialectId),
              cardId: (r.cardId as string | null) ?? null,
              lexemeId: (r.lexemeId as string | null) ?? null,
              cardKind: String(r.cardKind ?? "lexeme"),
              cardKey: (r.cardKey as string | null) ?? null,
              skill: String(r.skill),
              exerciseType: String(r.exerciseType),
              wasCorrect: Boolean(r.wasCorrect),
              fsrsLog: (r.fsrsLog as Record<string, unknown> | null) ?? null,
              createdAt: new Date(),
            };
            dbState.reviewLogs.push(log);
            returned.push(log as unknown as Record<string, unknown>);
          }
        }
        onConflictResult = returned;
        return returned;
      };

      const chain: Record<string, unknown> = {
        values: (v: Record<string, unknown> | Array<Record<string, unknown>>) => {
          pending = v;
          return chain;
        },
        onConflictDoNothing: () => {
          applyInsert("ignore");
          return chain;
        },
        onConflictDoUpdate: () => {
          applyInsert("update");
          return chain;
        },
        returning: () => Promise.resolve(onConflictResult.length ? onConflictResult : [{ id: "mock-id" }]),
        then: (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) => {
          const res = onConflictResult.length ? onConflictResult : applyInsert("plain");
          return Promise.resolve(res).then(onFulfilled, onRejected);
        },
      };
      return chain;
    },
    update: (tbl: { __table?: string }) => {
      const table = tbl?.__table ?? "";
      let patch: Record<string, unknown> = {};
      let whereNode: unknown = null;
      const runUpdate = () => {
        if (table === "learningSessions") {
          const conds = collectEqConditions(whereNode);
          const idCond = conds.find((c) => c.col === "id");
          if (idCond && typeof idCond.value === "string") {
            const existing = dbState.sessions.get(idCond.value);
            if (!existing || existing.completedAt) return [];
            const updated: MockSessionRow = {
              ...existing,
              completedAt: (patch.completedAt as Date) ?? new Date(),
              accuracyPct: Number(patch.accuracyPct ?? existing.accuracyPct),
            };
            dbState.sessions.set(existing.id, updated);
            return [{ id: updated.id }];
          }
          // Fallback if Drizzle's and() wraps eq() without flattening
          const all = Array.from(dbState.sessions.values()).filter((s) => !s.completedAt);
          if (all.length === 1) {
            const existing = all[0]!;
            const updated: MockSessionRow = {
              ...existing,
              completedAt: (patch.completedAt as Date) ?? new Date(),
              accuracyPct: Number(patch.accuracyPct ?? existing.accuracyPct),
            };
            dbState.sessions.set(existing.id, updated);
            return [{ id: updated.id }];
          }
        }
        return [];
      };
      const chain: Record<string, unknown> = {
        set: (v: Record<string, unknown>) => {
          patch = v;
          return chain;
        },
        where: (w: unknown) => {
          whereNode = w;
          return chain;
        },
        returning: () => Promise.resolve(runUpdate()),
        then: (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
          Promise.resolve(runUpdate()).then(onFulfilled, onRejected),
      };
      return chain;
    },
  };
}

vi.mock("@/lib/auth", () => ({
  getSessionUser: vi.fn(async () => ({
    id: "user-1",
    username: "poly",
    displayName: "Poly",
  })),
  ensureUserPreferences: vi.fn(async () => ({
    activeDialect: "algerian",
    harakatMode: "adaptive",
    arabiziSettings: { gh: "gh", kh: "kh", qaf: "q", haa: "7" },
  })),
}));

vi.mock("@/db", () => ({
  getDb: () => makeDb(),
  schema: new Proxy(
    {},
    {
      get: (_t, tableName) =>
        new Proxy(
          { __table: String(tableName) },
          {
            get: (target, colName) =>
              colName === "__table"
                ? target.__table
                : { table: String(tableName), col: String(colName) },
          }
        ),
    }
  ),
}));

vi.mock("@/lib/ai/byok", () => ({
  resolveGeminiKey: vi.fn(async () => ({
    apiKey: null,
    source: "none",
    origin: "none",
    keyLast4: null,
  })),
}));

import { POST as submitSessionAnswer } from "../src/app/api/session/answer/route";
import { POST as completeSession } from "../src/app/api/session/complete/route";

describe("1. Card-key formatting, parsing & strict validation", () => {
  it("exposes expected card kinds and built-in drill subtypes", () => {
    expect(FSRS_CARD_KINDS).toEqual(["lexeme", "drill", "pattern", "scenario"]);
    for (const subtype of [
      "morphology_snap",
      "clitic_surgery",
      "minimal_pair_snipe",
      "contrast_pick",
      "register_swap",
      "verb_drill",
    ]) {
      expect(FSRS_DRILL_SUBTYPES).toContain(subtype);
    }
  });

  it("formats canonical keys for lexemes, drills, patterns, and scenarios", () => {
    expect(formatLexemeCardKey("alg-hi-01")).toBe("alg-hi-01");
    expect(formatDrillCardKey("morphology_snap", "alg-morph-01")).toBe(
      "drill:morphology_snap:alg-morph-01"
    );
    expect(formatDrillCardKey("CLITIC_SURGERY", "sh-neg-02")).toBe(
      "drill:clitic_surgery:sh-neg-02"
    );
    expect(formatPatternCardKey("negation", "alg-ma-sh")).toBe("pattern:negation:alg-ma-sh");
    expect(formatScenarioCardKey("dialogue_sprint", "alg-cafe-01")).toBe(
      "scenario:dialogue_sprint:alg-cafe-01"
    );
    expect(
      formatCardKey({ cardKind: "drill", subtype: "case_declension", refId: "bg-def-01" })
    ).toBe("drill:case_declension:bg-def-01");
  });

  it("parses legacy bare lexeme IDs and explicit lexeme: keys identically", () => {
    expect(parseCardKey("alg-hi-01")).toEqual({
      cardKind: "lexeme",
      subtype: null,
      refId: "alg-hi-01",
      cardKey: "alg-hi-01",
      isLegacyLexeme: true,
    });
    expect(parseCardKey("lexeme:alg-hi-01")).toEqual({
      cardKind: "lexeme",
      subtype: null,
      refId: "alg-hi-01",
      cardKey: "alg-hi-01",
      isLegacyLexeme: false,
    });
    expect(isNonLexemeCardKey("alg-hi-01")).toBe(false);
    expect(isNonLexemeCardKey("lexeme:alg-hi-01")).toBe(false);
    expect(isNonLexemeCardKey("drill:morphology_snap:alg-m1")).toBe(true);
    expect(isNonLexemeCardKey("scenario:dialogue_sprint:alg-sc1")).toBe(true);
  });

  it("rejects malformed, empty, path-traversal, and oversized keys", () => {
    const badKeys = [
      "",
      "   ",
      null,
      undefined,
      "unknown:foo:bar",
      "lexeme:",
      "lexeme:a:b",
      "drill:morphology_snap",
      "drill:morphology_snap:a:b",
      "drill:BAD-CASE:id",
      "drill:morph:../secret",
      "pattern:neg:has spaces",
      "scenario:dialogue:a/b",
      "a".repeat(MAX_CARD_KEY_LENGTH + 1),
    ];
    for (const key of badKeys) {
      expect(parseCardKey(key as string | null | undefined), `should reject ${String(key)}`).toBeNull();
      expect(isValidCardKey(key as string | null | undefined)).toBe(false);
    }
    expect(() => assertValidCardKey("drill:only_two")).toThrow(/Invalid FSRS card key/);
    expect(fsrsCardKeySchema.safeParse("drill:morphology_snap:alg-m1").success).toBe(true);
    expect(fsrsCardKeySchema.safeParse("drill:invalid/sub:alg-m1").success).toBe(false);
  });

  it("falls back safely via cardKeyFromRow for legacy DB rows", () => {
    expect(cardKeyFromRow({ cardKey: null, lexemeId: "alg-hi-01" })).toBe("alg-hi-01");
    expect(cardKeyFromRow({ cardKey: "drill:clitic_surgery:c1", lexemeId: null })).toBe(
      "drill:clitic_surgery:c1"
    );
    expect(cardKeyFromRow({ cardKey: null, lexemeId: null })).toBeNull();
  });

  it("infers non-lexeme descriptors for built-in drill and scenario exercises", () => {
    expect(inferNonLexemeDescriptor("morphology_snap")).toEqual({
      cardKind: "drill",
      subtype: "morphology_snap",
    });
    expect(inferNonLexemeDescriptor("clitic_surgery")).toEqual({
      cardKind: "drill",
      subtype: "clitic_surgery",
    });
    expect(inferNonLexemeDescriptor("minimal_pair_snipe")).toEqual({
      cardKind: "drill",
      subtype: "minimal_pair_snipe",
    });
    expect(inferNonLexemeDescriptor("contrast_pick")).toEqual({
      cardKind: "drill",
      subtype: "contrast_pick",
    });
    expect(inferNonLexemeDescriptor("register_swap")).toEqual({
      cardKind: "drill",
      subtype: "register_swap",
    });
    expect(inferNonLexemeDescriptor("verb_drill")).toEqual({
      cardKind: "drill",
      subtype: "verb_drill",
    });
    expect(inferNonLexemeDescriptor("dialogue_sprint")).toEqual({
      cardKind: "scenario",
      subtype: "dialogue_sprint",
    });
    expect(inferNonLexemeDescriptor("meaning_choice")).toBeNull();
  });
});

describe("2. resolveCardRef & toPolymorphicCardColumns", () => {
  it("resolves existing lexeme rows as lexeme cards with lexemeId preserved", () => {
    const res = resolveCardRef({
      exerciseKind: "meaning_choice",
      lexemeId: "sh-hi-01",
      hasLexemeRow: true,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(toPolymorphicCardColumns(res.cardRef)).toEqual({
      cardKind: "lexeme",
      cardKey: "sh-hi-01",
      lexemeId: "sh-hi-01",
    });
  });

  it("resolves non-lexeme drills cleanly with lexemeId = null", () => {
    const res = resolveCardRef({
      exerciseKind: "morphology_snap",
      lexemeId: "alg-morph-01",
      hasLexemeRow: false,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(toPolymorphicCardColumns(res.cardRef)).toEqual({
      cardKind: "drill",
      cardKey: "drill:morphology_snap:alg-morph-01",
      lexemeId: null,
    });
  });

  it("rejects kind_mismatch and unbacked lexeme IDs", () => {
    const mismatch = resolveCardRef({
      cardKind: "lexeme",
      cardKey: "drill:morphology_snap:alg-morph-01",
      hasLexemeRow: true,
    });
    expect(mismatch.ok).toBe(false);
    if (!mismatch.ok) expect(mismatch.reason).toBe("kind_mismatch");

    const missingLex = resolveCardRef({
      exerciseKind: "meaning_choice",
      lexemeId: "nonexistent-lex",
      hasLexemeRow: false,
    });
    expect(missingLex.ok).toBe(false);
    if (!missingLex.ok) expect(missingLex.reason).toBe("not_schedulable");
  });

  it("supports custom future-course pattern cards without changing core", () => {
    const res = resolveCardRef({
      lexemeId: "bg-definite-article-m",
      cardKind: "pattern",
      cardSubtype: "definite_suffix",
      hasLexemeRow: false,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.cardRef.cardKey).toBe("pattern:definite_suffix:bg-definite-article-m");
    expect(res.cardRef.lexemeId).toBeNull();
  });
});

describe("3. FSRS scheduling for non-lexeme drills", () => {
  it("schedules progressing intervals and respects hint capping on drill cards", async () => {
    const t0 = new Date("2026-12-01T09:00:00Z");
    const grade1 = computeEffectiveFsrsRating({
      wasCorrect: true,
      hintLevel: 0,
      responseMs: 2500,
      reps: 0,
      distinctDays: 0,
    });
    expect(grade1).toBe(Rating.Good);

    const r1 = await scheduleFsrsReview({ grade: grade1, now: t0 });
    expect(r1.reps).toBe(1);
    expect(r1.stability).toBeGreaterThan(0);

    const hintedGrade = computeEffectiveFsrsRating({
      wasCorrect: true,
      hintLevel: 2,
      responseMs: 1200,
      reps: r1.reps,
      distinctDays: 2,
    });
    expect(hintedGrade).toBe(Rating.Hard);

    const r2 = await scheduleFsrsReview({
      existingRawCard: r1.rawCard,
      grade: Rating.Good,
      now: new Date(r1.dueAt.getTime() + 86_400_000),
    });
    expect(r2.reps).toBe(2);
    expect(r2.stability).toBeGreaterThanOrEqual(r1.stability);
  });
});

describe("4. /api/session/answer & /api/session/complete polymorphic + multi-track isolation", () => {
  beforeEach(() => {
    resetDbState();
    dbState.lexemes.set("alg-hi-01", { id: "alg-hi-01", grammarTag: null });
  });

  it("schedules non-lexeme morphology_snap, clitic_surgery, and dialogue_sprint without lexemeId FK", async () => {
    const cases = [
      {
        exerciseKind: "morphology_snap",
        lexemeId: "alg-morph-01",
        skill: "production",
        expectedKey: "drill:morphology_snap:alg-morph-01",
        expectedKind: "drill",
        extra: { userInput: "ما|عندي|ش", expectedArabic: "ما عندي ش", expectedTileOrder: ["ما", "عندي", "ش"] },
      },
      {
        exerciseKind: "clitic_surgery",
        lexemeId: "alg-clitic-01",
        skill: "production",
        expectedKey: "drill:clitic_surgery:alg-clitic-01",
        expectedKind: "drill",
        extra: { userInput: "عطا|هو|لي", expectedArabic: "عطا هو لي", expectedTileOrder: ["عطا", "هو", "لي"] },
      },
      {
        exerciseKind: "dialogue_sprint",
        lexemeId: "alg-sc-cafe",
        skill: "listening",
        expectedKey: "scenario:dialogue_sprint:alg-sc-cafe",
        expectedKind: "scenario",
        extra: { userInput: "wa7ed qahwa", expectedArabic: "واحد قهوة", selectedOptionCorrect: true },
      },
    ];

    for (const c of cases) {
      const res = await submitSessionAnswer(
        new Request("http://localhost/api/session/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dialectId: "algerian",
            lexemeId: c.lexemeId,
            exerciseKind: c.exerciseKind,
            skill: c.skill,
            expectedPlain: c.extra.expectedArabic,
            expectedTranslit: ["test"],
            expectedEn: "test",
            ...c.extra,
          }),
        })
      );
      expect(res.status).toBe(200);
      const data = (await res.json()) as { cardKind: string; cardKey: string; wasCorrect: boolean };
      expect(data.wasCorrect).toBe(true);
      expect(data.cardKind).toBe(c.expectedKind);
      expect(data.cardKey).toBe(c.expectedKey);
    }

    expect(dbState.fsrsCards).toHaveLength(3);
    for (const row of dbState.fsrsCards) {
      expect(row.lexemeId).toBeNull();
      expect(row.reps).toBe(1);
    }
    expect(dbState.reviewLogs).toHaveLength(3);
    for (const log of dbState.reviewLogs) {
      expect(log.lexemeId).toBeNull();
      expect(log.cardKey).toBeTruthy();
    }
  });

  it("isolates identical drill cardKeys across tracks (algerian vs shami vs bulgarian)", async () => {
    for (const dialectId of ["algerian", "shami", "bulgarian"] as const) {
      const res = await submitSessionAnswer(
        new Request("http://localhost/api/session/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dialectId,
            lexemeId: "shared-mp-01",
            exerciseKind: "minimal_pair_snipe",
            skill: "listening",
            userInput: "opt-a",
            selectedOptionCorrect: true,
            expectedArabic: "test",
            expectedPlain: "test",
            expectedTranslit: ["test"],
            expectedEn: "test",
          }),
        })
      );
      expect(res.status).toBe(200);
    }

    expect(dbState.fsrsCards).toHaveLength(3);
    expect(dbState.fsrsCards.map((c) => c.dialectId).sort()).toEqual([
      "algerian",
      "bulgarian",
      "shami",
    ]);
    expect(dbState.fsrsCards.every((c) => c.cardKey === "drill:minimal_pair_snipe:shared-mp-01")).toBe(
      true
    );
  });

  it("preserves legacy lexeme card persistence and rejects mismatched cardKind/cardKey", async () => {
    const okRes = await submitSessionAnswer(
      new Request("http://localhost/api/session/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectId: "algerian",
          lexemeId: "alg-hi-01",
          exerciseKind: "meaning_choice",
          skill: "recognition",
          userInput: "hello",
          selectedOptionCorrect: true,
          expectedArabic: "سلام",
          expectedPlain: "سلام",
          expectedTranslit: ["salam"],
          expectedEn: "hello",
        }),
      })
    );
    expect(okRes.status).toBe(200);
    const okData = (await okRes.json()) as { cardKind: string; cardKey: string };
    expect(okData.cardKind).toBe("lexeme");
    expect(okData.cardKey).toBe("alg-hi-01");
    expect(dbState.fsrsCards[0]?.lexemeId).toBe("alg-hi-01");

    const badRes = await submitSessionAnswer(
      new Request("http://localhost/api/session/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectId: "algerian",
          lexemeId: "alg-hi-01",
          cardKind: "lexeme",
          cardKey: "drill:morphology_snap:alg-m1",
          exerciseKind: "meaning_choice",
          skill: "recognition",
          userInput: "hello",
          selectedOptionCorrect: true,
          expectedArabic: "سلام",
          expectedPlain: "سلام",
          expectedTranslit: ["salam"],
          expectedEn: "hello",
        }),
      })
    );
    expect(badRes.status).toBe(400);
  });

  it("/api/session/complete schedules drillResults idempotently and rejects lexeme entries in drillResults", async () => {
    const sessionId = "11111111-1111-4111-8111-111111111111";
    dbState.sessions.set(sessionId, {
      id: sessionId,
      userId: "user-1",
      dialectId: "algerian",
      startedAt: new Date("2026-12-01T09:00:00Z"),
      completedAt: null,
      accuracyPct: 0,
      summary: null,
    });

    const badRes = await completeSession(
      new Request("http://localhost/api/session/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          dialectId: "algerian",
          mode: "morphology",
          cardsSeen: 1,
          cardsCorrect: 1,
          drillResults: [{ cardKey: "alg-hi-01", wasCorrect: true }],
        }),
      })
    );
    expect(badRes.status).toBe(400);

    const payload = {
      sessionId,
      dialectId: "algerian",
      mode: "morphology",
      cardsSeen: 2,
      cardsCorrect: 2,
      drillResults: [
        {
          cardKind: "drill",
          cardSubtype: "register_swap",
          refId: "reg-01",
          fsrsSkill: "production",
          wasCorrect: true,
        },
        {
          cardKey: "scenario:dialogue_sprint:alg-sc-taxi",
          fsrsSkill: "listening",
          wasCorrect: false,
        },
      ],
    };

    const res1 = await completeSession(
      new Request("http://localhost/api/session/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );
    expect(res1.status).toBe(200);
    const d1 = (await res1.json()) as { drillsScheduled: number; passed: boolean };
    expect(d1.passed).toBe(true);
    expect(d1.drillsScheduled).toBe(2);
    expect(dbState.fsrsCards).toHaveLength(2);
    expect(dbState.fsrsCards.map((c) => c.cardKey).sort()).toEqual([
      "drill:register_swap:reg-01",
      "scenario:dialogue_sprint:alg-sc-taxi",
    ]);

    // Duplicate completion must NOT double-schedule
    const res2 = await completeSession(
      new Request("http://localhost/api/session/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );
    expect(res2.status).toBe(200);
    const d2 = (await res2.json()) as { alreadyCompleted: boolean };
    expect(d2.alreadyCompleted).toBe(true);
    expect(dbState.fsrsCards.every((c) => c.reps === 1)).toBe(true);
  });
});

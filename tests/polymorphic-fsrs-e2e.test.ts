import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildDrillResultPayload, parseCardKey } from "@/lib/fsrs/card-key";

type MockFsrsCard = {
  id: string;
  userId: string;
  dialectId: string;
  lexemeId: string | null;
  cardKind: string;
  cardKey: string;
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

type MockQueryWhere = {
  userId?: string;
  dialectId?: string;
  cardKindNe?: string;
  dueAtLte?: Date;
};

const state = vi.hoisted(() => ({
  userId: "user-1",
  fsrsCards: [] as MockFsrsCard[],
  nextId: 1,
}));

function matchesCondition(row: MockFsrsCard, cond: unknown): boolean {
  if (!cond || typeof cond !== "object") return true;
  const c = cond as {
    kind?: string;
    col?: string;
    val?: unknown;
    items?: unknown[];
  };
  if (c.kind === "and" && Array.isArray(c.items)) {
    return c.items.every((item) => matchesCondition(row, item));
  }
  if (c.kind === "eq" && c.col) {
    return (row as unknown as Record<string, unknown>)[c.col] === c.val;
  }
  if (c.kind === "ne" && c.col) {
    return (row as unknown as Record<string, unknown>)[c.col] !== c.val;
  }
  if (c.kind === "lte" && c.col && c.val instanceof Date) {
    const rowVal = (row as unknown as Record<string, unknown>)[c.col];
    return rowVal instanceof Date && rowVal.getTime() <= c.val.getTime();
  }
  if (c.kind === "inArray" && c.col && Array.isArray(c.val)) {
    return c.val.includes((row as unknown as Record<string, unknown>)[c.col]);
  }
  return true;
}

vi.mock("drizzle-orm", async () => {
  const actual = await vi.importActual<typeof import("drizzle-orm")>("drizzle-orm");
  return {
    ...actual,
    and: (...items: unknown[]) => ({ kind: "and", items }),
    eq: (col: { name?: string }, val: unknown) => ({ kind: "eq", col: col?.name ?? String(col), val }),
    ne: (col: { name?: string }, val: unknown) => ({ kind: "ne", col: col?.name ?? String(col), val }),
    lte: (col: { name?: string }, val: unknown) => ({ kind: "lte", col: col?.name ?? String(col), val }),
    inArray: (col: { name?: string }, val: unknown[]) => ({
      kind: "inArray",
      col: col?.name ?? String(col),
      val,
    }),
    asc: (col: unknown) => ({ kind: "asc", col }),
    desc: (col: unknown) => ({ kind: "desc", col }),
  };
});

vi.mock("@/lib/auth", () => ({
  getSessionUser: vi.fn(async () => ({ id: state.userId, username: "tester" })),
  ensureUserPreferences: vi.fn(async () => ({
    userId: state.userId,
    activeDialect: "algerian",
    harakatMode: "adaptive",
    dailyGoalCards: 20,
    arabiziSettings: {},
  })),
}));

vi.mock("@/db", () => {
  const makeCol = (name: string) => ({ name });
  const schema = {
    userFsrsCards: {
      __table: "userFsrsCards",
      id: makeCol("id"),
      userId: makeCol("userId"),
      dialectId: makeCol("dialectId"),
      lexemeId: makeCol("lexemeId"),
      cardKind: makeCol("cardKind"),
      cardKey: makeCol("cardKey"),
      skill: makeCol("skill"),
      dueAt: makeCol("dueAt"),
      stability: makeCol("stability"),
      lapses: makeCol("lapses"),
      reps: makeCol("reps"),
      lastReviewAt: makeCol("lastReviewAt"),
      harakatStage: makeCol("harakatStage"),
      totalCorrect: makeCol("totalCorrect"),
      totalWrong: makeCol("totalWrong"),
      rawCard: makeCol("rawCard"),
      correctStreak: makeCol("correctStreak"),
      state: makeCol("state"),
      difficulty: makeCol("difficulty"),
      elapsedDays: makeCol("elapsedDays"),
      scheduledDays: makeCol("scheduledDays"),
      learningSteps: makeCol("learningSteps"),
    },
    userErrorMastery: {
      __table: "userErrorMastery",
      userId: makeCol("userId"),
      dialectId: makeCol("dialectId"),
      errorTag: makeCol("errorTag"),
      cured: makeCol("cured"),
    },
    units: {
      __table: "units",
      id: makeCol("id"),
      dialectId: makeCol("dialectId"),
      unitNumber: makeCol("unitNumber"),
    },
    reviewLogs: {
      __table: "reviewLogs",
      userId: makeCol("userId"),
      dialectId: makeCol("dialectId"),
      lexemeId: makeCol("lexemeId"),
      wasCorrect: makeCol("wasCorrect"),
      responseMs: makeCol("responseMs"),
      fsrsLog: makeCol("fsrsLog"),
      createdAt: makeCol("createdAt"),
    },
    lexemes: {
      __table: "lexemes",
      id: makeCol("id"),
      dialectId: makeCol("dialectId"),
      a1Tier: makeCol("a1Tier"),
      frequencyRank: makeCol("frequencyRank"),
    },
    dailyActivity: {
      __table: "dailyActivity",
      userId: makeCol("userId"),
      dialectId: makeCol("dialectId"),
      date: makeCol("date"),
      lessonsCompleted: makeCol("lessonsCompleted"),
    },
    learningSessions: {
      __table: "learningSessions",
      id: makeCol("id"),
      userId: makeCol("userId"),
      dialectId: makeCol("dialectId"),
      mode: makeCol("mode"),
      skillId: makeCol("skillId"),
      stageNumber: makeCol("stageNumber"),
      summary: makeCol("summary"),
      completedAt: makeCol("completedAt"),
      startedAt: makeCol("startedAt"),
      accuracyPct: makeCol("accuracyPct"),
    },
    morphologyDrills: {
      __table: "morphologyDrills",
      id: makeCol("id"),
      dialectId: makeCol("dialectId"),
    },
    scenarios: {
      __table: "scenarios",
      id: makeCol("id"),
      dialectId: makeCol("dialectId"),
    },
    skills: {
      __table: "skills",
      id: makeCol("id"),
      unitId: makeCol("unitId"),
    },
  };

  function resolveRows(table: { __table?: string }, whereCond: unknown): unknown[] {
    if (table.__table === "userFsrsCards") {
      return state.fsrsCards.filter((row) => matchesCondition(row, whereCond));
    }
    if (table.__table === "lexemes") {
      return [
        {
          id: "alg-hi-01",
          dialectId: "algerian",
          unitId: "u1",
          skillId: "s1",
          kind: "word",
          arabicVoweled: "سَلَام",
          arabicPlain: "سلام",
          translit: ["salam"],
          translationEn: "hello",
          translationDe: "hallo",
          pos: "interjection",
          root: null,
          gender: null,
          register: "spoken",
          regionNote: null,
          grammarTag: null,
          exampleAr: null,
          examplePlain: null,
          exampleTr: null,
          exampleEn: null,
          literalGloss: null,
          notes: null,
          frequencyRank: 1,
          a1Tier: 1,
          source: "speaq",
          nateqKey: null,
        },
        {
          id: "alg-hi-02",
          dialectId: "algerian",
          unitId: "u1",
          skillId: "s1",
          kind: "word",
          arabicVoweled: "بْصَاحّ",
          arabicPlain: "بصاح",
          translit: ["bsah"],
          translationEn: "really",
          translationDe: "wirklich",
          pos: "interjection",
          root: null,
          gender: null,
          register: "spoken",
          regionNote: null,
          grammarTag: null,
          exampleAr: null,
          examplePlain: null,
          exampleTr: null,
          exampleEn: null,
          literalGloss: null,
          notes: null,
          frequencyRank: 2,
          a1Tier: 1,
          source: "speaq",
          nateqKey: null,
        },
      ];
    }
    if (table.__table === "units") {
      return [{ id: "u1", unitNumber: 1, dialectId: "algerian" }];
    }
    return [];
  }

  function makeSelectBuilder() {
    let table: { __table?: string } = {};
    let whereCond: unknown = null;
    let limitCount: number | null = null;
    const builder = {
      from(t: { __table?: string }) {
        table = t;
        return builder;
      },
      innerJoin() {
        return builder;
      },
      where(c: unknown) {
        whereCond = c;
        return builder;
      },
      orderBy() {
        return builder;
      },
      limit(n: number) {
        limitCount = n;
        return builder;
      },
      then<TResult1 = unknown[], TResult2 = never>(
        onfulfilled?: ((value: unknown[]) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
      ) {
        let rows = resolveRows(table, whereCond);
        if (limitCount !== null) rows = rows.slice(0, limitCount);
        return Promise.resolve(rows).then(onfulfilled, onrejected);
      },
    };
    return builder;
  }

  const db = {
    select: () => makeSelectBuilder(),
    insert(table: { __table?: string }) {
      return {
        values(input: Record<string, unknown> | Array<Record<string, unknown>>) {
          const rowsInput = Array.isArray(input) ? input : [input];
          if (table.__table === "userFsrsCards") {
            const records: MockFsrsCard[] = rowsInput.map((vals) => {
              const existing = state.fsrsCards.find(
                (r) =>
                  r.userId === vals.userId &&
                  r.dialectId === vals.dialectId &&
                  r.cardKey === vals.cardKey &&
                  r.skill === vals.skill
              );
              return {
                id: existing?.id ?? `card-${state.nextId++}`,
                userId: String(vals.userId),
                dialectId: String(vals.dialectId),
                lexemeId: (vals.lexemeId as string | null) ?? null,
                cardKind: String(vals.cardKind),
                cardKey: String(vals.cardKey),
                skill: String(vals.skill),
                state: Number(vals.state ?? 0),
                dueAt: (vals.dueAt as Date) ?? new Date(),
                stability: Number(vals.stability ?? 0),
                difficulty: Number(vals.difficulty ?? 0),
                elapsedDays: Number(vals.elapsedDays ?? 0),
                scheduledDays: Number(vals.scheduledDays ?? 0),
                learningSteps: Number(vals.learningSteps ?? 0),
                reps: Number(vals.reps ?? 0),
                lapses: Number(vals.lapses ?? 0),
                lastReviewAt: (vals.lastReviewAt as Date | null) ?? null,
                harakatStage: Number(vals.harakatStage ?? 0),
                correctStreak: Number(vals.correctStreak ?? 0),
                totalCorrect: Number(vals.totalCorrect ?? 0),
                totalWrong: Number(vals.totalWrong ?? 0),
                rawCard: (vals.rawCard as Record<string, unknown> | null) ?? null,
              };
            });
            const apply = () => {
              for (const record of records) {
                const existing = state.fsrsCards.find(
                  (r) =>
                    r.userId === record.userId &&
                    r.dialectId === record.dialectId &&
                    r.cardKey === record.cardKey &&
                    r.skill === record.skill
                );
                if (existing) {
                  Object.assign(existing, record);
                } else {
                  state.fsrsCards.push(record);
                }
              }
            };
            return {
              onConflictDoUpdate() {
                apply();
                return Promise.resolve(records);
              },
              returning() {
                apply();
                return Promise.resolve(records.map((r) => ({ id: r.id })));
              },
              then<TResult1 = unknown>(
                onfulfilled?: ((v: unknown) => TResult1 | PromiseLike<TResult1>) | null
              ) {
                apply();
                return Promise.resolve(records).then(onfulfilled);
              },
            };
          }
          if (table.__table === "learningSessions") {
            const row = { id: "00000000-0000-4000-8000-000000000001" };
            return {
              returning: () => Promise.resolve([row]),
            };
          }
          return {
            onConflictDoUpdate: () => Promise.resolve([]),
            returning: () => Promise.resolve([]),
            then: (fn: (v: unknown[]) => unknown) => Promise.resolve([]).then(fn),
          };
        },
      };
    },
  };

  return {
    getDb: () => db,
    schema,
  };
});

import { POST as completePost } from "@/app/api/session/complete/route";
import { POST as startPost } from "@/app/api/session/start/route";

describe("polymorphic FSRS end-to-end wiring", () => {
  beforeEach(() => {
    state.userId = "user-1";
    state.fsrsCards = [];
    state.nextId = 1;
  });

  it("buildDrillResultPayload builds canonical keys for drills & scenarios and rejects lexeme-only kinds", () => {
    const morph = buildDrillResultPayload({
      exerciseKind: "morphology_snap",
      refId: "alg-morph-01",
      fsrsSkill: "production",
      hintLevelUsed: 1,
      responseMs: 3200,
      wasCorrect: true,
    });
    expect(morph).toEqual({
      cardKind: "drill",
      cardSubtype: "morphology_snap",
      cardKey: "drill:morphology_snap:alg-morph-01",
      refId: "alg-morph-01",
      exerciseKind: "morphology_snap",
      fsrsSkill: "production",
      hintLevelUsed: 1,
      responseMs: 3200,
      wasCorrect: true,
    });
    expect(parseCardKey(morph!.cardKey)?.cardKind).toBe("drill");

    const scenario = buildDrillResultPayload({
      exerciseKind: "dialogue_sprint",
      refId: "alg-sc-cafe",
      cardKind: "scenario",
      cardSubtype: "scenario",
      fsrsSkill: "production",
      wasCorrect: false,
    });
    expect(scenario?.cardKey).toBe("scenario:scenario:alg-sc-cafe");

    // Clamps hint & responseMs
    const clamped = buildDrillResultPayload({
      exerciseKind: "minimal_pair_snipe",
      refId: "mp-01",
      hintLevelUsed: 9,
      responseMs: 999999,
      wasCorrect: true,
    });
    expect(clamped?.hintLevelUsed).toBe(3);
    expect(clamped?.responseMs).toBe(300000);

    // Rejects lexeme-only exercise kinds and unsafe IDs
    expect(
      buildDrillResultPayload({
        exerciseKind: "meaning_choice",
        refId: "alg-hi-01",
        wasCorrect: true,
      })
    ).toBeNull();
    expect(
      buildDrillResultPayload({
        exerciseKind: "teach_card",
        refId: "alg-hi-01",
        wasCorrect: true,
      })
    ).toBeNull();
    expect(
      buildDrillResultPayload({
        exerciseKind: "morphology_snap",
        refId: "../bad:id",
        wasCorrect: true,
      })
    ).toBeNull();
  });

  it("POST /api/session/complete schedules emitted drillResults[] into user_fsrs_cards", async () => {
    const drill = buildDrillResultPayload({
      exerciseKind: "clitic_surgery",
      refId: "alg-clitic-neg-01",
      fsrsSkill: "production",
      hintLevelUsed: 0,
      responseMs: 2800,
      wasCorrect: true,
    })!;
    const scenario = buildDrillResultPayload({
      exerciseKind: "dialogue_sprint",
      refId: "alg-sc-taxi",
      cardKind: "scenario",
      cardSubtype: "scenario",
      fsrsSkill: "production",
      wasCorrect: false,
    })!;

    const req = new Request("http://localhost/api/session/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dialectId: "algerian",
        mode: "review",
        cardsSeen: 2,
        cardsCorrect: 1,
        drillResults: [drill, scenario],
      }),
    });

    const res = await completePost(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.drillsScheduled).toBe(2);

    const storedKeys = state.fsrsCards.map((c) => c.cardKey);
    expect(storedKeys).toContain("drill:clitic_surgery:alg-clitic-neg-01");
    expect(storedKeys).toContain("scenario:scenario:alg-sc-taxi");
    for (const c of state.fsrsCards) {
      expect(c.lexemeId).toBeNull();
      expect(c.dialectId).toBe("algerian");
    }
  });

  it("POST /api/session/start returns dueNonLexemeDrills strictly scoped to active dialect and user", async () => {
    const pastDue = new Date(Date.now() - 60_000);
    const futureDue = new Date(Date.now() + 86_400_000);

    state.fsrsCards.push(
      // Due Algerian drill -> SHOULD be returned
      {
        id: "c-due-alg",
        userId: "user-1",
        dialectId: "algerian",
        lexemeId: null,
        cardKind: "drill",
        cardKey: "drill:minimal_pair_snipe:alg-mp-01",
        skill: "listening",
        state: 2,
        dueAt: pastDue,
        stability: 1.5,
        difficulty: 5,
        elapsedDays: 1,
        scheduledDays: 1,
        learningSteps: 0,
        reps: 2,
        lapses: 1,
        lastReviewAt: pastDue,
        harakatStage: 0,
        correctStreak: 0,
        totalCorrect: 1,
        totalWrong: 1,
        rawCard: null,
      },
      // Due Shami drill -> MUST NOT leak into Algerian session
      {
        id: "c-due-shami",
        userId: "user-1",
        dialectId: "shami",
        lexemeId: null,
        cardKind: "drill",
        cardKey: "drill:morphology_snap:sha-morph-01",
        skill: "production",
        state: 2,
        dueAt: pastDue,
        stability: 1.0,
        difficulty: 5,
        elapsedDays: 1,
        scheduledDays: 1,
        learningSteps: 0,
        reps: 1,
        lapses: 1,
        lastReviewAt: pastDue,
        harakatStage: 0,
        correctStreak: 0,
        totalCorrect: 0,
        totalWrong: 1,
        rawCard: null,
      },
      // Another user's due Algerian drill -> MUST NOT leak
      {
        id: "c-other-user",
        userId: "user-2",
        dialectId: "algerian",
        lexemeId: null,
        cardKind: "scenario",
        cardKey: "scenario:scenario:alg-sc-secret",
        skill: "production",
        state: 2,
        dueAt: pastDue,
        stability: 1.0,
        difficulty: 5,
        elapsedDays: 1,
        scheduledDays: 1,
        learningSteps: 0,
        reps: 1,
        lapses: 1,
        lastReviewAt: pastDue,
        harakatStage: 0,
        correctStreak: 0,
        totalCorrect: 0,
        totalWrong: 1,
        rawCard: null,
      },
      // Future-due Algerian drill -> MUST NOT be returned
      {
        id: "c-future",
        userId: "user-1",
        dialectId: "algerian",
        lexemeId: null,
        cardKind: "drill",
        cardKey: "drill:clitic_surgery:alg-clitic-future",
        skill: "production",
        state: 2,
        dueAt: futureDue,
        stability: 5.0,
        difficulty: 4,
        elapsedDays: 1,
        scheduledDays: 5,
        learningSteps: 0,
        reps: 3,
        lapses: 0,
        lastReviewAt: pastDue,
        harakatStage: 0,
        correctStreak: 3,
        totalCorrect: 3,
        totalWrong: 0,
        rawCard: null,
      },
      // Due Algerian lexeme -> MUST NOT appear in dueNonLexemeDrills
      {
        id: "c-lexeme",
        userId: "user-1",
        dialectId: "algerian",
        lexemeId: "alg-hi-01",
        cardKind: "lexeme",
        cardKey: "alg-hi-01",
        skill: "recognition",
        state: 2,
        dueAt: pastDue,
        stability: 1.0,
        difficulty: 5,
        elapsedDays: 1,
        scheduledDays: 1,
        learningSteps: 0,
        reps: 1,
        lapses: 0,
        lastReviewAt: pastDue,
        harakatStage: 0,
        correctStreak: 1,
        totalCorrect: 1,
        totalWrong: 0,
        rawCard: null,
      }
    );

    const req = new Request("http://localhost/api/session/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "review",
        dialectId: "algerian",
        count: 6,
      }),
    });

    const res = await startPost(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(Array.isArray(data.dueNonLexemeDrills)).toBe(true);
    expect(data.dueNonLexemeDrills).toHaveLength(1);
    expect(data.dueNonLexemeDrills[0]).toMatchObject({
      cardKey: "drill:minimal_pair_snipe:alg-mp-01",
      cardKind: "drill",
      subtype: "minimal_pair_snipe",
      refId: "alg-mp-01",
      skill: "listening",
    });
  });
});

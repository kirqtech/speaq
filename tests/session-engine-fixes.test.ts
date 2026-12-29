import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  extractRequestTimeZone,
  resolveRequestIsoDate,
  TZ_HEADER_NAME,
} from "@/lib/date";
import {
  findLeechLexemeIds,
  prioritizeLeechCards,
} from "@/lib/engine/adaptive-policy";
import {
  buildVerbDrillExercise,
  resolveUnitNumberFromId,
} from "@/lib/engine/exercise-generator";
import type { VerbRow } from "@/lib/engine/types";
import { buildDrillResultPayload } from "@/lib/fsrs/card-key";
import { resetRateLimitsForTest } from "@/lib/rate-limit";

const mockState = vi.hoisted(() => ({
  userId: "user-fix-1",
  fsrsCards: [] as Array<Record<string, unknown>>,
  reviewLogs: [] as Array<Record<string, unknown>>,
  sessions: new Map<string, Record<string, unknown>>(),
  skillProgress: [] as Array<Record<string, unknown>>,
  units: [] as Array<Record<string, unknown>>,
  skills: [] as Array<Record<string, unknown>>,
  lexemes: [] as Array<Record<string, unknown>>,
  verbs: [] as VerbRow[],
  contrastPairs: [] as Array<Record<string, unknown>>,
  scenarios: [] as Array<Record<string, unknown>>,
  dailyActivityCalls: [] as Array<Record<string, unknown>>,
  fsrsSelectCount: 0,
  fsrsInsertCalls: [] as Array<{ isArray: boolean; count: number }>,
  skillProgressUpsertCount: 0,
  reviewLogsWhereCols: [] as string[],
}));

function evalCond(row: Record<string, unknown>, cond: unknown): boolean {
  if (!cond || typeof cond !== "object") return true;
  const c = cond as { kind?: string; col?: string; val?: unknown; items?: unknown[] };
  if (c.kind === "and" && Array.isArray(c.items)) {
    return c.items.every((item) => evalCond(row, item));
  }
  if (c.kind === "eq" && c.col) return row[c.col] === c.val;
  if (c.kind === "ne" && c.col) return row[c.col] !== c.val;
  if (c.kind === "isNull" && c.col) return row[c.col] === null || row[c.col] === undefined;
  if (c.kind === "lte" && c.col && c.val instanceof Date) {
    const rv = row[c.col];
    return rv instanceof Date && rv.getTime() <= c.val.getTime();
  }
  if (c.kind === "gte" && c.col && c.val instanceof Date) {
    const rv = row[c.col];
    return rv instanceof Date && rv.getTime() >= c.val.getTime();
  }
  if (c.kind === "inArray" && c.col && Array.isArray(c.val)) {
    return c.val.includes(row[c.col]);
  }
  return true;
}

function collectCols(cond: unknown, out: string[] = []): string[] {
  if (!cond || typeof cond !== "object") return out;
  const c = cond as { kind?: string; col?: string; items?: unknown[] };
  if (c.col) out.push(c.col);
  if (Array.isArray(c.items)) {
    for (const item of c.items) collectCols(item, out);
  }
  return out;
}

vi.mock("drizzle-orm", async () => {
  const actual = await vi.importActual<typeof import("drizzle-orm")>("drizzle-orm");
  return {
    ...actual,
    and: (...items: unknown[]) => ({ kind: "and", items }),
    eq: (col: { name?: string }, val: unknown) => ({
      kind: "eq",
      col: col?.name ?? String(col),
      val,
    }),
    ne: (col: { name?: string }, val: unknown) => ({
      kind: "ne",
      col: col?.name ?? String(col),
      val,
    }),
    isNull: (col: { name?: string }) => ({ kind: "isNull", col: col?.name ?? String(col) }),
    lte: (col: { name?: string }, val: unknown) => ({
      kind: "lte",
      col: col?.name ?? String(col),
      val,
    }),
    gte: (col: { name?: string }, val: unknown) => ({
      kind: "gte",
      col: col?.name ?? String(col),
      val,
    }),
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
  getSessionUser: vi.fn(async () => ({ id: mockState.userId, username: "tester" })),
  ensureUserPreferences: vi.fn(async () => ({
    userId: mockState.userId,
    activeDialect: "algerian",
    harakatMode: "adaptive",
    dailyGoalCards: 20,
    arabiziSettings: {},
  })),
}));

vi.mock("@/db", () => {
  const col = (name: string) => ({ name });
  const schema = {
    userFsrsCards: {
      __table: "userFsrsCards",
      id: col("id"),
      userId: col("userId"),
      dialectId: col("dialectId"),
      lexemeId: col("lexemeId"),
      cardKind: col("cardKind"),
      cardKey: col("cardKey"),
      skill: col("skill"),
      state: col("state"),
      dueAt: col("dueAt"),
      stability: col("stability"),
      difficulty: col("difficulty"),
      elapsedDays: col("elapsedDays"),
      scheduledDays: col("scheduledDays"),
      learningSteps: col("learningSteps"),
      reps: col("reps"),
      lapses: col("lapses"),
      lastReviewAt: col("lastReviewAt"),
      harakatStage: col("harakatStage"),
      correctStreak: col("correctStreak"),
      totalCorrect: col("totalCorrect"),
      totalWrong: col("totalWrong"),
      rawCard: col("rawCard"),
    },
    userErrorMastery: {
      __table: "userErrorMastery",
      userId: col("userId"),
      dialectId: col("dialectId"),
      errorTag: col("errorTag"),
      totalMisses: col("totalMisses"),
      recoveryStreak: col("recoveryStreak"),
      cured: col("cured"),
      lastSeenAt: col("lastSeenAt"),
    },
    errorEvents: {
      __table: "errorEvents",
      userId: col("userId"),
      dialectId: col("dialectId"),
      lexemeId: col("lexemeId"),
      createdAt: col("createdAt"),
    },
    units: {
      __table: "units",
      id: col("id"),
      dialectId: col("dialectId"),
      unitNumber: col("unitNumber"),
    },
    skills: {
      __table: "skills",
      id: col("id"),
      unitId: col("unitId"),
      dialectId: col("dialectId"),
      stageCount: col("stageCount"),
      grammarNoteId: col("grammarNoteId"),
      title: col("title"),
      sortOrder: col("sortOrder"),
    },
    grammarNotes: {
      __table: "grammarNotes",
      id: col("id"),
    },
    lexemes: {
      __table: "lexemes",
      id: col("id"),
      dialectId: col("dialectId"),
      unitId: col("unitId"),
      skillId: col("skillId"),
      a1Tier: col("a1Tier"),
      frequencyRank: col("frequencyRank"),
      grammarTag: col("grammarTag"),
      source: col("source"),
    },
    verbParadigms: {
      __table: "verbParadigms",
      id: col("id"),
      dialectId: col("dialectId"),
      unitId: col("unitId"),
      frequencyRank: col("frequencyRank"),
    },
    contrastPairs: {
      __table: "contrastPairs",
      id: col("id"),
      sortOrder: col("sortOrder"),
    },
    scenarios: {
      __table: "scenarios",
      id: col("id"),
      dialectId: col("dialectId"),
      sortOrder: col("sortOrder"),
    },
    morphologyDrills: {
      __table: "morphologyDrills",
      id: col("id"),
      dialectId: col("dialectId"),
      unitId: col("unitId"),
      errorTagTarget: col("errorTagTarget"),
      sortOrder: col("sortOrder"),
    },
    reviewLogs: {
      __table: "reviewLogs",
      userId: col("userId"),
      dialectId: col("dialectId"),
      cardKey: col("cardKey"),
      lexemeId: col("lexemeId"),
      wasCorrect: col("wasCorrect"),
      responseMs: col("responseMs"),
      fsrsLog: col("fsrsLog"),
      createdAt: col("createdAt"),
    },
    learningSessions: {
      __table: "learningSessions",
      id: col("id"),
      userId: col("userId"),
      dialectId: col("dialectId"),
      mode: col("mode"),
      skillId: col("skillId"),
      stageNumber: col("stageNumber"),
      startedAt: col("startedAt"),
      completedAt: col("completedAt"),
      accuracyPct: col("accuracyPct"),
      summary: col("summary"),
    },
    userSkillProgress: {
      __table: "userSkillProgress",
      id: col("id"),
      userId: col("userId"),
      skillId: col("skillId"),
      dialectId: col("dialectId"),
      stageCompleted: col("stageCompleted"),
      bestAccuracy: col("bestAccuracy"),
      crownLevel: col("crownLevel"),
      testedOut: col("testedOut"),
      lastPracticedAt: col("lastPracticedAt"),
    },
    dailyActivity: {
      __table: "dailyActivity",
      userId: col("userId"),
      dialectId: col("dialectId"),
      date: col("date"),
      cardsReviewed: col("cardsReviewed"),
      newCardsLearned: col("newCardsLearned"),
      lessonsCompleted: col("lessonsCompleted"),
      minutesStudied: col("minutesStudied"),
      correctCount: col("correctCount"),
      wrongCount: col("wrongCount"),
    },
  };

  function getRows(table: { __table?: string }, whereCond: unknown): Array<Record<string, unknown>> {
    switch (table.__table) {
      case "userFsrsCards":
        mockState.fsrsSelectCount += 1;
        return mockState.fsrsCards.filter((r) => evalCond(r, whereCond));
      case "reviewLogs":
        mockState.reviewLogsWhereCols.push(...collectCols(whereCond));
        return mockState.reviewLogs.filter((r) => evalCond(r, whereCond));
      case "learningSessions":
        return Array.from(mockState.sessions.values()).filter((r) => evalCond(r, whereCond));
      case "userSkillProgress":
        return mockState.skillProgress.filter((r) => evalCond(r, whereCond));
      case "units":
        return mockState.units.filter((r) => evalCond(r, whereCond));
      case "skills":
        return mockState.skills.filter((r) => evalCond(r, whereCond));
      case "lexemes":
        return mockState.lexemes.filter((r) => evalCond(r, whereCond));
      case "verbParadigms":
        return mockState.verbs.filter((r) => evalCond(r as unknown as Record<string, unknown>, whereCond)) as unknown as Array<Record<string, unknown>>;
      case "contrastPairs":
        return mockState.contrastPairs.filter((r) => evalCond(r, whereCond));
      case "scenarios":
        return mockState.scenarios.filter((r) => evalCond(r, whereCond));
      default:
        return [];
    }
  }

  function makeSelect() {
    let table: { __table?: string } = {};
    let whereCond: unknown = null;
    let limitN: number | null = null;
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
        limitN = n;
        return builder;
      },
      then<T1 = unknown, T2 = never>(
        onfulfilled?: ((v: Array<Record<string, unknown>>) => T1 | PromiseLike<T1>) | null,
        onrejected?: ((r: unknown) => T2 | PromiseLike<T2>) | null
      ) {
        let rows = getRows(table, whereCond);
        if (limitN !== null) rows = rows.slice(0, limitN);
        return Promise.resolve(rows).then(onfulfilled, onrejected);
      },
    };
    return builder;
  }

  const db = {
    select: () => makeSelect(),
    update(table: { __table?: string }) {
      return {
        set(vals: Record<string, unknown>) {
          return {
            where(cond: unknown) {
              const matched = getRows(table, cond);
              for (const row of matched) Object.assign(row, vals);
              return {
                returning: () => Promise.resolve(matched.map((r) => ({ id: r.id }))),
                then: <T>(fn?: (v: unknown) => T) => Promise.resolve(matched).then(fn),
              };
            },
          };
        },
      };
    },
    insert(table: { __table?: string }) {
      return {
        values(raw: Record<string, unknown> | Array<Record<string, unknown>>) {
          const rows = Array.isArray(raw) ? raw : [raw];
          if (table.__table === "userFsrsCards") {
            mockState.fsrsInsertCalls.push({ isArray: Array.isArray(raw), count: rows.length });
            const apply = () => {
              for (const row of rows) {
                const idx = mockState.fsrsCards.findIndex(
                  (c) =>
                    c.userId === row.userId &&
                    c.dialectId === row.dialectId &&
                    c.cardKey === row.cardKey &&
                    c.skill === row.skill
                );
                if (idx >= 0) mockState.fsrsCards[idx] = { ...mockState.fsrsCards[idx], ...row };
                else mockState.fsrsCards.push({ id: `card-${mockState.fsrsCards.length + 1}`, ...row });
              }
            };
            return {
              onConflictDoUpdate() {
                apply();
                return {
                  returning: () => Promise.resolve(rows.map((r) => ({ id: r.id ?? "card-new" }))),
                  then: <T1 = unknown, T2 = never>(
                    onfulfilled?: ((v: unknown) => T1 | PromiseLike<T1>) | null,
                    onrejected?: ((r: unknown) => T2 | PromiseLike<T2>) | null
                  ) => Promise.resolve(rows).then(onfulfilled, onrejected),
                };
              },
              onConflictDoNothing() {
                return {
                  returning: () => {
                    apply();
                    return Promise.resolve([{ id: "card-new" }]);
                  },
                };
              },
              returning() {
                apply();
                return Promise.resolve(rows.map((r) => ({ id: r.id ?? "card-new" })));
              },
            };
          }
          if (table.__table === "userSkillProgress") {
            mockState.skillProgressUpsertCount += 1;
            const row = rows[0]!;
            const existing = mockState.skillProgress.find(
              (p) => p.userId === row.userId && p.skillId === row.skillId
            );
            if (!existing) mockState.skillProgress.push({ ...row });
            return {
              onConflictDoUpdate() {
                return {
                  returning: () =>
                    Promise.resolve([{ stageCompleted: existing ? existing.stageCompleted : row.stageCompleted }]),
                };
              },
            };
          }
          if (table.__table === "dailyActivity") {
            mockState.dailyActivityCalls.push(...rows);
            return { onConflictDoUpdate: () => Promise.resolve(rows) };
          }
          if (table.__table === "learningSessions") {
            const id = "11111111-1111-4111-8111-111111111111";
            return { returning: () => Promise.resolve([{ id }]) };
          }
          if (table.__table === "reviewLogs") {
            mockState.reviewLogs.push(...rows);
          }
          return {
            onConflictDoUpdate: () => Promise.resolve(rows),
            returning: () => Promise.resolve(rows),
            then: <T>(fn?: (v: unknown) => T) => Promise.resolve(rows).then(fn),
          };
        },
      };
    },
  };

  return { getDb: () => db, schema };
});

import { POST as answerPost } from "@/app/api/session/answer/route";
import { POST as completePost } from "@/app/api/session/complete/route";
import { POST as startPost } from "@/app/api/session/start/route";

function makeVerb(overrides: Partial<VerbRow> = {}): VerbRow {
  return {
    id: "alg-v-dar",
    dialectId: "algerian",
    unitId: "algerian-u03",
    lexemeId: "alg-l-dar",
    lemmaAr: "دَار",
    lemmaPlain: "دار",
    root: "د-ي-ر",
    meaningEn: "to do / make",
    meaningDe: null,
    verbClass: "hollow",
    conjugations: {
      present: {
        ana: { ar: "نْدِير", plain: "ندير", tr: "ndir" },
        nta: { ar: "دِير", plain: "دير", tr: "dir" },
        huwa: { ar: "يْدِير", plain: "يدير", tr: "ydir" },
        hiya: { ar: "دِير", plain: "دير", tr: "ddir" },
      },
      past: {
        ana: { ar: "دَرْت", plain: "درت", tr: "dert" },
      },
    },
    notes: null,
    ...overrides,
  };
}

function makeLex(id: string, unitId: string, skillId: string, rank: number) {
  return {
    id,
    dialectId: "algerian",
    unitId,
    skillId,
    kind: "word",
    arabicVoweled: "كَلِمَة",
    arabicPlain: "كلمة",
    translit: ["kalma"],
    translationEn: `word ${id}`,
    translationDe: null,
    pos: "noun",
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
    frequencyRank: rank,
    a1Tier: 1,
    source: "speaq",
    nateqKey: null,
  };
}

describe("session engine & polymorphic FSRS fixes", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
    mockState.userId = "user-fix-1";
    mockState.fsrsCards = [];
    mockState.reviewLogs = [];
    mockState.sessions.clear();
    mockState.skillProgress = [];
    mockState.dailyActivityCalls = [];
    mockState.fsrsSelectCount = 0;
    mockState.fsrsInsertCalls = [];
    mockState.skillProgressUpsertCount = 0;
    mockState.reviewLogsWhereCols = [];
    mockState.units = [
      { id: "algerian-u00", dialectId: "algerian", unitNumber: 0 },
      { id: "algerian-u13", dialectId: "algerian", unitNumber: 4 },
    ];
    mockState.skills = [
      {
        id: "algerian-u13-s1",
        unitId: "algerian-u13",
        dialectId: "algerian",
        stageCount: 5,
        grammarNoteId: null,
        title: "Numbers 0-5",
        sortOrder: 1,
      },
    ];
    mockState.lexemes = [
      makeLex("lex-1", "algerian-u13", "algerian-u13-s1", 1),
      makeLex("lex-2", "algerian-u13", "algerian-u13-s1", 2),
      makeLex("lex-3", "algerian-u13", "algerian-u13-s1", 3),
      makeLex("lex-4", "algerian-u13", "algerian-u13-s1", 4),
    ];
    mockState.verbs = [makeVerb()];
    mockState.contrastPairs = [
      {
        id: "cp-what",
        concept: "what",
        category: "question",
        shamiAr: "شُو",
        shamiPlain: "شو",
        shamiTr: "shu",
        algerianAr: "وَاش",
        algerianPlain: "واش",
        algerianTr: "wach",
        english: "what",
        trapNote: "Use wach in Darja.",
        sortOrder: 1,
      },
      {
        id: "cp-why",
        concept: "why",
        category: "question",
        shamiAr: "لِيش",
        shamiPlain: "ليش",
        shamiTr: "lesh",
        algerianAr: "عْلَاش",
        algerianPlain: "علاش",
        algerianTr: "3lach",
        english: "why",
        trapNote: "Use 3lach in Darja.",
        sortOrder: 2,
      },
      {
        id: "cp-now",
        concept: "now",
        category: "vocab",
        shamiAr: "هَلَّق",
        shamiPlain: "هلق",
        shamiTr: "halla2",
        algerianAr: "دَرْوَك",
        algerianPlain: "دروك",
        algerianTr: "derwek",
        english: "now",
        trapNote: "Use derwek in Darja.",
        sortOrder: 3,
      },
    ];
    mockState.scenarios = [
      {
        id: "alg-sc-cafe",
        dialectId: "algerian",
        unitId: "algerian-u13",
        title: "At the cafe",
        setting: "Cafe",
        sortOrder: 1,
        turns: [
          { id: "t1", speaker: "npc", speakerName: "Server", ar: "مَرْحْبَا", plain: "مرحبا", tr: "mar7ba", en: "Welcome" },
          {
            id: "t2",
            speaker: "user",
            speakerName: "You",
            ar: "وَحْدَة قَهْوَة",
            plain: "وحدة قهوة",
            tr: "wa7da qahwa",
            en: "One coffee",
            choices: [
              { id: "c1", ar: "وَحْدَة قَهْوَة", plain: "وحدة قهوة", tr: "wa7da qahwa", en: "One coffee", isBest: true, feedback: "Nice!" },
              { id: "c2", ar: "شُكْرًا", plain: "شكرا", tr: "choukran", en: "Thanks", isBest: false, feedback: "Order first." },
            ],
          },
        ],
      },
    ];
  });

  it("maps algerian-u13 to unitNumber 4 (never 13) and preserves non-Arabic tracks", () => {
    expect(resolveUnitNumberFromId("algerian-u13")).toBe(4);
    expect(resolveUnitNumberFromId("algerian-u13-s1")).toBe(4);
    expect(resolveUnitNumberFromId("shami-u13")).toBe(4);
    expect(resolveUnitNumberFromId("algerian-u14")).toBe(8);
    expect(resolveUnitNumberFromId("shami-u14-s3")).toBe(8);
    expect(resolveUnitNumberFromId("algerian-u09")).toBe(11);
    expect(resolveUnitNumberFromId("german-u12-s2")).toBe(12);
  });

  it("standardizes verb_drill polymorphic identity even when verb.lexemeId is set", () => {
    const verb = makeVerb({ id: "alg-v-dar", lexemeId: "alg-l-dar" });
    const mc = buildVerbDrillExercise({
      verb,
      allVerbs: [verb],
      dialectId: "algerian",
      index: 0,
      harakatMode: "full",
      allowedTenses: ["present"],
    });
    const typed = buildVerbDrillExercise({
      verb,
      allVerbs: [verb],
      dialectId: "algerian",
      index: 0,
      harakatMode: "full",
      allowedTenses: ["present"],
      preferTyped: true,
    });
    expect(mc?.cardKind).toBe("drill");
    expect(mc?.cardSubtype).toBe("verb_drill");
    expect(mc?.cardKey).toBe("drill:verb_drill:alg-v-dar");
    expect(mc?.cardRefId).toBe("alg-v-dar");
    expect(typed?.cardKey).toBe("drill:verb_drill:alg-v-dar");
    expect(typed?.cardRefId).toBe("alg-v-dar");
  });

  it("detects and prioritizes leech cards ahead of normal review cards", () => {
    const logsByLex = new Map<string, Array<{ wasCorrect: boolean }>>([
      ["lex-miss", [{ wasCorrect: false }, { wasCorrect: false }, { wasCorrect: true }, { wasCorrect: false }]],
      ["lex-ok", [{ wasCorrect: true }, { wasCorrect: true }]],
    ]);
    const leeches = findLeechLexemeIds(
      [
        { lexemeId: "lex-lapse", lapses: 4 },
        { lexemeId: "lex-miss", lapses: 1 },
        { lexemeId: "lex-ok", lapses: 0 },
      ],
      logsByLex
    );
    expect(Array.from(leeches).sort()).toEqual(["lex-lapse", "lex-miss"]);

    const ordered = prioritizeLeechCards(
      [{ lexemeId: "lex-ok" }, { lexemeId: "lex-miss" }, { lexemeId: "lex-lapse" }],
      leeches
    );
    expect(ordered.map((c) => c.lexemeId)).toEqual(["lex-miss", "lex-lapse", "lex-ok"]);
  });

  it("resolves timezone from x-speaq-tz header or query param and falls back to UTC", () => {
    const instant = new Date("2026-06-01T23:30:00.000Z");
    const reqHeader = new Request("http://localhost/api/curriculum", {
      headers: { [TZ_HEADER_NAME]: "Europe/Berlin" },
    });
    expect(extractRequestTimeZone(reqHeader)).toBe("Europe/Berlin");
    expect(resolveRequestIsoDate(reqHeader, instant)).toBe("2026-06-02");

    const reqQuery = new Request("http://localhost/api/stats?tz=America/New_York");
    expect(resolveRequestIsoDate(reqQuery, instant)).toBe("2026-06-01");

    const reqUtc = new Request("http://localhost/api/session/answer");
    expect(resolveRequestIsoDate(reqUtc, instant)).toBe("2026-06-01");
  });

  it("returns lessonUnitNumber 4 for algerian-u13 and computes dueReviewCount from dueAt (not stability)", async () => {
    const pastDue = new Date(Date.now() - 3600_000);
    const futureDue = new Date(Date.now() + 7 * 86400_000);
    // 5 cards with HIGH stability (10) but dueAt <= now -> must trigger recommendReviewFirst
    for (let i = 0; i < 5; i += 1) {
      mockState.fsrsCards.push({
        id: `c-due-${i}`,
        userId: mockState.userId,
        dialectId: "algerian",
        lexemeId: `lex-${(i % 4) + 1}`,
        cardKind: "lexeme",
        cardKey: `lex-${(i % 4) + 1}`,
        skill: i < 4 ? "recognition" : "production",
        dueAt: pastDue,
        stability: 10,
        lapses: 0,
        reps: 2,
        lastReviewAt: pastDue,
        harakatStage: 1,
        totalCorrect: 2,
        totalWrong: 0,
      });
    }

    const resDue = await startPost(
      new Request("http://localhost/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json", [TZ_HEADER_NAME]: "Europe/Berlin" },
        body: JSON.stringify({
          mode: "lesson",
          dialectId: "algerian",
          skillId: "algerian-u13-s1",
          unitId: "algerian-u13",
          stageNumber: 1,
        }),
      })
    );
    expect(resDue.status).toBe(200);
    const dataDue = (await resDue.json()) as {
      lessonUnitNumber: number;
      maxUnitNumber: number;
      dailyBudget: { recommendReviewFirst: boolean };
    };
    expect(dataDue.lessonUnitNumber).toBe(4);
    expect(dataDue.maxUnitNumber).toBe(4);
    expect(dataDue.dailyBudget.recommendReviewFirst).toBe(true);

    // 5 cards with LOW stability (1) but dueAt in the future -> must NOT trigger recommendReviewFirst
    mockState.fsrsCards = [];
    for (let i = 0; i < 5; i += 1) {
      mockState.fsrsCards.push({
        id: `c-future-${i}`,
        userId: mockState.userId,
        dialectId: "algerian",
        lexemeId: `lex-${(i % 4) + 1}`,
        cardKind: "lexeme",
        cardKey: `lex-${(i % 4) + 1}`,
        skill: i < 4 ? "recognition" : "production",
        dueAt: futureDue,
        stability: 1,
        lapses: 0,
        reps: 1,
        lastReviewAt: pastDue,
        harakatStage: 0,
        totalCorrect: 1,
        totalWrong: 0,
      });
    }

    const resFuture = await startPost(
      new Request("http://localhost/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json", [TZ_HEADER_NAME]: "Europe/Berlin" },
        body: JSON.stringify({
          mode: "lesson",
          dialectId: "algerian",
          skillId: "algerian-u13-s1",
          unitId: "algerian-u13",
          stageNumber: 1,
        }),
      })
    );
    expect(resFuture.status).toBe(200);
    const dataFuture = (await resFuture.json()) as {
      dailyBudget: { recommendReviewFirst: boolean };
    };
    expect(dataFuture.dailyBudget.recommendReviewFirst).toBe(false);
  });

  it("materializes due verb_drill, contrast_pick, register_swap, and prioritizes leeches in review", async () => {
    const pastDue = new Date(Date.now() - 60_000);
    mockState.fsrsCards.push(
      {
        id: "c-normal",
        userId: mockState.userId,
        dialectId: "algerian",
        lexemeId: "lex-1",
        cardKind: "lexeme",
        cardKey: "lex-1",
        skill: "recognition",
        dueAt: new Date(Date.now() - 120_000),
        stability: 2,
        lapses: 0,
        reps: 2,
        lastReviewAt: pastDue,
        harakatStage: 0,
        totalCorrect: 2,
        totalWrong: 0,
      },
      {
        id: "c-leech",
        userId: mockState.userId,
        dialectId: "algerian",
        lexemeId: "lex-2",
        cardKind: "lexeme",
        cardKey: "lex-2",
        skill: "recognition",
        dueAt: pastDue,
        stability: 1,
        lapses: 5,
        reps: 5,
        lastReviewAt: pastDue,
        harakatStage: 0,
        totalCorrect: 1,
        totalWrong: 5,
      },
      {
        id: "d-verb",
        userId: mockState.userId,
        dialectId: "algerian",
        lexemeId: null,
        cardKind: "drill",
        cardKey: "drill:verb_drill:alg-v-dar",
        skill: "production",
        dueAt: pastDue,
        stability: 1,
        lapses: 1,
        reps: 1,
        lastReviewAt: pastDue,
        harakatStage: 0,
        totalCorrect: 0,
        totalWrong: 1,
      },
      {
        id: "d-contrast",
        userId: mockState.userId,
        dialectId: "algerian",
        lexemeId: null,
        cardKind: "drill",
        cardKey: "drill:contrast_pick:cp-what",
        skill: "production",
        dueAt: pastDue,
        stability: 1,
        lapses: 1,
        reps: 1,
        lastReviewAt: pastDue,
        harakatStage: 0,
        totalCorrect: 0,
        totalWrong: 1,
      },
      {
        id: "d-regswap",
        userId: mockState.userId,
        dialectId: "algerian",
        lexemeId: null,
        cardKind: "drill",
        cardKey: "drill:register_swap:cp-why",
        skill: "production",
        dueAt: pastDue,
        stability: 1,
        lapses: 1,
        reps: 1,
        lastReviewAt: pastDue,
        harakatStage: 0,
        totalCorrect: 0,
        totalWrong: 1,
      }
    );

    const res = await startPost(
      new Request("http://localhost/api/session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "review", dialectId: "algerian", count: 8 }),
      })
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      exercises: Array<{ kind: string; lexemeId: string; reinforcementSource?: string }>;
    };
    expect(data.exercises[0]?.lexemeId).toBe("lex-2");
    expect(data.exercises[0]?.reinforcementSource).toBe("remedial_burst");
    const kinds = new Set(data.exercises.map((e) => e.kind));
    expect(kinds.has("verb_drill")).toBe(true);
    expect(kinds.has("contrast_pick")).toBe(true);
    expect(kinds.has("register_swap")).toBe(true);
  });

  it("hardens session/complete: requires sessionId for lesson/placement, derives fields, upserts skill progress, batches drillResults", async () => {
    const badJson = await completePost(
      new Request("http://localhost/api/session/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad",
      })
    );
    expect(badJson.status).toBe(400);

    const missingSessionId = await completePost(
      new Request("http://localhost/api/session/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectId: "algerian",
          mode: "lesson",
          skillId: "algerian-u13-s1",
          cardsSeen: 5,
          cardsCorrect: 5,
        }),
      })
    );
    expect(missingSessionId.status).toBe(400);

    const sessionId = "22222222-2222-4222-8222-222222222222";
    mockState.sessions.set(sessionId, {
      id: sessionId,
      userId: mockState.userId,
      dialectId: "algerian",
      mode: "lesson",
      skillId: "algerian-u13-s1",
      stageNumber: 1,
      startedAt: new Date(Date.now() - 60_000),
      completedAt: null,
      accuracyPct: 0,
      summary: null,
    });

    const completeRes = await completePost(
      new Request("http://localhost/api/session/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json", [TZ_HEADER_NAME]: "Europe/Berlin" },
        body: JSON.stringify({
          sessionId,
          dialectId: "shami", // forged mismatch; server must derive algerian
          mode: "lesson",
          skillId: "forged-skill", // server must derive algerian-u13-s1
          stageNumber: 5, // server must derive stage 1
          cardsSeen: 4,
          cardsCorrect: 4,
        }),
      })
    );
    expect(completeRes.status).toBe(200);
    expect(mockState.skillProgressUpsertCount).toBe(1);
    expect(mockState.skillProgress[0]?.skillId).toBe("algerian-u13-s1");
    expect(mockState.skillProgress[0]?.dialectId).toBe("algerian");

    const d1 = buildDrillResultPayload({
      exerciseKind: "dialogue_sprint",
      refId: "alg-sc-cafe",
      cardKind: "scenario",
      cardSubtype: "dialogue_sprint",
      wasCorrect: true,
    })!;
    const d2 = buildDrillResultPayload({
      exerciseKind: "verb_drill",
      refId: "alg-v-dar",
      wasCorrect: false,
    })!;
    mockState.fsrsSelectCount = 0;
    mockState.fsrsInsertCalls = [];

    const batchRes = await completePost(
      new Request("http://localhost/api/session/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectId: "algerian",
          mode: "dialogue_sprint",
          cardsSeen: 2,
          cardsCorrect: 1,
          drillResults: [d1, d2, d1], // includes duplicate to verify dedupe
        }),
      })
    );
    expect(batchRes.status).toBe(200);
    expect(mockState.fsrsSelectCount).toBe(1);
    expect(mockState.fsrsInsertCalls).toEqual([{ isArray: true, count: 2 }]);
  });

  it("queries review_logs by cardKey and rejects bad JSON / oversized inputs on session/answer", async () => {
    const badJson = await answerPost(
      new Request("http://localhost/api/session/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "not-json",
      })
    );
    expect(badJson.status).toBe(400);

    const tooLong = await answerPost(
      new Request("http://localhost/api/session/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectId: "algerian",
          lexemeId: "lex-1",
          exerciseKind: "meaning_choice",
          skill: "recognition",
          userInput: "a".repeat(2500),
          expectedArabic: "كَلِمَة",
          expectedPlain: "كلمة",
          expectedTranslit: ["kalma"],
          expectedEn: "word",
        }),
      })
    );
    expect(tooLong.status).toBe(400);

    const okRes = await answerPost(
      new Request("http://localhost/api/session/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectId: "algerian",
          lexemeId: "lex-1",
          exerciseKind: "meaning_choice",
          skill: "recognition",
          userInput: "word lex-1",
          selectedOptionCorrect: true,
          expectedArabic: "كَلِمَة",
          expectedPlain: "كلمة",
          expectedTranslit: ["kalma"],
          expectedEn: "word lex-1",
        }),
      })
    );
    expect(okRes.status).toBe(200);
    expect(mockState.reviewLogsWhereCols).toContain("cardKey");
    expect(mockState.reviewLogsWhereCols).not.toContain("lexemeId");
  });

  it("keeps SessionPlayer single-write, awaits in-flight answers, and aligns stats/curriculum queries", () => {
    const root = process.cwd();
    const sessionPlayer = fs.readFileSync(
      path.join(root, "src/components/SessionPlayer.tsx"),
      "utf8"
    );
    expect(sessionPlayer).not.toContain("drillResultsRef");
    expect(sessionPlayer).toContain("sessionId: activeSessionId");
    expect(sessionPlayer).toContain("Promise.allSettled(Array.from(inFlightAnswersRef.current))");

    const scenarioPlayer = fs.readFileSync(
      path.join(root, "src/components/ScenarioPlayer.tsx"),
      "utf8"
    );
    expect(scenarioPlayer).toContain('cardSubtype: "dialogue_sprint"');

    const statsRoute = fs.readFileSync(
      path.join(root, "src/app/api/stats/route.ts"),
      "utf8"
    );
    expect(statsRoute).toContain(
      "count(distinct coalesce(${schema.reviewLogs.cardKey}, ${schema.reviewLogs.lexemeId}))"
    );
    expect(statsRoute).toContain(
      "filter (where ${schema.reviewLogs.exerciseType} = 'morphology_snap' and ${schema.reviewLogs.wasCorrect} = true)::int"
    );

    const curriculumRoute = fs.readFileSync(
      path.join(root, "src/app/api/curriculum/route.ts"),
      "utf8"
    );
    expect(curriculumRoute).toContain("dueNonLexemeCount");
  });
});

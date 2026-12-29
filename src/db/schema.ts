import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export type { LanguageId, TextDirection, TrackId } from "@/lib/languages/types";
export type DialectId = "shami" | "algerian";
export type ArabiziSettings = {
  gh: "gh" | "3'";
  kh: "kh" | "7'" | "5";
  qaf: "q" | "9";
  haa: "7" | "H";
};

export type GrammarRule = {
  label: string;
  pattern: string;
  exampleAr: string;
  examplePlain: string;
  exampleTr: string;
  exampleEn: string;
  note?: string;
};

export type ContrastNote = {
  dialectId: DialectId;
  otherLabel: string;
  otherExample: string;
  explanation: string;
};

export type ConjForm = {
  ar: string;
  plain: string;
  tr: string;
};

export type VerbConjugations = {
  present: Record<string, ConjForm>;
  past: Record<string, ConjForm>;
  negatedPresent?: Record<string, ConjForm>;
  negatedPast?: Record<string, ConjForm>;
  imperative?: Record<string, ConjForm>;
  participle?: Record<string, ConjForm>;
};

export type ScenarioTurnChoice = {
  id: string;
  ar: string;
  plain: string;
  tr: string;
  en: string;
  isBest: boolean;
  feedback: string;
  nextTurnId?: string;
};

export type ScenarioTurn = {
  id: string;
  speaker: "npc" | "user";
  speakerName: string;
  ar: string;
  plain: string;
  tr: string;
  en: string;
  hint?: string;
  choices?: ScenarioTurnChoice[];
};

export type ChatFeedback = {
  naturalnessScore?: number;
  corrections?: Array<{
    original: string;
    better: string;
    reason: string;
  }>;
  fushaLeaks?: string[];
  dialectLeaks?: string[];
  saveableVocab?: Array<{
    ar: string;
    plain: string;
    tr: string;
    en: string;
  }>;
};

export type VoiceTranscriptEntry = {
  speaker: "you" | "partner";
  text: string;
  tsMs?: number;
};

export type VoiceScorecard = {
  summary: string;
  fluencyScore: number;
  purityScore: number;
  vocabReuseScore: number;
  strengths: string[];
  fixes: Array<{ said: string; better: string; why: string; errorTag?: string }>;
  leaks: Array<{ token: string; kind: "fusha" | "other_dialect"; suggestion: string }>;
  saveableVocab: Array<{ ar: string; plain: string; tr: string; en: string }>;
};

// ---------------------------------------------------------------------------
// Auth & User Preferences (username + password, zero email overhead)
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // SHA-256 hex digest of raw session token
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)]
);

export const userPreferences = pgTable("user_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  activeLanguage: text("active_language").notNull().default("arabic"),
  activeDialect: text("active_dialect").notNull().default("algerian"),
  arabicFont: text("arabic_font").notNull().default("modern"),
  arabicSize: text("arabic_size").notNull().default("M"),
  harakatMode: text("harakat_mode").notNull().default("adaptive"),
  /** @deprecated Legacy column retained to avoid destructive DROP COLUMN; ignored by app and preferences API. */
  showGermanHints: boolean("show_german_hints").notNull().default(false),
  showArabiziHint: boolean("show_arabizi_hint").notNull().default(false),
  soundEffects: boolean("sound_effects").notNull().default(true),
  reducedMotion: boolean("reduced_motion").notNull().default(false),
  targetCefr: text("target_cefr").notNull().default("A2"),
  dailyGoalCards: integer("daily_goal_cards").notNull().default(40),
  invisibleInkDefault: boolean("invisible_ink_default").notNull().default(false),
  scriptMode: text("script_mode").notNull().default("latin"),
  arabiziSettings: jsonb("arabizi_settings")
    .$type<ArabiziSettings>()
    .notNull()
    .default({ gh: "gh", kh: "kh", qaf: "q", haa: "7" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// Dialects & Curriculum Tree
// ---------------------------------------------------------------------------

export const dialects = pgTable("dialects", {
  id: text("id").primaryKey(), // flat TrackId (e.g., "shami", "algerian", future "german" / "bulgarian" / "lithuanian")
  languageId: text("language_id").notNull().default("arabic"),
  dir: text("dir").notNull().default("rtl"), // "rtl" | "ltr"
  name: text("name").notNull(),
  nativeName: text("native_name").notNull(),
  shortName: text("short_name").notNull(),
  accentHex: text("accent_hex").notNull(),
  description: text("description").notNull(),
  regionDefault: text("region_default").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const units = pgTable(
  "units",
  {
    id: text("id").primaryKey(),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    unitNumber: integer("unit_number").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull(),
    cefrBand: text("cefr_band").notNull(),
    goalSummary: text("goal_summary").notNull(),
    icon: text("icon").notNull().default("compass"),
    isCheckpoint: boolean("is_checkpoint").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    uniqueIndex("units_dialect_number_uidx").on(t.dialectId, t.unitNumber),
    index("units_dialect_idx").on(t.dialectId),
  ]
);

export const grammarNotes = pgTable(
  "grammar_notes",
  {
    id: text("id").primaryKey(),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    unitId: text("unit_id").references(() => units.id, { onDelete: "set null" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    germanHook: text("german_hook").notNull(),
    englishHook: text("english_hook").notNull(),
    rules: jsonb("rules").$type<GrammarRule[]>().notNull().default([]),
    pitfalls: jsonb("pitfalls").$type<string[]>().notNull().default([]),
    contrastOtherDialect: jsonb("contrast_other_dialect").$type<ContrastNote | null>(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("grammar_dialect_idx").on(t.dialectId), index("grammar_unit_idx").on(t.unitId)]
);

export const skills = pgTable(
  "skills",
  {
    id: text("id").primaryKey(),
    unitId: text("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    skillType: text("skill_type").notNull().default("core"),
    stageCount: integer("stage_count").notNull().default(4),
    targetLexemeCount: integer("target_lexeme_count").notNull().default(10),
    grammarNoteId: text("grammar_note_id").references(() => grammarNotes.id, {
      onDelete: "set null",
    }),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    index("skills_unit_idx").on(t.unitId),
    index("skills_dialect_idx").on(t.dialectId),
  ]
);

// ---------------------------------------------------------------------------
// Lexicon, Verb Paradigms & Dialogues
// ---------------------------------------------------------------------------

export const lexemes = pgTable(
  "lexemes",
  {
    id: text("id").primaryKey(),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    unitId: text("unit_id").references(() => units.id, { onDelete: "set null" }),
    skillId: text("skill_id").references(() => skills.id, { onDelete: "set null" }),
    kind: text("kind").notNull().default("word"), // word | chunk | phrase | sentence
    // Legacy column names retained for zero-downtime migration; hold primary target script text (with/without diacritics).
    arabicVoweled: text("arabic_voweled").notNull(),
    arabicPlain: text("arabic_plain").notNull(),
    translit: jsonb("translit").$type<string[]>().notNull().default([]),
    translationEn: text("translation_en").notNull(),
    translationDe: text("translation_de"),
    pos: text("pos").notNull().default("word"),
    root: text("root"),
    gender: text("gender"),
    register: text("register").notNull().default("spoken"),
    regionNote: text("region_note"),
    grammarTag: text("grammar_tag"),
    exampleAr: text("example_ar"),
    examplePlain: text("example_plain"),
    exampleTr: text("example_tr"),
    exampleEn: text("example_en"),
    literalGloss: text("literal_gloss"),
    notes: text("notes"),
    frequencyRank: integer("frequency_rank").notNull().default(500),
    a1Tier: integer("a1_tier").notNull().default(1), // 1 core A1, 2 A1+/A2, 3 extended pool
    source: text("source").notNull().default("speaq"), // speaq | nateq | ai_saved
    nateqKey: text("nateq_key"),
    audioUrl: text("audio_url"),
    audioSource: text("audio_source"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("lexemes_dialect_tier_idx").on(t.dialectId, t.a1Tier, t.frequencyRank),
    index("lexemes_skill_idx").on(t.skillId),
    index("lexemes_unit_idx").on(t.unitId),
    index("lexemes_plain_idx").on(t.dialectId, t.arabicPlain),
    index("lexemes_nateq_key_idx").on(t.nateqKey),
    index("lexemes_root_idx").on(t.dialectId, t.root),
  ]
);

export const verbParadigms = pgTable(
  "verb_paradigms",
  {
    id: text("id").primaryKey(),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    unitId: text("unit_id").references(() => units.id, { onDelete: "set null" }),
    lexemeId: text("lexeme_id").references(() => lexemes.id, { onDelete: "set null" }),
    lemmaAr: text("lemma_ar").notNull(),
    lemmaPlain: text("lemma_plain").notNull(),
    root: text("root"),
    meaningEn: text("meaning_en").notNull(),
    meaningDe: text("meaning_de"),
    verbClass: text("verb_class").notNull().default("regular"),
    frequencyRank: integer("frequency_rank").notNull().default(100),
    conjugations: jsonb("conjugations").$type<VerbConjugations>().notNull(),
    notes: text("notes"),
  },
  (t) => [index("verbs_dialect_freq_idx").on(t.dialectId, t.frequencyRank)]
);

export const scenarios = pgTable(
  "scenarios",
  {
    id: text("id").primaryKey(),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    unitId: text("unit_id").references(() => units.id, { onDelete: "set null" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    setting: text("setting").notNull(),
    difficulty: integer("difficulty").notNull().default(1),
    objective: text("objective").notNull(),
    roleplayPrompt: text("roleplay_prompt").notNull(),
    turns: jsonb("turns").$type<ScenarioTurn[]>().notNull().default([]),
    vocabFocus: jsonb("vocab_focus").$type<string[]>().notNull().default([]),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("scenarios_dialect_idx").on(t.dialectId)]
);

export const contrastPairs = pgTable(
  "contrast_pairs",
  {
    id: text("id").primaryKey(),
    concept: text("concept").notNull(),
    category: text("category").notNull(), // vocab | grammar | negation | question | false_friend
    shamiAr: text("shami_ar").notNull(),
    shamiPlain: text("shami_plain").notNull(),
    shamiTr: text("shami_tr").notNull(),
    algerianAr: text("algerian_ar").notNull(),
    algerianPlain: text("algerian_plain").notNull(),
    algerianTr: text("algerian_tr").notNull(),
    english: text("english").notNull(),
    german: text("german"),
    trapNote: text("trap_note").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("contrast_cat_idx").on(t.category)]
);

// ---------------------------------------------------------------------------
// Long-Horizon User Progress, FSRS & Diagnostics
// ---------------------------------------------------------------------------

export const userFsrsCards = pgTable(
  "user_fsrs_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    /** Nullable for non-lexeme drill/pattern/scenario cards; existing lexeme rows keep full FK integrity. */
    lexemeId: text("lexeme_id").references(() => lexemes.id, { onDelete: "cascade" }),
    /** Polymorphic card discriminator: lexeme | drill | pattern | scenario. Defaults to "lexeme" for legacy rows. */
    cardKind: text("card_kind").notNull().default("lexeme"),
    /** Canonical polymorphic key (bare lexemeId for legacy/lexeme rows, or <drill|pattern|scenario>:<subtype>:<refId>). */
    cardKey: text("card_key"),
    skill: text("skill").notNull(), // recognition | production | reading_plain | listening
    state: integer("state").notNull().default(0), // FSRS state 0=New,1=Learning,2=Review,3=Relearning
    dueAt: timestamp("due_at", { withTimezone: true }).defaultNow().notNull(),
    stability: real("stability").notNull().default(0),
    difficulty: real("difficulty").notNull().default(0),
    elapsedDays: integer("elapsed_days").notNull().default(0),
    scheduledDays: integer("scheduled_days").notNull().default(0),
    learningSteps: integer("learning_steps").notNull().default(0),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    lastReviewAt: timestamp("last_review_at", { withTimezone: true }),
    harakatStage: integer("harakat_stage").notNull().default(0), // 0 full, 1 partial, 2 plain
    correctStreak: integer("correct_streak").notNull().default(0),
    totalCorrect: integer("total_correct").notNull().default(0),
    totalWrong: integer("total_wrong").notNull().default(0),
    rawCard: jsonb("raw_card").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("fsrs_user_lexeme_skill_uidx").on(t.userId, t.lexemeId, t.skill),
    uniqueIndex("fsrs_user_dialect_card_key_skill_uidx").on(
      t.userId,
      t.dialectId,
      t.cardKey,
      t.skill
    ),
    index("fsrs_user_due_idx").on(t.userId, t.dialectId, t.dueAt),
    index("fsrs_user_state_idx").on(t.userId, t.dialectId, t.state),
    index("fsrs_user_dialect_kind_due_idx").on(t.userId, t.dialectId, t.cardKind, t.dueAt),
  ]
);

export const userSkillProgress = pgTable(
  "user_skill_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillId: text("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    stageCompleted: integer("stage_completed").notNull().default(0),
    bestAccuracy: real("best_accuracy").notNull().default(0),
    crownLevel: integer("crown_level").notNull().default(0),
    testedOut: boolean("tested_out").notNull().default(false),
    lastPracticedAt: timestamp("last_practiced_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("skill_prog_user_skill_uidx").on(t.userId, t.skillId),
    index("skill_prog_user_dialect_idx").on(t.userId, t.dialectId),
  ]
);

export const learningSessions = pgTable(
  "learning_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(),
    skillId: text("skill_id").references(() => skills.id, { onDelete: "set null" }),
    stageNumber: integer("stage_number"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    cardsSeen: integer("cards_seen").notNull().default(0),
    cardsCorrect: integer("cards_correct").notNull().default(0),
    accuracyPct: real("accuracy_pct").notNull().default(0),
    avgResponseMs: integer("avg_response_ms").notNull().default(0),
    wpm: real("wpm"),
    summary: jsonb("summary").$type<Record<string, unknown>>(),
  },
  (t) => [index("sessions_user_dialect_idx").on(t.userId, t.dialectId, t.startedAt)]
);

export const reviewLogs = pgTable(
  "review_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    cardId: uuid("card_id").references(() => userFsrsCards.id, { onDelete: "set null" }),
    /** Nullable for non-lexeme drill/pattern/scenario review logs; existing lexeme rows keep FK integrity. */
    lexemeId: text("lexeme_id").references(() => lexemes.id, { onDelete: "cascade" }),
    /** Polymorphic card discriminator: lexeme | drill | pattern | scenario. */
    cardKind: text("card_kind").notNull().default("lexeme"),
    /** Canonical polymorphic key matching `user_fsrs_cards.card_key`. */
    cardKey: text("card_key"),
    skill: text("skill").notNull(),
    exerciseType: text("exercise_type").notNull(),
    rating: integer("rating").notNull(),
    wasCorrect: boolean("was_correct").notNull(),
    userInput: text("user_input"),
    expected: text("expected"),
    responseMs: integer("response_ms").notNull().default(0),
    errorTag: text("error_tag"),
    fsrsLog: jsonb("fsrs_log").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("revlogs_user_dialect_time_idx").on(t.userId, t.dialectId, t.createdAt),
    index("revlogs_user_error_idx").on(t.userId, t.dialectId, t.errorTag),
    index("revlogs_user_dialect_card_key_idx").on(
      t.userId,
      t.dialectId,
      t.cardKey,
      t.createdAt
    ),
  ]
);

export const errorEvents = pgTable(
  "error_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    lexemeId: text("lexeme_id").references(() => lexemes.id, { onDelete: "set null" }),
    errorTag: text("error_tag").notNull(),
    userAnswer: text("user_answer").notNull(),
    expectedAnswer: text("expected_answer").notNull(),
    explanation: text("explanation").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("error_events_user_tag_idx").on(t.userId, t.dialectId, t.errorTag, t.createdAt),
    index("error_events_user_dialect_created_idx").on(t.userId, t.dialectId, t.createdAt),
  ]
);

export const dailyActivity = pgTable(
  "daily_activity",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    date: text("date").notNull(), // YYYY-MM-DD
    cardsReviewed: integer("cards_reviewed").notNull().default(0),
    newCardsLearned: integer("new_cards_learned").notNull().default(0),
    lessonsCompleted: integer("lessons_completed").notNull().default(0),
    minutesStudied: real("minutes_studied").notNull().default(0),
    correctCount: integer("correct_count").notNull().default(0),
    wrongCount: integer("wrong_count").notNull().default(0),
    aiTurns: integer("ai_turns").notNull().default(0),
  },
  (t) => [
    uniqueIndex("daily_activity_uidx").on(t.userId, t.dialectId, t.date),
    index("daily_activity_user_date_idx").on(t.userId, t.date),
  ]
);

// ---------------------------------------------------------------------------
// AI Cache, Quota Ledger & Roleplay Chats
// ---------------------------------------------------------------------------

export const aiCache = pgTable(
  "ai_cache",
  {
    cacheKey: text("cache_key").primaryKey(),
    model: text("model").notNull(),
    task: text("task").notNull(),
    dialectId: text("dialect_id"),
    responseJson: jsonb("response_json").$type<Record<string, unknown>>().notNull(),
    tokensUsed: integer("tokens_used").notNull().default(0),
    hits: integer("hits").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
  },
  (t) => [index("ai_cache_expires_at_idx").on(t.expiresAt)]
);

export const aiUsageLog = pgTable(
  "ai_usage_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    date: text("date").notNull(), // YYYY-MM-DD
    model: text("model").notNull(),
    task: text("task").notNull(),
    keySource: text("key_source").notNull().default("server"), // server | byok
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    cached: boolean("cached").notNull().default(false),
    latencyMs: integer("latency_ms").notNull().default(0),
    status: text("status").notNull().default("ok"), // ok | quota_blocked | error | reserved | config_error
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("ai_usage_date_model_idx").on(t.date, t.model),
    index("ai_usage_date_model_source_user_idx").on(t.date, t.model, t.keySource, t.userId),
    index("ai_usage_user_idx").on(t.userId),
  ]
);

/**
 * Optional per-user BYOK API keys, ALWAYS envelope-encrypted with AES-256-GCM
 * using SPEAQ_KEY_ENCRYPTION_SECRET. Plaintext keys are never stored in Postgres
 * and never returned by any GET endpoint.
 */
export const userAiKeys = pgTable("user_ai_keys", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  provider: text("provider").notNull().default("gemini"),
  encryptedKey: text("encrypted_key").notNull(),
  keyLast4: text("key_last4").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const aiChatSessions = pgTable(
  "ai_chat_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    scenarioId: text("scenario_id").references(() => scenarios.id, { onDelete: "set null" }),
    mode: text("mode").notNull().default("text"), // text | live | story
    title: text("title").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("chat_sessions_user_idx").on(t.userId, t.dialectId, t.updatedAt)]
);

export const aiChatMessages = pgTable(
  "ai_chat_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => aiChatSessions.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // user | assistant | system
    arabic: text("arabic"),
    arabicPlain: text("arabic_plain"),
    translit: text("translit"),
    english: text("english"),
    feedback: jsonb("feedback").$type<ChatFeedback | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("chat_messages_session_idx").on(t.sessionId, t.createdAt)]
);

// ---------------------------------------------------------------------------
// Morphology Drills, Graded Reading Passages & Adaptive Error Mastery
// ---------------------------------------------------------------------------

export type PassageLine = {
  speaker?: string;
  ar: string;
  plain: string;
  tr: string;
  en: string;
};

export type PassageQuestion = {
  id: string;
  promptEn: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export const morphologyDrills = pgTable(
  "morphology_drills",
  {
    id: text("id").primaryKey(),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    unitId: text("unit_id").references(() => units.id, { onDelete: "set null" }),
    skillId: text("skill_id").references(() => skills.id, { onDelete: "set null" }),
    drillKind: text("drill_kind").notNull(), // suffix_snap | negation_wrap | root_family | prefix_conjugate
    root: text("root"),
    promptEn: text("prompt_en").notNull(),
    /** @deprecated Legacy column retained to avoid destructive DROP COLUMN; use memoryTip instead. */
    germanTip: text("german_tip"),
    memoryTip: text("memory_tip"),
    stemAr: text("stem_ar").notNull(),
    morphemes: jsonb("morphemes").$type<string[]>().notNull(), // ordered parts to snap together e.g. ["مَا", "عَنْد-", "-ي", "ش"]
    distractors: jsonb("distractors").$type<string[]>().notNull().default([]),
    resultAr: text("result_ar").notNull(),
    resultPlain: text("result_plain").notNull(),
    resultTr: text("result_tr").notNull(),
    explanation: text("explanation").notNull(),
    errorTagTarget: text("error_tag_target"), // links drill directly to remedial bursts!
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    index("morph_dialect_idx").on(t.dialectId),
    index("morph_error_tag_idx").on(t.dialectId, t.errorTagTarget),
  ]
);

export const readingPassages = pgTable(
  "reading_passages",
  {
    id: text("id").primaryKey(),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    unitId: text("unit_id").references(() => units.id, { onDelete: "set null" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    format: text("format").notNull(), // dialogue | whatsapp | story | voice_note | menu_street
    cefrBand: text("cefr_band").notNull(),
    difficulty: integer("difficulty").notNull().default(1),
    culturalNote: text("cultural_note").notNull(),
    germanNote: text("german_note"),
    lines: jsonb("lines").$type<PassageLine[]>().notNull(),
    questions: jsonb("questions").$type<PassageQuestion[]>().notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("passages_dialect_idx").on(t.dialectId, t.difficulty)]
);

export const userErrorMastery = pgTable(
  "user_error_mastery",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    errorTag: text("error_tag").notNull(),
    totalMisses: integer("total_misses").notNull().default(0),
    recoveryStreak: integer("recovery_streak").notNull().default(0),
    distinctDaysCorrect: integer("distinct_days_correct").notNull().default(0),
    lastCorrectDate: text("last_correct_date"),
    productiveCorrectCount: integer("productive_correct_count").notNull().default(0),
    cured: boolean("cured").notNull().default(false),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("error_mastery_uidx").on(t.userId, t.dialectId, t.errorTag),
    index("error_mastery_user_dialect_idx").on(t.userId, t.dialectId),
  ]
);

export const userPassageProgress = pgTable(
  "user_passage_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    passageId: text("passage_id")
      .notNull()
      .references(() => readingPassages.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    bestScorePct: real("best_score_pct").notNull().default(0),
    completedPlain: boolean("completed_plain").notNull().default(false),
    readsCount: integer("reads_count").notNull().default(0),
    lastReadAt: timestamp("last_read_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("passage_prog_uidx").on(t.userId, t.passageId),
    index("passage_prog_user_dialect_idx").on(t.userId, t.dialectId),
  ]
);

// ---------------------------------------------------------------------------
// Permanent TTS Audio Cache (gemini-3.8-flash-lite-tts + flash fallback)
// ---------------------------------------------------------------------------

export const ttsAudioCache = pgTable(
  "tts_audio_cache",
  {
    cacheKey: text("cache_key").primaryKey(), // SHA-256 of dialect|voice|normalizedArabic
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    textArabic: text("text_arabic").notNull(),
    voiceName: text("voice_name").notNull(),
    modelUsed: text("model_used").notNull(),
    mimeType: text("mime_type").notNull().default("audio/wav"),
    audioBase64: text("audio_base64").notNull(),
    byteLength: integer("byte_length").notNull(),
    hits: integer("hits").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("tts_cache_dialect_idx").on(t.dialectId)]
);

// ---------------------------------------------------------------------------
// Voice Sessions (Gemini Live street chat transcripts & scorecards)
// ---------------------------------------------------------------------------

export const voiceSessions = pgTable(
  "voice_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dialectId: text("dialect_id")
      .notNull()
      .references(() => dialects.id, { onDelete: "cascade" }),
    unitId: text("unit_id").references(() => units.id, { onDelete: "set null" }),
    scenarioSlug: text("scenario_slug"),
    scenarioTitle: text("scenario_title").notNull().default("Free Street Chat"),
    mode: text("mode").notNull().default("boss"), // boss | sandbox | rescue
    durationSec: integer("duration_sec").notNull().default(0),
    transcriptJson: jsonb("transcript_json").$type<VoiceTranscriptEntry[]>().notNull().default([]),
    scorecardJson: jsonb("scorecard_json").$type<VoiceScorecard | null>(),
    fluencyScore: integer("fluency_score"),
    purityScore: integer("purity_score"),
    vocabReuseScore: integer("vocab_reuse_score"),
    savedVocabCount: integer("saved_vocab_count").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("voice_sessions_user_dialect_completed_idx").on(t.userId, t.dialectId, t.completedAt)]
);

// ---------------------------------------------------------------------------
// Privacy-First Learner Profiles & Social Following (#60)
// ---------------------------------------------------------------------------

export const userProfiles = pgTable(
  "user_profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    handle: text("handle").unique(),
    bio: text("bio"),
    isPublic: boolean("is_public").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("user_profiles_public_handle_idx").on(t.isPublic, t.handle),
    check(
      "user_profiles_handle_format_chk",
      sql`${t.handle} IS NULL OR ${t.handle} ~ '^[a-z0-9_]{3,24}$'`
    ),
    check("user_profiles_bio_length_chk", sql`${t.bio} IS NULL OR char_length(${t.bio}) <= 160`),
  ]
);

export const userFollows = pgTable(
  "user_follows",
  {
    followerId: uuid("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followingId: uuid("following_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followingId] }),
    index("user_follows_following_idx").on(t.followingId),
    index("user_follows_follower_idx").on(t.followerId),
    check("user_follows_no_self_follow_chk", sql`${t.followerId} <> ${t.followingId}`),
  ]
);

// ---------------------------------------------------------------------------
// Script Trainer Progress Sync
// ---------------------------------------------------------------------------

export const userScriptTrainerProgress = pgTable(
  "user_script_trainer_progress",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    scriptKey: text("script_key").notNull(),
    seenEntryIds: jsonb("seen_entry_ids").$type<string[]>().notNull().default([]),
    masteredEntryIds: jsonb("mastered_entry_ids").$type<string[]>().notNull().default([]),
    missedEntryIds: jsonb("missed_entry_ids").$type<string[]>().notNull().default([]),
    decodedWordIds: jsonb("decoded_word_ids").$type<string[]>().notNull().default([]),
    drillAttempts: integer("drill_attempts").notNull().default(0),
    drillCorrect: integer("drill_correct").notNull().default(0),
    lastStage: text("last_stage").notNull().default("learn"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.scriptKey] }),
    index("user_script_trainer_progress_user_idx").on(t.userId),
    check(
      "user_script_trainer_progress_script_key_chk",
      sql`${t.scriptKey} ~ '^[a-z0-9_-]{1,32}$'`
    ),
    check(
      "user_script_trainer_progress_stage_chk",
      sql`${t.lastStage} IN ('learn', 'forms', 'drill', 'decode')`
    ),
    check(
      "user_script_trainer_progress_drill_counts_chk",
      sql`${t.drillAttempts} >= 0 AND ${t.drillCorrect} >= 0 AND ${t.drillCorrect} <= ${t.drillAttempts}`
    ),
  ]
);

// ---------------------------------------------------------------------------
// Nateq Sync Bridge Log
// ---------------------------------------------------------------------------

export const nateqSyncLog = pgTable(
  "nateq_sync_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    direction: text("direction").notNull(), // import | export
    entriesProcessed: integer("entries_processed").notNull().default(0),
    entriesMatched: integer("entries_matched").notNull().default(0),
    entriesSeeded: integer("entries_seeded").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("nateq_sync_user_idx").on(t.userId, t.createdAt)]
);

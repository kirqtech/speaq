import { GoogleGenAI, Modality, Type } from "@google/genai";
import { z } from "zod";
import { getDiagnosticsForTrack, getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import type { ChatFeedback, VoiceScorecard } from "@/db/schema";
import {
  ALLOWED_GEMINI_MODELS,
  finalizeQuotaSlot,
  logAiUsage,
  makeCacheKey,
  readAiCache,
  refundQuotaSlot,
  reserveQuotaSlot,
  writeAiCache,
  type AiUsageKeySource,
} from "./models";

const roleplayReplySchema = z.object({
  arabic: z.string(),
  arabicPlain: z.string(),
  translit: z.string(),
  english: z.string(),
  feedback: z.object({
    naturalnessScore: z.number().optional(),
    corrections: z
      .array(
        z.object({
          original: z.string(),
          better: z.string(),
          reason: z.string(),
        })
      )
      .optional(),
    fushaLeaks: z.array(z.string()).optional(),
    dialectLeaks: z.array(z.string()).optional(),
    saveableVocab: z
      .array(
        z.object({
          ar: z.string(),
          plain: z.string(),
          tr: z.string(),
          en: z.string(),
        })
      )
      .optional(),
  }),
});

const generatedStorySchema = z.object({
  title: z.string(),
  lines: z
    .array(
      z.object({
        speaker: z.string(),
        ar: z.string(),
        plain: z.string(),
        tr: z.string(),
        en: z.string(),
      })
    )
    .min(1),
  keyNotes: z.array(z.string()),
  question: z.object({
    promptEn: z.string(),
    answerEn: z.string(),
  }),
});

const deepExplanationSchema = z.object({
  ruleTitle: z.string(),
  whyWrong: z.string(),
  germanAnalogy: z.string().optional().default(""),
  memoryHook: z.string(),
  contrastPair: z.object({
    wrong: z.string(),
    right: z.string(),
    gloss: z.string(),
  }),
});

const adaptiveLessonSchema = z.object({
  title: z.string(),
  coachNote: z.string(),
  drills: z
    .array(
      z.object({
        englishPrompt: z.string(),
        germanHint: z.string().optional().default(""),
        expectedArabic: z.string(),
        expectedPlain: z.string(),
        expectedTranslit: z.string(),
        grammarNote: z.string(),
        tiles: z.array(z.string()).min(1),
        distractors: z.array(z.string()),
      })
    )
    .min(1),
});

const scoreSchema = z
  .number()
  .finite()
  .transform((n) => Math.max(0, Math.min(100, Math.round(n))));

const voiceCallScorecardSchema = z.object({
  summary: z.string().min(1),
  fluencyScore: scoreSchema,
  purityScore: scoreSchema,
  vocabReuseScore: scoreSchema,
  strengths: z.array(z.string()).transform((arr) => arr.slice(0, 4)),
  fixes: z
    .array(
      z.object({
        said: z.string(),
        better: z.string(),
        why: z.string(),
        errorTag: z.string().optional(),
      })
    )
    .transform((arr) => arr.slice(0, 5)),
  leaks: z
    .array(
      z.object({
        token: z.string(),
        kind: z.enum(["fusha", "other_dialect"]),
        suggestion: z.string(),
      })
    )
    .transform((arr) => arr.slice(0, 6)),
  saveableVocab: z
    .array(
      z.object({
        ar: z.string(),
        plain: z.string(),
        tr: z.string(),
        en: z.string(),
      })
    )
    .transform((arr) => arr.slice(0, 5)),
});

export type LiveRegisterMode = "street" | "polite" | "natural";
export type LivePace = "slow" | "natural" | "brisk";

export interface LiveBossPromptParams {
  dialectId: TrackId;
  unitTitle?: string | null;
  unitGoal?: string | null;
  targetWords?: string[];
  knownWords?: string[];
  knownWordsCount?: number;
  activeErrorTags?: string[];
  mode?: "boss" | "scenario" | "free";
  scenarioContext: string;
  registerMode?: LiveRegisterMode;
  pace?: LivePace;
}

export function buildLiveBossSystemPrompt(params: LiveBossPromptParams): string {
  const pack = getPackForTrack(params.dialectId);
  const meta = getTrackMeta(params.dialectId);
  const dialectLabel = meta.prompts.liveLabel;
  const elicitationHints =
    meta.prompts.errorTagElicitationHints ??
    getDiagnosticsForTrack(params.dialectId).errorTagElicitationHints ??
    {};

  const knownCount =
    typeof params.knownWordsCount === "number"
      ? params.knownWordsCount
      : (params.knownWords?.length ?? 0);
  const isBeginnerCaller = knownCount < 15;

  const registerGuide = pack.features.hasDialectContrast
    ? params.registerMode === "street"
      ? "REGISTER: Relaxed, friendly street-level speech with a peer — natural contractions, warmth, zero stiffness, ZERO Fusha."
      : params.registerMode === "polite"
        ? "REGISTER: Warm, polite everyday spoken dialect (like speaking to a shopkeeper, elder, or new acquaintance) — still 100% spoken dialect with ZERO Fusha."
        : "REGISTER: Balanced everyday spoken dialect — natural, warm, and unforced, ZERO Fusha."
    : params.registerMode === "street"
      ? `REGISTER: Relaxed, friendly everyday spoken ${meta.shortName} with a peer — natural contractions, warmth, zero textbook stiffness.`
      : params.registerMode === "polite"
        ? `REGISTER: Warm, polite everyday spoken ${meta.shortName} (like speaking to a shopkeeper, elder, or new acquaintance) — natural and unforced.`
        : `REGISTER: Balanced everyday spoken ${meta.shortName} — natural, warm, and unforced.`;

  const paceGuide = isBeginnerCaller
    ? "BEGINNER RAMP: This caller is very new (< 15 known words). Speak slowly and warmly in ultra-short 3-5 word turns, and add a tiny 1-clause English framing or reassurance when introducing anything unfamiliar."
    : params.pace === "brisk"
      ? "PACE: Lively natural native rhythm with smooth contractions. Still keep turns short (1-2 spoken sentences)."
      : params.pace === "natural"
        ? "PACE: Relaxed everyday conversational speed with clear enunciation. Keep turns to 1-2 short spoken sentences."
        : "PACE: Slow, calm, clearly articulated A1-A2 learner pace with gentle pauses. Keep turns to 1 short spoken sentence.";

  const cleanedTargets = Array.from(
    new Set((params.targetWords ?? []).map((w) => w.trim()).filter(Boolean))
  ).slice(0, 12);

  const cleanedKnown = Array.from(
    new Set((params.knownWords ?? []).map((w) => w.trim()).filter(Boolean))
  ).slice(0, 45);

  const errorCues = Array.from(
    new Set((params.activeErrorTags ?? []).map((t) => t.trim()).filter(Boolean))
  )
    .slice(0, 3)
    .map((tag) => {
      const cue =
        elicitationHints[tag] ??
        `Create a natural conversational opening for the learner to practice the pattern "${tag}".`;
      return `- [${tag}] ${cue}`;
    });

  const liveRoleRule = pack.features.hasDialectContrast
    ? `LIVE VOICE ${params.mode === "boss" ? "BOSS CALL " : ""}RULES: You are speaking LIVE in ${dialectLabel}. Stay 100% in natural spoken dialect with ZERO Fusha (MSA) bleed and zero cross-dialect bleed.`
    : `LIVE VOICE ${params.mode === "boss" ? "BOSS CALL " : ""}RULES: You are speaking LIVE in ${dialectLabel}. Stay 100% in natural spoken ${meta.shortName} without stiff textbook phrasing.`;

  const rescueRule = pack.features.hasDialectContrast
    ? "ENGLISH RESCUE: If the learner asks for help in English, says 'rescue' or 'what does that mean', or sounds stuck, give ONE crisp English hint/translation (max 1 sentence) and smoothly resume the roleplay in natural spoken dialect."
    : `ENGLISH RESCUE: If the learner asks for help in English, says 'rescue' or 'what does that mean', or sounds stuck, give ONE crisp English hint/translation (max 1 sentence) and smoothly resume the roleplay in natural ${meta.shortName}.`;

  const livePersona =
    meta.prompts.livePersonaPrompt?.() ?? dialectPersonaPrompt(params.dialectId);

  const sections = [
    livePersona,
    liveRoleRule,
    "SPOKEN OUTPUT ONLY: Reply like a real person on a phone call — speak each sentence ONCE with natural spoken wording only. NEVER emit <LMDX> or </LMDX> or any XML/HTML/control tags, markdown headings (#, ##, or ###), bold/italic markers (** or __), bullet lists, emojis, coaching cards, grammar notes, transliteration, Latin phonetic echoes, JSON, or meta-commentary in either your audio or transcription output. Never repeat the same sentence twice or append an English/Latin gloss unless the learner explicitly asks for rescue.",
    registerGuide,
    paceGuide,
    `SCENARIO: ${params.scenarioContext}`,
  ];

  if (params.unitTitle || params.unitGoal) {
    sections.push(
      `UNIT MISSION: ${[params.unitTitle, params.unitGoal ? `Goal: ${params.unitGoal}` : ""].filter(Boolean).join(" — ")}`
    );
  }

  if (cleanedTargets.length > 0) {
    sections.push(
      params.mode === "boss"
        ? `BOSS CALL TARGET LEXEMES (elicit naturally — invite the learner to say/use these): ${cleanedTargets.join(", ")}.`
        : `HELPFUL UNIT TARGETS (weave in lightly when natural): ${cleanedTargets.join(", ")}.`
    );
  }

  if (cleanedKnown.length > 0) {
    sections.push(
      `COMPREHENSIBLE i+1 VOCABULARY: Anchor most of your speech in words the learner has already seen (${cleanedKnown.join(", ")}). Introduce at most 1 new word or chunk per turn with obvious context.`
    );
  } else {
    sections.push(
      "COMPREHENSIBLE i+1 VOCABULARY: Use core high-frequency A1-A2 everyday words only and introduce at most 1 new word per turn with clear context."
    );
  }

  if (errorCues.length > 0) {
    sections.push(
      [
        "QUIET TARGET CHECKS (do NOT lecture or interrupt the flow — weave natural prompts into the conversation):",
        ...errorCues,
      ].join("\n")
    );
  }

  sections.push(rescueRule);

  return sections.join("\n\n");
}

function parseStructuredJson<T>(rawText: string | undefined, schema: z.ZodType<T>, label: string): T {
  let raw: unknown;
  try {
    raw = JSON.parse(rawText ?? "{}");
  } catch (err) {
    throw new Error(`Invalid JSON from ${label}: ${err instanceof Error ? err.message : "parse error"}`);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Schema validation failed for ${label}: ${parsed.error.message}`);
  }
  return parsed.data;
}

import { BYOK_REQUIRED_MESSAGE } from "./byok";

function getClient(apiVersion?: string, apiKeyOverride?: string | null): GoogleGenAI {
  const apiKey = apiKeyOverride?.trim();
  if (!apiKey) {
    throw new Error(BYOK_REQUIRED_MESSAGE);
  }
  return new GoogleGenAI(
    apiVersion ? { apiKey, httpOptions: { apiVersion } } : { apiKey }
  );
}

/**
 * Lightweight zero-token key validation against an allowlisted model using
 * `models.get`. Never logs or echoes the key back to callers.
 */
export async function testGeminiApiKey(apiKey: string): Promise<{
  ok: boolean;
  model: string;
  latencyMs: number;
  rateLimited?: boolean;
  error?: string;
}> {
  const model = ALLOWED_GEMINI_MODELS.FLASH_LITE;
  const start = Date.now();
  try {
    const ai = new GoogleGenAI({ apiKey });
    await ai.models.get({ model });
    return { ok: true, model, latencyMs: Date.now() - start };
  } catch (err) {
    const latencyMs = Date.now() - start;
    const status =
      err && typeof err === "object" ? Number((err as { status?: unknown }).status ?? 0) : 0;
    const msg =
      err && typeof err === "object" ? String((err as { message?: unknown }).message ?? "") : "";
    if (status === 429 || /429|RESOURCE_EXHAUSTED|rate[- ]?limit/i.test(msg)) {
      return {
        ok: true,
        rateLimited: true,
        model,
        latencyMs,
        error: "Key is valid, though temporarily rate-limited by Google AI Studio.",
      };
    }
    if (status === 400 || status === 401 || status === 403 || /API_KEY_INVALID|invalid api key|permission/i.test(msg)) {
      return {
        ok: false,
        model,
        latencyMs,
        error: "Google AI Studio rejected this API key. Double-check it at aistudio.google.com/apikey.",
      };
    }
    return {
      ok: false,
      model,
      latencyMs,
      error: "Could not reach Google AI Studio to verify the key.",
    };
  }
}

export function dialectPersonaPrompt(dialectId: TrackId, showGermanHints = false): string {
  return getTrackMeta(dialectId).prompts.personaSystemPrompt(showGermanHints);
}

export type RoleplayReply = {
  arabic: string;
  arabicPlain: string;
  translit: string;
  english: string;
  feedback: ChatFeedback;
  cached: boolean;
  quotaBlocked?: boolean;
  configError?: boolean;
  notice?: string;
};

export async function generateRoleplayTurn(params: {
  userId: string;
  dialectId: TrackId;
  scenarioContext: string;
  history: Array<{ role: "user" | "assistant"; text: string }>;
  userMessage: string;
  unitTitle?: string | null;
  knownWords?: string[];
  activeErrorTags?: string[];
  showGermanHints?: boolean;
  apiKey?: string | null;
  keySource?: AiUsageKeySource;
}): Promise<RoleplayReply> {
  const model = ALLOWED_GEMINI_MODELS.FLASH_LITE;
  const keySource: AiUsageKeySource = params.keySource ?? "byok";
  const cacheKey = makeCacheKey(model, "roleplay", params.dialectId, {
    scenarioContext: params.scenarioContext,
    unitTitle: params.unitTitle ?? "",
    knownCount: Math.floor((params.knownWords?.length ?? 0) / 10),
    activeErrorTags: [...(params.activeErrorTags ?? [])].sort().slice(0, 3),
    tail: params.history.slice(-4),
    userMessage: params.userMessage.trim(),
  });

  const cached = await readAiCache<Omit<RoleplayReply, "cached">>(cacheKey);
  if (cached) {
    await logAiUsage({ userId: params.userId, model, task: "roleplay", keySource, cached: true, status: "ok" });
    return { ...cached, cached: true };
  }

  const slot = await reserveQuotaSlot({ model, task: "roleplay", userId: params.userId, keySource });
  if (!slot.allowed) {
    return {
      arabic: "",
      arabicPlain: "",
      translit: "",
      english: "",
      feedback: {},
      cached: false,
      quotaBlocked: !slot.configError,
      configError: Boolean(slot.configError),
      notice: slot.reason ?? "Daily AI Studio quota reached. Deterministic practice remains unlimited.",
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient(undefined, params.apiKey);
  } catch (err) {
    await refundQuotaSlot(slot.slotId, "config_error");
    throw err;
  }

  const start = Date.now();
  try {
    const historyBlock = params.history
      .slice(-8)
      .map((m) => `${m.role === "user" ? "Learner" : "Partner"}: ${m.text}`)
      .join("\n");

    const meta = getTrackMeta(params.dialectId);
    const pack = getPackForTrack(params.dialectId);
    const prompt = [
      `Scenario: ${params.scenarioContext}`,
      params.unitTitle ? `Current learner unit: ${params.unitTitle}` : "",
      params.knownWords?.length
        ? `Words learner has already seen (favor these for i+1 comprehension): ${params.knownWords.slice(0, 45).join(", ")}`
        : "",
      params.activeErrorTags?.length
        ? `Active weak spots to gently elicit or coach on (do not lecture): ${params.activeErrorTags.slice(0, 3).join(", ")}`
        : "",
      historyBlock ? `Recent turns:\n${historyBlock}` : "",
      `Learner just wrote: ${params.userMessage}`,
      "Reply naturally in character as the partner AND give concise coaching feedback on the learner's message.",
      pack.features.hasHarakatFading
        ? "Only add saveableVocab items that are genuinely useful A1 spoken dialect words/chunks (max 3)."
        : `Only add saveableVocab items that are genuinely useful A1 spoken ${meta.shortName} words/chunks (max 3), putting the ${meta.shortName} phrase in both \`ar\` and \`plain\`, and ${pack.features.hasTranslitMode ? "streamlined Latin transliteration" : "the target text or pronunciation note"} in \`tr\`.`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const res = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: dialectPersonaPrompt(params.dialectId, params.showGermanHints),
        temperature: 0.55,
        maxOutputTokens: 700,
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            arabic: { type: Type.STRING },
            arabicPlain: { type: Type.STRING },
            translit: { type: Type.STRING },
            english: { type: Type.STRING },
            feedback: {
              type: Type.OBJECT,
              properties: {
                naturalnessScore: { type: Type.NUMBER },
                corrections: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      original: { type: Type.STRING },
                      better: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                    required: ["original", "better", "reason"],
                  },
                },
                fushaLeaks: { type: Type.ARRAY, items: { type: Type.STRING } },
                dialectLeaks: { type: Type.ARRAY, items: { type: Type.STRING } },
                saveableVocab: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      ar: { type: Type.STRING },
                      plain: { type: Type.STRING },
                      tr: { type: Type.STRING },
                      en: { type: Type.STRING },
                    },
                    required: ["ar", "plain", "tr", "en"],
                  },
                },
              },
            },
          },
          required: ["arabic", "arabicPlain", "translit", "english", "feedback"],
        },
      },
    });

    const parsed = parseStructuredJson(res.text, roleplayReplySchema, "roleplay");
    const usage = res.usageMetadata;
    const inTok = Number(usage?.promptTokenCount ?? 0);
    const outTok = Number(usage?.candidatesTokenCount ?? 0);

    await writeAiCache({
      cacheKey,
      model,
      task: "roleplay",
      dialectId: params.dialectId,
      responseJson: parsed as Record<string, unknown>,
      tokensUsed: inTok + outTok,
      ttlDays: 14,
    });
    await finalizeQuotaSlot(slot.slotId, {
      status: "ok",
      inputTokens: inTok,
      outputTokens: outTok,
      latencyMs: Date.now() - start,
    });

    return { ...parsed, cached: false };
  } catch (err) {
    await finalizeQuotaSlot(slot.slotId, {
      status: "error",
      latencyMs: Date.now() - start,
    });
    throw err;
  }
}

export type DecisionGradeResult = {
  verdict: "correct" | "almost" | "wrong" | "fusha_leak" | "dialect_leak";
  confidence: number;
  cached: boolean;
  quotaBlocked?: boolean;
  error?: boolean;
};

/**
 * Uses gemini-decision-2 ONLY as a cheap, structured judge when deterministic matching
 * did not accept a learner's free-form reply.
 */
export async function judgeAnswerWithDecisionModel(params: {
  userId: string;
  dialectId: TrackId;
  promptEn: string;
  expectedArabic: string;
  userAnswer: string;
  apiKey?: string | null;
  keySource?: AiUsageKeySource;
}): Promise<DecisionGradeResult> {
  const model = ALLOWED_GEMINI_MODELS.DECISION;
  const keySource: AiUsageKeySource = params.keySource ?? "byok";
  const cacheKey = makeCacheKey(model, "grade_answer", params.dialectId, {
    promptEn: params.promptEn,
    expectedArabic: params.expectedArabic,
    userAnswer: params.userAnswer.trim().toLowerCase(),
  });

  const cached = await readAiCache<{ verdict: DecisionGradeResult["verdict"]; confidence: number }>(
    cacheKey
  );
  if (cached) {
    await logAiUsage({ userId: params.userId, model, task: "grade_answer", keySource, cached: true, status: "ok" });
    return { ...cached, cached: true };
  }

  const slot = await reserveQuotaSlot({ model, task: "grade_answer", userId: params.userId, keySource });
  if (!slot.allowed) {
    return { verdict: "wrong", confidence: 0, cached: false, quotaBlocked: true };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient("v1beta", params.apiKey);
  } catch {
    await refundQuotaSlot(slot.slotId, "config_error");
    return { verdict: "wrong", confidence: 0, cached: false, error: true };
  }

  const start = Date.now();
  try {
    const promptMeta = getTrackMeta(params.dialectId).prompts;
    const targetDialect = promptMeta.judgeLabel;
    const judgeSpec = promptMeta.judgeCriteria(params.promptEn);

    const response = await ai.decisions.create({
      api_version: "v1beta",
      model,
      input: [
        `Target dialect: ${targetDialect}`,
        `Meaning prompt: ${params.promptEn}`,
        `Reference answer: ${params.expectedArabic}`,
        `Learner answer: ${params.userAnswer}`,
      ].join("\n"),
      questions: {
        verdict: {
          type: "choice",
          instructions: judgeSpec.instructions,
          criteria: judgeSpec.criteria,
        },
      },
    });

    const ans = response.answers?.verdict as { choice?: string; confidence?: number } | undefined;
    const rawChoice = ans?.choice ?? "wrong";
    const allowed: DecisionGradeResult["verdict"][] = [
      "correct",
      "almost",
      "wrong",
      "fusha_leak",
      "dialect_leak",
    ];
    const verdict = allowed.includes(rawChoice as DecisionGradeResult["verdict"])
      ? (rawChoice as DecisionGradeResult["verdict"])
      : "wrong";
    const confidence = Number(ans?.confidence ?? 0.5);

    const inTok = Number(response.usage?.total_input_tokens ?? 0);
    const outTok = Number(response.usage?.total_output_tokens ?? 0);
    const totalTok = Number(response.usage?.total_tokens ?? inTok + outTok);

    const payload = { verdict, confidence };
    await writeAiCache({
      cacheKey,
      model,
      task: "grade_answer",
      dialectId: params.dialectId,
      responseJson: payload,
      tokensUsed: totalTok,
      ttlDays: 30,
    });
    await finalizeQuotaSlot(slot.slotId, {
      status: "ok",
      inputTokens: inTok,
      outputTokens: outTok,
      latencyMs: Date.now() - start,
    });

    return { ...payload, cached: false };
  } catch (err) {
    console.error("judgeAnswerWithDecisionModel failed:", err);
    await finalizeQuotaSlot(slot.slotId, {
      status: "error",
      latencyMs: Date.now() - start,
    });
    return { verdict: "wrong", confidence: 0, cached: false, error: true };
  }
}

export type GeneratedStory = {
  title: string;
  lines: Array<{
    speaker: string;
    ar: string;
    plain: string;
    tr: string;
    en: string;
  }>;
  keyNotes: string[];
  question: {
    promptEn: string;
    answerEn: string;
  };
  cached: boolean;
  quotaBlocked?: boolean;
  configError?: boolean;
  notice?: string;
};

/**
 * Generates an i+1 micro-story strictly built around the learner's known words + target words.
 */
export async function generateMiniStory(params: {
  userId: string;
  dialectId: TrackId;
  knownWords: string[];
  targetWords: string[];
  topic: string;
  unitTitle?: string | null;
  activeErrorTags?: string[];
  showGermanHints?: boolean;
  apiKey?: string | null;
  keySource?: AiUsageKeySource;
}): Promise<GeneratedStory> {
  const model = ALLOWED_GEMINI_MODELS.FLASH_LITE;
  const keySource: AiUsageKeySource = params.keySource ?? "byok";
  const cacheKey = makeCacheKey(model, "story", params.dialectId, {
    topic: params.topic,
    unitTitle: params.unitTitle ?? "",
    targets: [...params.targetWords].sort().slice(0, 5),
    knownBucket: Math.floor(params.knownWords.length / 10),
    knownSample: [...params.knownWords].sort().slice(0, 12),
    activeErrorTags: [...(params.activeErrorTags ?? [])].sort().slice(0, 3),
  });

  const cached = await readAiCache<Omit<GeneratedStory, "cached">>(cacheKey);
  if (cached) {
    await logAiUsage({ userId: params.userId, model, task: "story", keySource, cached: true, status: "ok" });
    return { ...cached, cached: true };
  }

  const slot = await reserveQuotaSlot({ model, task: "story", userId: params.userId, keySource });
  if (!slot.allowed) {
    return {
      title: "",
      lines: [],
      keyNotes: [],
      question: { promptEn: "", answerEn: "" },
      cached: false,
      quotaBlocked: !slot.configError,
      configError: Boolean(slot.configError),
      notice: slot.reason ?? "Daily Flash-Lite quota reached.",
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient(undefined, params.apiKey);
  } catch (err) {
    await refundQuotaSlot(slot.slotId, "config_error");
    throw err;
  }

  const start = Date.now();
  try {
    const pack = getPackForTrack(params.dialectId);
    const meta = getTrackMeta(params.dialectId);
    const prompt = [
      `Write a natural 6-line everyday mini-dialogue about: "${params.topic}".`,
      params.unitTitle ? `Current learner unit: ${params.unitTitle}.` : "",
      `Target words to weave in naturally: ${params.targetWords.join(", ")}.`,
      params.activeErrorTags?.length
        ? `Learner weak spots to gently model in the dialogue: ${params.activeErrorTags.slice(0, 3).join(", ")}.`
        : "",
      params.knownWords.length
        ? `Prefer words the learner already knows: ${params.knownWords.slice(0, 45).join(", ")}.`
        : "",
      pack.features.hasHarakatFading
        ? "Keep sentences short, authentic A1 spoken dialect, with full harakat on `ar` and unvoweled `plain`."
        : pack.features.hasTranslitMode
          ? `Keep sentences short, authentic A1 spoken ${meta.shortName}, with native script in \`ar\` and \`plain\`, and Latin transliteration in \`tr\`.`
          : `Keep sentences short, authentic A1 spoken ${meta.shortName}, putting the ${meta.shortName} sentence in \`ar\`, \`plain\`, and \`tr\`.`,
    ]
      .filter(Boolean)
      .join("\n");

    const res = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: dialectPersonaPrompt(params.dialectId, params.showGermanHints),
        temperature: 0.6,
        maxOutputTokens: 900,
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            lines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  speaker: { type: Type.STRING },
                  ar: { type: Type.STRING },
                  plain: { type: Type.STRING },
                  tr: { type: Type.STRING },
                  en: { type: Type.STRING },
                },
                required: ["speaker", "ar", "plain", "tr", "en"],
              },
            },
            keyNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
            question: {
              type: Type.OBJECT,
              properties: {
                promptEn: { type: Type.STRING },
                answerEn: { type: Type.STRING },
              },
              required: ["promptEn", "answerEn"],
            },
          },
          required: ["title", "lines", "keyNotes", "question"],
        },
      },
    });

    const parsed = parseStructuredJson(res.text, generatedStorySchema, "story");
    const inTok = Number(res.usageMetadata?.promptTokenCount ?? 0);
    const outTok = Number(res.usageMetadata?.candidatesTokenCount ?? 0);

    await writeAiCache({
      cacheKey,
      model,
      task: "story",
      dialectId: params.dialectId,
      responseJson: parsed as Record<string, unknown>,
      tokensUsed: inTok + outTok,
      ttlDays: 30,
    });
    await finalizeQuotaSlot(slot.slotId, {
      status: "ok",
      inputTokens: inTok,
      outputTokens: outTok,
      latencyMs: Date.now() - start,
    });

    return { ...parsed, cached: false };
  } catch (err) {
    await finalizeQuotaSlot(slot.slotId, {
      status: "error",
      latencyMs: Date.now() - start,
    });
    throw err;
  }
}

/**
 * Issues a single-use ephemeral token locked to gemini-4-live so the browser can
 * open a direct bidirectional voice roleplay session without exposing GEMINI_API_KEY.
 * Live Voice has no daily quota guard; only logs usage for observability.
 */
export async function createLiveVoiceToken(params: {
  userId: string;
  dialectId: TrackId;
  scenarioContext: string;
  showGermanHints?: boolean;
  unitTitle?: string | null;
  unitGoal?: string | null;
  targetWords?: string[];
  knownWords?: string[];
  knownWordsCount?: number;
  activeErrorTags?: string[];
  mode?: "boss" | "scenario" | "free";
  registerMode?: LiveRegisterMode;
  pace?: LivePace;
  apiKey?: string | null;
  keySource?: AiUsageKeySource;
}): Promise<{
  token?: string;
  model: string;
  expiresAt?: string;
  configError?: boolean;
  notice?: string;
}> {
  const model = ALLOWED_GEMINI_MODELS.LIVE;
  const effectiveKey = params.apiKey?.trim();
  const keySource: AiUsageKeySource | "none" = params.keySource ?? (effectiveKey ? "byok" : "none");
  if (!effectiveKey || keySource !== "byok") {
    return {
      model,
      configError: true,
      notice: BYOK_REQUIRED_MESSAGE,
    };
  }

  const start = Date.now();
  try {
    const ai = getClient("v1alpha", effectiveKey);
    const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();

    const systemInstruction = buildLiveBossSystemPrompt({
      dialectId: params.dialectId,
      unitTitle: params.unitTitle,
      unitGoal: params.unitGoal,
      targetWords: params.targetWords,
      knownWords: params.knownWords,
      knownWordsCount: params.knownWordsCount,
      activeErrorTags: params.activeErrorTags,
      mode: params.mode,
      scenarioContext: params.scenarioContext,
      registerMode: params.registerMode,
      pace: params.pace,
    });

    const authToken = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        liveConnectConstraints: {
          model: `models/${model}`,
          config: {
            responseModalities: [Modality.AUDIO],
            outputAudioTranscription: {},
            inputAudioTranscription: {},
            systemInstruction: { parts: [{ text: systemInstruction }] },
          },
        },
        lockAdditionalFields: [],
      },
    });

    if (!authToken.name) {
      throw new Error("Google AI Studio returned an empty Live Voice token.");
    }

    await logAiUsage({
      userId: params.userId,
      model,
      task: "live_token",
      keySource,
      latencyMs: Date.now() - start,
      status: "ok",
    });

    return { token: authToken.name, model, expiresAt: expireTime };
  } catch (err) {
    await logAiUsage({
      userId: params.userId,
      model,
      task: "live_token",
      keySource,
      latencyMs: Date.now() - start,
      status: "error",
    });
    throw err;
  }
}

export type VoiceDebriefTranscriptTurn = {
  role: "user" | "assistant";
  text: string;
};

export type VoiceCallScorecard = VoiceScorecard;

export type VoiceCallDebriefResult = {
  scorecard: VoiceCallScorecard;
  cached: boolean;
  quotaBlocked?: boolean;
  configError?: boolean;
  notice?: string;
};

export function buildFallbackVoiceScorecard(params: {
  dialectId: TrackId;
  transcript: VoiceDebriefTranscriptTurn[];
  targetWords?: string[];
  reason?: string;
}): VoiceCallScorecard {
  const pack = getPackForTrack(params.dialectId);
  const strip = (s: string) =>
    pack.scriptAdapter.stripDiacritics(s).toLowerCase().replace(/\s+/g, " ").trim();
  const userTurns = params.transcript.filter((t) => t.role === "user");
  const userText = userTurns.map((t) => t.text).join(" ");
  const normUserText = strip(userText);
  const wordCount = userText.trim() ? userText.trim().split(/\s+/).length : 0;
  const targets = (params.targetWords ?? []).map((t) => t.trim()).filter(Boolean);
  const matchedTargets = targets.filter((t) => {
    const nt = strip(t);
    return nt.length > 0 && normUserText.includes(nt);
  });
  const vocabReuseScore =
    targets.length > 0
      ? Math.min(100, Math.round((matchedTargets.length / targets.length) * 100))
      : Math.min(80, userTurns.length * 15);
  const fluencyScore = Math.min(85, Math.max(25, userTurns.length * 14 + Math.min(25, wordCount)));

  const dialectName = getTrackMeta(params.dialectId).prompts.displayLabel;
  return {
    summary: `Call saved (${userTurns.length} speaking turn${userTurns.length === 1 ? "" : "s"}, ~${wordCount} words in ${dialectName}). ${params.reason ?? "Detailed AI coaching is temporarily unavailable — review your transcript and save new chunks below."}`,
    fluencyScore,
    purityScore: 70,
    vocabReuseScore,
    strengths:
      userTurns.length > 0
        ? [`Completed ${userTurns.length} live spoken turn${userTurns.length === 1 ? "" : "s"} in ${dialectName}.`]
        : ["Started a live voice session."],
    fixes: [],
    leaks: [],
    saveableVocab: [],
  };
}

/**
 * Generates a structured post-call coaching scorecard from a live voice transcript
 * using gemini-3.5-flash-lite with atomic quota reservation, caching, and graceful
 * fallback when GEMINI_API_KEY is unset or daily Flash-Lite quota is exhausted.
 */
export async function generateVoiceCallDebrief(params: {
  userId: string;
  dialectId: TrackId;
  unitTitle?: string | null;
  scenarioTitle?: string | null;
  targetWords?: string[];
  activeErrorTags?: string[];
  transcript: VoiceDebriefTranscriptTurn[];
  apiKey?: string | null;
  keySource?: AiUsageKeySource | "none";
}): Promise<VoiceCallDebriefResult> {
  const model = ALLOWED_GEMINI_MODELS.FLASH_LITE;
  const keySource: AiUsageKeySource | "none" =
    params.keySource ?? (params.apiKey?.trim() ? "byok" : "none");
  const trimmedTranscript = params.transcript
    .slice(-80)
    .map((t) => ({ role: t.role, text: t.text.trim().slice(0, 500) }))
    .filter((t) => t.text.length > 0);

  if (keySource !== "byok" || !params.apiKey?.trim()) {
    return {
      scorecard: buildFallbackVoiceScorecard({
        dialectId: params.dialectId,
        transcript: trimmedTranscript,
        targetWords: params.targetWords,
        reason: BYOK_REQUIRED_MESSAGE,
      }),
      cached: false,
      configError: true,
      notice: BYOK_REQUIRED_MESSAGE,
    };
  }

  const cacheKey = makeCacheKey(model, "voice_debrief", params.dialectId, {
    unitTitle: params.unitTitle ?? "",
    scenarioTitle: params.scenarioTitle ?? "",
    targetWords: [...(params.targetWords ?? [])].sort().slice(0, 12),
    transcript: trimmedTranscript,
  });

  const cached = await readAiCache<VoiceCallScorecard>(cacheKey);
  if (cached) {
    const valid = voiceCallScorecardSchema.safeParse(cached);
    if (valid.success) {
      await logAiUsage({
        userId: params.userId,
        model,
        task: "voice_debrief",
        keySource,
        cached: true,
        status: "ok",
      });
      return { scorecard: valid.data, cached: true };
    }
  }

  const slot = await reserveQuotaSlot({
    model,
    task: "voice_debrief",
    userId: params.userId,
    keySource,
  });
  if (!slot.allowed) {
    return {
      scorecard: buildFallbackVoiceScorecard({
        dialectId: params.dialectId,
        transcript: trimmedTranscript,
        targetWords: params.targetWords,
        reason: slot.reason,
      }),
      cached: false,
      quotaBlocked: !slot.configError,
      configError: Boolean(slot.configError),
      notice: slot.reason,
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient(undefined, params.apiKey);
  } catch (err) {
    await refundQuotaSlot(slot.slotId, "config_error");
    const reason = err instanceof Error ? err.message : BYOK_REQUIRED_MESSAGE;
    return {
      scorecard: buildFallbackVoiceScorecard({
        dialectId: params.dialectId,
        transcript: trimmedTranscript,
        targetWords: params.targetWords,
        reason,
      }),
      cached: false,
      configError: true,
      notice: reason,
    };
  }

  const start = Date.now();
  try {
    const transcriptBlock = trimmedTranscript
      .map((t) => `${t.role === "user" ? "Learner" : "Partner"}: ${t.text}`)
      .join("\n");

    const pack = getPackForTrack(params.dialectId);
    const meta = getTrackMeta(params.dialectId);
    const promptMeta = meta.prompts;
    const prompt = [
      promptMeta.debriefPromptFraming,
      params.unitTitle ? `Unit: ${params.unitTitle}` : "",
      params.scenarioTitle ? `Scenario: ${params.scenarioTitle}` : "",
      params.targetWords?.length ? `Target words to check reuse: ${params.targetWords.join(", ")}` : "",
      params.activeErrorTags?.length
        ? `Learner's known error tags to watch: ${params.activeErrorTags.join(", ")}`
        : "",
      `Transcript:\n${transcriptBlock}`,
      promptMeta.debriefScoringRules,
      pack.features.hasHarakatFading
        ? "Give 1-4 concise strengths, up to 5 actionable fixes (quote what the learner said, give the natural voweled dialect upgrade, why, and optional errorTag like negation_sh_drop / gender_flip / prefix_verb / suffix_pronoun / fusha_leak / dialect_leak), list any Fusha or other_dialect leaks with natural replacements, and up to 5 high-value saveableVocab chunks with full harakat in `ar`, unvoweled `plain`, natural Arabizi `tr`, and concise English `en`."
        : `Give 1-4 concise strengths, up to 5 actionable fixes (quote what the learner said, give the natural spoken ${meta.shortName} upgrade, why, and optional errorTag like word_order / gender_flip / prefix_verb / suffix_pronoun / vowel_length / vocab_recall), list any stiff textbook or foreign-language leaks with natural spoken replacements, and up to 5 high-value saveableVocab chunks with the ${meta.shortName} phrase in \`ar\` and \`plain\`, ${pack.features.hasTranslitMode ? "streamlined Latin transliteration" : "the target phrase or pronunciation note"} in \`tr\`, and concise English \`en\`.`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const res = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: dialectPersonaPrompt(params.dialectId),
        temperature: 0.35,
        maxOutputTokens: 1200,
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            fluencyScore: { type: Type.NUMBER },
            purityScore: { type: Type.NUMBER },
            vocabReuseScore: { type: Type.NUMBER },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            fixes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  said: { type: Type.STRING },
                  better: { type: Type.STRING },
                  why: { type: Type.STRING },
                  errorTag: { type: Type.STRING },
                },
                required: ["said", "better", "why"],
              },
            },
            leaks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  token: { type: Type.STRING },
                  kind: { type: Type.STRING, enum: ["fusha", "other_dialect"] },
                  suggestion: { type: Type.STRING },
                },
                required: ["token", "kind", "suggestion"],
              },
            },
            saveableVocab: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  ar: { type: Type.STRING },
                  plain: { type: Type.STRING },
                  tr: { type: Type.STRING },
                  en: { type: Type.STRING },
                },
                required: ["ar", "plain", "tr", "en"],
              },
            },
          },
          required: [
            "summary",
            "fluencyScore",
            "purityScore",
            "vocabReuseScore",
            "strengths",
            "fixes",
            "leaks",
            "saveableVocab",
          ],
        },
      },
    });

    const parsed = parseStructuredJson(res.text, voiceCallScorecardSchema, "voice_debrief");
    const inTok = Number(res.usageMetadata?.promptTokenCount ?? 0);
    const outTok = Number(res.usageMetadata?.candidatesTokenCount ?? 0);

    await writeAiCache({
      cacheKey,
      model,
      task: "voice_debrief",
      dialectId: params.dialectId,
      responseJson: parsed as Record<string, unknown>,
      tokensUsed: inTok + outTok,
      ttlDays: 14,
    });
    await finalizeQuotaSlot(slot.slotId, {
      status: "ok",
      inputTokens: inTok,
      outputTokens: outTok,
      latencyMs: Date.now() - start,
    });

    return { scorecard: parsed, cached: false };
  } catch (err) {
    await finalizeQuotaSlot(slot.slotId, {
      status: "error",
      latencyMs: Date.now() - start,
    });
    throw err;
  }
}

export type DeepExplanation = {
  ruleTitle: string;
  whyWrong: string;
  germanAnalogy: string;
  memoryHook: string;
  contrastPair: { wrong: string; right: string; gloss: string };
  cached: boolean;
  quotaBlocked?: boolean;
  configError?: boolean;
};

/**
 * 1-tap deep English explanation on ANY mistake, cached in Postgres.
 */
export async function generateDeepExplanation(params: {
  userId: string;
  dialectId: TrackId;
  userAnswer: string;
  expectedArabic: string;
  expectedTranslit: string;
  meaningEn: string;
  errorTag?: string | null;
  showGermanHints?: boolean;
  apiKey?: string | null;
  keySource?: AiUsageKeySource;
}): Promise<DeepExplanation> {
  const model = ALLOWED_GEMINI_MODELS.FLASH_LITE;
  const keySource: AiUsageKeySource = params.keySource ?? "byok";
  const cacheKey = makeCacheKey(model, "deep_explain", params.dialectId, {
    user: params.userAnswer.trim().toLowerCase(),
    exp: params.expectedArabic,
    tag: params.errorTag ?? "",
  });

  const cached = await readAiCache<Omit<DeepExplanation, "cached">>(cacheKey);
  if (cached) {
    await logAiUsage({ userId: params.userId, model, task: "deep_explain", keySource, cached: true, status: "ok" });
    return { ...cached, cached: true };
  }

  const slot = await reserveQuotaSlot({ model, task: "deep_explain", userId: params.userId, keySource });
  if (!slot.allowed) {
    return {
      ruleTitle: slot.configError ? "No API key configured" : "Quota limit reached",
      whyWrong: slot.reason ?? "Daily Flash-Lite limit reached.",
      germanAnalogy: "",
      memoryHook: "",
      contrastPair: { wrong: params.userAnswer, right: params.expectedArabic, gloss: params.meaningEn },
      cached: false,
      quotaBlocked: !slot.configError,
      configError: Boolean(slot.configError),
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient(undefined, params.apiKey);
  } catch (err) {
    await refundQuotaSlot(slot.slotId, "config_error");
    throw err;
  }

  const start = Date.now();
  try {
    const pack = getPackForTrack(params.dialectId);
    const meta = getTrackMeta(params.dialectId);
    const res = await ai.models.generateContent({
      model,
      contents: [
        `Target track: ${meta.prompts.coachLabel}`,
        `Target meaning: ${params.meaningEn}`,
        `Expected: ${params.expectedArabic}${params.expectedTranslit && params.expectedTranslit !== params.expectedArabic ? ` (${params.expectedTranslit})` : ""}`,
        `Learner wrote: ${params.userAnswer}`,
        params.errorTag ? `Detected error pattern: ${params.errorTag}` : "",
        pack.features.hasHarakatFading
          ? "Give a sharp, unforgettable, anti-Fusha coaching breakdown in crisp English only. Max 2 sentences per field. Include full harakat on Arabic words."
          : `Give a sharp, practical spoken-${meta.shortName} coaching breakdown in crisp English only. Max 2 sentences per field.`,
      ]
        .filter(Boolean)
        .join("\n"),
      config: {
        systemInstruction: dialectPersonaPrompt(params.dialectId, params.showGermanHints),
        temperature: 0.35,
        maxOutputTokens: 450,
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            ruleTitle: { type: Type.STRING },
            whyWrong: { type: Type.STRING },
            memoryHook: { type: Type.STRING },
            contrastPair: {
              type: Type.OBJECT,
              properties: {
                wrong: { type: Type.STRING },
                right: { type: Type.STRING },
                gloss: { type: Type.STRING },
              },
              required: ["wrong", "right", "gloss"],
            },
          },
          required: ["ruleTitle", "whyWrong", "memoryHook", "contrastPair"],
        },
      },
    });

    const parsed = parseStructuredJson(res.text, deepExplanationSchema, "deep_explain");
    const inTok = Number(res.usageMetadata?.promptTokenCount ?? 0);
    const outTok = Number(res.usageMetadata?.candidatesTokenCount ?? 0);
    await writeAiCache({
      cacheKey,
      model,
      task: "deep_explain",
      dialectId: params.dialectId,
      responseJson: parsed as Record<string, unknown>,
      tokensUsed: inTok + outTok,
      ttlDays: 90,
    });
    await finalizeQuotaSlot(slot.slotId, {
      status: "ok",
      inputTokens: inTok,
      outputTokens: outTok,
      latencyMs: Date.now() - start,
    });
    return { ...parsed, cached: false };
  } catch (err) {
    await finalizeQuotaSlot(slot.slotId, {
      status: "error",
      latencyMs: Date.now() - start,
    });
    throw err;
  }
}

export type FreeTranslationEval = {
  verdict: "correct" | "almost" | "wrong" | "fusha_leak" | "dialect_leak";
  confidence: number;
  naturalAlternativeAr: string;
  naturalAlternativeTr: string;
  explanation: string;
  cached: boolean;
  quotaBlocked?: boolean;
  coachingQuotaBlocked?: boolean;
  error?: boolean;
};

/**
 * Two-stage evaluation for full-sentence production:
 * 1) Cheap gemini-decision-2 verdict
 * 2) gemini-3.5-flash-lite coaching ONLY when Decision-2 succeeded and answer isn't cleanly correct
 */
export async function evaluateFreeTranslation(params: {
  userId: string;
  dialectId: TrackId;
  promptEn: string;
  referenceAr: string;
  referenceTr: string;
  userAnswer: string;
  showGermanHints?: boolean;
  apiKey?: string | null;
  keySource?: AiUsageKeySource;
}): Promise<FreeTranslationEval> {
  const decision = await judgeAnswerWithDecisionModel({
    userId: params.userId,
    dialectId: params.dialectId,
    promptEn: params.promptEn,
    expectedArabic: params.referenceAr,
    userAnswer: params.userAnswer,
    apiKey: params.apiKey,
    keySource: params.keySource,
  });

  if (decision.quotaBlocked) {
    return {
      verdict: "wrong",
      confidence: 0,
      naturalAlternativeAr: params.referenceAr,
      naturalAlternativeTr: params.referenceTr,
      explanation: "Daily Decision-2 quota reached; compare against the reference answer.",
      cached: false,
      quotaBlocked: true,
    };
  }

  // Never cascade a Decision-2 API failure into Flash-Lite.
  if (decision.error) {
    return {
      verdict: "wrong",
      confidence: 0,
      naturalAlternativeAr: params.referenceAr,
      naturalAlternativeTr: params.referenceTr,
      explanation: "AI grading is temporarily unavailable; compare against the reference answer.",
      cached: false,
      error: true,
    };
  }

  if (decision.verdict === "correct" && decision.confidence >= 0.72) {
    return {
      verdict: "correct",
      confidence: decision.confidence,
      naturalAlternativeAr: params.referenceAr,
      naturalAlternativeTr: params.referenceTr,
      explanation: `Natural spoken ${getTrackMeta(params.dialectId).shortName}! Matches the target meaning cleanly.`,
      cached: decision.cached,
    };
  }

  const deep = await generateDeepExplanation({
    userId: params.userId,
    dialectId: params.dialectId,
    userAnswer: params.userAnswer,
    expectedArabic: params.referenceAr,
    expectedTranslit: params.referenceTr,
    meaningEn: params.promptEn,
    errorTag: decision.verdict,
    showGermanHints: params.showGermanHints,
    apiKey: params.apiKey,
    keySource: params.keySource,
  });

  if (deep.quotaBlocked) {
    return {
      verdict: decision.verdict,
      confidence: decision.confidence,
      naturalAlternativeAr: params.referenceAr,
      naturalAlternativeTr: params.referenceTr,
      explanation: "Check the spoken phrasing and try again. Daily coaching limit reached.",
      cached: decision.cached,
      coachingQuotaBlocked: true,
    };
  }

  return {
    verdict: decision.verdict,
    confidence: decision.confidence,
    naturalAlternativeAr: deep.contrastPair?.right || params.referenceAr,
    naturalAlternativeTr: params.referenceTr,
    explanation: deep.whyWrong || "Check the spoken phrasing and try again.",
    cached: deep.cached,
  };
}

export type AdaptiveLessonDrill = {
  englishPrompt: string;
  germanHint?: string;
  expectedArabic: string;
  expectedPlain: string;
  expectedTranslit: string;
  grammarNote: string;
  tiles: string[];
  distractors: string[];
};

/**
 * Generates a fresh 6-exercise adaptive reinforcement lesson tailored to the
 * learner's weakest words and active error tags.
 */
export async function generateAdaptiveReinforcementLesson(params: {
  userId: string;
  dialectId: TrackId;
  weakWords: string[];
  activeErrorTags: string[];
  showGermanHints?: boolean;
  apiKey?: string | null;
  keySource?: AiUsageKeySource;
}): Promise<{
  title: string;
  coachNote: string;
  drills: AdaptiveLessonDrill[];
  cached: boolean;
  quotaBlocked?: boolean;
  configError?: boolean;
  notice?: string;
}> {
  const model = ALLOWED_GEMINI_MODELS.FLASH_LITE;
  const keySource: AiUsageKeySource = params.keySource ?? "byok";
  const cacheKey = makeCacheKey(model, "adaptive_lesson", params.dialectId, {
    weak: [...params.weakWords].sort().slice(0, 8),
    errors: [...params.activeErrorTags].sort().slice(0, 4),
    day: new Date().toISOString().slice(0, 10),
  });

  const cached = await readAiCache<{
    title: string;
    coachNote: string;
    drills: AdaptiveLessonDrill[];
  }>(cacheKey);
  if (cached) {
    await logAiUsage({ userId: params.userId, model, task: "adaptive_lesson", keySource, cached: true, status: "ok" });
    return { ...cached, cached: true };
  }

  const slot = await reserveQuotaSlot({ model, task: "adaptive_lesson", userId: params.userId, keySource });
  if (!slot.allowed) {
    return {
      title: "",
      coachNote: "",
      drills: [],
      cached: false,
      quotaBlocked: !slot.configError,
      configError: Boolean(slot.configError),
      notice: slot.reason,
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient(undefined, params.apiKey);
  } catch (err) {
    await refundQuotaSlot(slot.slotId, "config_error");
    throw err;
  }

  const start = Date.now();
  try {
    const pack = getPackForTrack(params.dialectId);
    const meta = getTrackMeta(params.dialectId);
    const res = await ai.models.generateContent({
      model,
      contents: [
        `Design a focused 6-sentence reinforcement mini-lesson in natural spoken ${meta.prompts.coachLabel}.`,
        `Learner's weakest words to recycle in NEW contexts: ${params.weakWords.join(", ") || "everyday A1 greetings, wants, everyday phrases"}.`,
        `Active recurring error patterns to specifically test & repair: ${params.activeErrorTags.join(", ") || (pack.features.hasHarakatFading ? "negation, gender agreement, present prefix" : "word order, verb endings, everyday phrasing")}.`,
        pack.features.hasHarakatFading
          ? "For EACH of the 6 drills: write a crisp English prompt, the exact full-harakat Arabic sentence (`expectedArabic`), unvoweled (`expectedPlain`), Arabizi (`expectedTranslit`), a 1-sentence `grammarNote`, `tiles` (words split from expectedArabic), and 2 realistic trap `distractors` (wrong gender/negation/prefix)."
          : `For EACH of the 6 drills: write a crisp English prompt, the natural spoken ${meta.shortName} sentence (\`expectedArabic\` and \`expectedPlain\`), ${pack.features.hasTranslitMode ? "streamlined Latin transliteration" : "the target sentence"} (\`expectedTranslit\`), a 1-sentence \`grammarNote\`, \`tiles\` (words split from expectedArabic), and 2 realistic trap \`distractors\` (wrong word order, case/gender, or verb ending).`,
      ].join("\n"),
      config: {
        systemInstruction: dialectPersonaPrompt(params.dialectId, params.showGermanHints),
        temperature: 0.5,
        maxOutputTokens: 2800,
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            coachNote: { type: Type.STRING },
            drills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  englishPrompt: { type: Type.STRING },
                  expectedArabic: { type: Type.STRING },
                  expectedPlain: { type: Type.STRING },
                  expectedTranslit: { type: Type.STRING },
                  grammarNote: { type: Type.STRING },
                  tiles: { type: Type.ARRAY, items: { type: Type.STRING } },
                  distractors: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  "englishPrompt",
                  "expectedArabic",
                  "expectedPlain",
                  "expectedTranslit",
                  "grammarNote",
                  "tiles",
                  "distractors",
                ],
              },
            },
          },
          required: ["title", "coachNote", "drills"],
        },
      },
    });

    const parsed = parseStructuredJson(res.text, adaptiveLessonSchema, "adaptive_lesson");
    const inTok = Number(res.usageMetadata?.promptTokenCount ?? 0);
    const outTok = Number(res.usageMetadata?.candidatesTokenCount ?? 0);

    await writeAiCache({
      cacheKey,
      model,
      task: "adaptive_lesson",
      dialectId: params.dialectId,
      responseJson: parsed as Record<string, unknown>,
      tokensUsed: inTok + outTok,
      ttlDays: 7,
    });
    await finalizeQuotaSlot(slot.slotId, {
      status: "ok",
      inputTokens: inTok,
      outputTokens: outTok,
      latencyMs: Date.now() - start,
    });
    return { ...parsed, cached: false };
  } catch (err) {
    await finalizeQuotaSlot(slot.slotId, {
      status: "error",
      latencyMs: Date.now() - start,
    });
    throw err;
  }
}

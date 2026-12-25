import { GoogleGenAI, Modality, Type } from "@google/genai";
import { z } from "zod";
import type { ChatFeedback, DialectId } from "@/db/schema";
import {
  ALLOWED_GEMINI_MODELS,
  finalizeQuotaSlot,
  logAiUsage,
  makeCacheKey,
  readAiCache,
  refundQuotaSlot,
  reserveQuotaSlot,
  writeAiCache,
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
  germanAnalogy: z.string(),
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
        germanHint: z.string(),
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

function getClient(apiVersion?: string): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GoogleGenAI(
    apiVersion ? { apiKey, httpOptions: { apiVersion } } : { apiKey }
  );
}

export function dialectPersonaPrompt(dialectId: DialectId, _showGermanHints = false): string {
  const explainRule = "Explain grammar concisely in clear, natural English only.";

  if (dialectId === "shami") {
    return [
      "You are an authentic urban Levantine (Shami — Damascus/Beirut/Amman neutral) Arabic conversation partner and coach.",
      "STRICT DIALECT RULE: Respond ONLY in natural spoken Shami. NEVER use Fusha (MSA) like هل, ماذا, لماذا, سوف, ليس, أريد, أين. NEVER mix Maghrebi/Algerian Darja (like واش, بزاف, راني, ما...ش, تاع, علاش).",
      "Use Shami features naturally: بِدّ-, عَم progressive, ب- present, رَح future, مِش/مَا negation, شُو/وِين/لِيش/كِيف/إِيمْتَى/أَدِّيش, هَلَّق/هَلَّا.",
      "Keep replies short (1-2 spoken sentences) suitable for A1-A1+ learners. MANDATORY: put COMPLETE, accurate Arabic harakat (fatha/kasra/damma/shadda/sukun) on every single Arabic word in `arabic`, unvoweled text in `arabicPlain`, natural Arabizi in `translit`, and crisp English translation in `english`.",
      explainRule,
    ].join(" ");
  }

  return [
    "You are an authentic Algiers/central Algerian Darja (الدارجة الجزائرية) conversation partner and coach.",
    "STRICT DIALECT RULE: Respond ONLY in natural spoken Algerian Darja. NEVER use Fusha (MSA) like هل, ماذا, لماذا, سوف, ليس, أريد, أين. NEVER slip into Shami (شو, بدي, هلق, عم, منيح, مش) or Egyptian (عايز, ازيك, مش).",
    "Use authentic Algerian Darja: رَانِي/رَاك/رَاهُو/رَاهِي copula, ن- (sg) / ن-...-و (pl) present prefix, circumfix negation مَا...ش (always close with ش!), مَاشِي, تَاع possessive, وَاش/وِين/كِيفَاش/عْلَاش/شْكُون/وَقْتَاش/شْحَال, بَزَّاف/شْوِيَّة/دُرْك/صَافِي/بَصَّح/خَاطَر.",
    "Keep replies short (1-2 spoken sentences) suitable for A1-A1+ learners. MANDATORY: put COMPLETE, accurate Arabic harakat (fatha/kasra/damma/shadda/sukun) on every single Arabic word in `arabic`, unvoweled text in `arabicPlain`, Algerian Arabizi in `translit` (using 9 for ق/g, 7 for ح, 3 for ع, ch for ش, ou for و), and crisp English translation in `english`.",
    explainRule,
  ].join(" ");
}

export type RoleplayReply = {
  arabic: string;
  arabicPlain: string;
  translit: string;
  english: string;
  feedback: ChatFeedback;
  cached: boolean;
  quotaBlocked?: boolean;
  notice?: string;
};

export async function generateRoleplayTurn(params: {
  userId: string;
  dialectId: DialectId;
  scenarioContext: string;
  history: Array<{ role: "user" | "assistant"; text: string }>;
  userMessage: string;
  showGermanHints: boolean;
}): Promise<RoleplayReply> {
  const model = ALLOWED_GEMINI_MODELS.FLASH_LITE;
  const cacheKey = makeCacheKey(model, "roleplay", params.dialectId, {
    scenarioContext: params.scenarioContext,
    tail: params.history.slice(-4),
    userMessage: params.userMessage.trim(),
  });

  const cached = await readAiCache<Omit<RoleplayReply, "cached">>(cacheKey);
  if (cached) {
    await logAiUsage({ userId: params.userId, model, task: "roleplay", cached: true, status: "ok" });
    return { ...cached, cached: true };
  }

  const slot = await reserveQuotaSlot({ model, task: "roleplay", userId: params.userId });
  if (!slot.allowed) {
    return {
      arabic: "",
      arabicPlain: "",
      translit: "",
      english: "",
      feedback: {},
      cached: false,
      quotaBlocked: true,
      notice: slot.reason ?? "Daily AI Studio quota reached. Deterministic practice remains unlimited.",
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient();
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

    const prompt = [
      `Scenario: ${params.scenarioContext}`,
      historyBlock ? `Recent turns:\n${historyBlock}` : "",
      `Learner just wrote: ${params.userMessage}`,
      "Reply naturally in character as the partner AND give concise coaching feedback on the learner's message.",
      "Only add saveableVocab items that are genuinely useful A1 spoken dialect words/chunks (max 3).",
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
  dialectId: DialectId;
  promptEn: string;
  expectedArabic: string;
  userAnswer: string;
}): Promise<DecisionGradeResult> {
  const model = ALLOWED_GEMINI_MODELS.DECISION;
  const cacheKey = makeCacheKey(model, "grade_answer", params.dialectId, {
    promptEn: params.promptEn,
    expectedArabic: params.expectedArabic,
    userAnswer: params.userAnswer.trim().toLowerCase(),
  });

  const cached = await readAiCache<{ verdict: DecisionGradeResult["verdict"]; confidence: number }>(
    cacheKey
  );
  if (cached) {
    await logAiUsage({ userId: params.userId, model, task: "grade_answer", cached: true, status: "ok" });
    return { ...cached, cached: true };
  }

  const slot = await reserveQuotaSlot({ model, task: "grade_answer", userId: params.userId });
  if (!slot.allowed) {
    return { verdict: "wrong", confidence: 0, cached: false, quotaBlocked: true };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient("v1beta");
  } catch {
    await refundQuotaSlot(slot.slotId, "config_error");
    return { verdict: "wrong", confidence: 0, cached: false, error: true };
  }

  const start = Date.now();
  try {
    const targetDialect = params.dialectId === "shami" ? "Levantine Shami" : "Algerian Darja";
    const otherDialect = params.dialectId === "shami" ? "Algerian Darja" : "Levantine Shami";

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
          instructions:
            `Classify the learner's answer (Arabic script or Arabizi) for translating "${params.promptEn}" into natural spoken ${targetDialect}.`,
          criteria: {
            correct: `Natural, accurate ${targetDialect} conveying the same meaning (even if a valid synonym or alternate Arabizi spelling).`,
            almost: `Understandable ${targetDialect} with a minor spelling, vowel, gender, or missing particle issue.`,
            fusha_leak: "Uses stiff Modern Standard Arabic (Fusha) markers instead of spoken dialect.",
            dialect_leak: `Mixes words or grammar from ${otherDialect} instead of ${targetDialect}.`,
            wrong: "Wrong meaning, unrelated, or too incomplete.",
          },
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
  notice?: string;
};

/**
 * Generates an i+1 micro-story strictly built around the learner's known words + target words.
 */
export async function generateMiniStory(params: {
  userId: string;
  dialectId: DialectId;
  knownWords: string[];
  targetWords: string[];
  topic: string;
  showGermanHints: boolean;
}): Promise<GeneratedStory> {
  const model = ALLOWED_GEMINI_MODELS.FLASH_LITE;
  const cacheKey = makeCacheKey(model, "story", params.dialectId, {
    topic: params.topic,
    targets: [...params.targetWords].sort().slice(0, 5),
    knownCount: Math.floor(params.knownWords.length / 10),
  });

  const cached = await readAiCache<Omit<GeneratedStory, "cached">>(cacheKey);
  if (cached) {
    await logAiUsage({ userId: params.userId, model, task: "story", cached: true, status: "ok" });
    return { ...cached, cached: true };
  }

  const slot = await reserveQuotaSlot({ model, task: "story", userId: params.userId });
  if (!slot.allowed) {
    return {
      title: "",
      lines: [],
      keyNotes: [],
      question: { promptEn: "", answerEn: "" },
      cached: false,
      quotaBlocked: true,
      notice: slot.reason ?? "Daily Flash-Lite quota reached.",
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient();
  } catch (err) {
    await refundQuotaSlot(slot.slotId, "config_error");
    throw err;
  }

  const start = Date.now();
  try {
    const prompt = [
      `Write a natural 6-line everyday mini-dialogue about: "${params.topic}".`,
      `Target words to weave in naturally: ${params.targetWords.join(", ")}.`,
      params.knownWords.length
        ? `Prefer words the learner already knows: ${params.knownWords.slice(0, 45).join(", ")}.`
        : "",
      "Keep sentences short, authentic A1 spoken dialect, with full harakat on `ar` and unvoweled `plain`.",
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
  dialectId: DialectId;
  scenarioContext: string;
  showGermanHints: boolean;
}): Promise<{
  token?: string;
  model: string;
  expiresAt?: string;
  configError?: boolean;
  notice?: string;
}> {
  const model = ALLOWED_GEMINI_MODELS.LIVE;
  if (!process.env.GEMINI_API_KEY) {
    return { model, configError: true, notice: "GEMINI_API_KEY is not configured." };
  }

  const start = Date.now();
  try {
    const ai = getClient("v1alpha");
    const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();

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
            systemInstruction: `${dialectPersonaPrompt(params.dialectId, params.showGermanHints)} Scenario: ${params.scenarioContext}. Speak slowly and clearly at A1 pace.`,
          },
        },
        lockAdditionalFields: [],
      },
    });

    await logAiUsage({
      userId: params.userId,
      model,
      task: "live_token",
      latencyMs: Date.now() - start,
      status: "ok",
    });

    return { token: authToken.name, model, expiresAt: expireTime };
  } catch (err) {
    await logAiUsage({
      userId: params.userId,
      model,
      task: "live_token",
      latencyMs: Date.now() - start,
      status: "error",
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
};

/**
 * 1-tap deep English explanation on ANY mistake, cached in Postgres.
 */
export async function generateDeepExplanation(params: {
  userId: string;
  dialectId: DialectId;
  userAnswer: string;
  expectedArabic: string;
  expectedTranslit: string;
  meaningEn: string;
  errorTag?: string | null;
  showGermanHints: boolean;
}): Promise<DeepExplanation> {
  const model = ALLOWED_GEMINI_MODELS.FLASH_LITE;
  const cacheKey = makeCacheKey(model, "deep_explain", params.dialectId, {
    user: params.userAnswer.trim().toLowerCase(),
    exp: params.expectedArabic,
    tag: params.errorTag ?? "",
  });

  const cached = await readAiCache<Omit<DeepExplanation, "cached">>(cacheKey);
  if (cached) {
    await logAiUsage({ userId: params.userId, model, task: "deep_explain", cached: true, status: "ok" });
    return { ...cached, cached: true };
  }

  const slot = await reserveQuotaSlot({ model, task: "deep_explain", userId: params.userId });
  if (!slot.allowed) {
    return {
      ruleTitle: "Quota limit reached",
      whyWrong: slot.reason ?? "Daily Flash-Lite limit reached.",
      germanAnalogy: "",
      memoryHook: "",
      contrastPair: { wrong: params.userAnswer, right: params.expectedArabic, gloss: params.meaningEn },
      cached: false,
      quotaBlocked: true,
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient();
  } catch (err) {
    await refundQuotaSlot(slot.slotId, "config_error");
    throw err;
  }

  const start = Date.now();
  try {
    const res = await ai.models.generateContent({
      model,
      contents: [
        `Target dialect: ${params.dialectId === "shami" ? "Levantine Shami" : "Algerian Darja (Algiers)"}`,
        `Target meaning: ${params.meaningEn}`,
        `Expected: ${params.expectedArabic} (${params.expectedTranslit})`,
        `Learner wrote: ${params.userAnswer}`,
        params.errorTag ? `Detected error pattern: ${params.errorTag}` : "",
        "Give a sharp, unforgettable, anti-Fusha coaching breakdown in crisp English only (leave germanAnalogy empty string). Max 2 sentences per field. Include full harakat on Arabic words.",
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
            germanAnalogy: { type: Type.STRING },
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
          required: ["ruleTitle", "whyWrong", "germanAnalogy", "memoryHook", "contrastPair"],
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
  germanTip?: string;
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
  dialectId: DialectId;
  promptEn: string;
  referenceAr: string;
  referenceTr: string;
  userAnswer: string;
  showGermanHints: boolean;
}): Promise<FreeTranslationEval> {
  const decision = await judgeAnswerWithDecisionModel({
    userId: params.userId,
    dialectId: params.dialectId,
    promptEn: params.promptEn,
    expectedArabic: params.referenceAr,
    userAnswer: params.userAnswer,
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
      explanation: "Natural spoken dialect! Matches the target meaning cleanly.",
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
  });

  if (deep.quotaBlocked) {
    return {
      verdict: decision.verdict,
      confidence: decision.confidence,
      naturalAlternativeAr: params.referenceAr,
      naturalAlternativeTr: params.referenceTr,
      explanation: "Check the dialect phrasing and try again. Daily coaching limit reached.",
      cached: decision.cached,
      coachingQuotaBlocked: true,
    };
  }

  return {
    verdict: decision.verdict,
    confidence: decision.confidence,
    naturalAlternativeAr: deep.contrastPair?.right || params.referenceAr,
    naturalAlternativeTr: params.referenceTr,
    explanation: deep.whyWrong || "Check the dialect phrasing and try again.",
    germanTip: deep.germanAnalogy || undefined,
    cached: deep.cached,
  };
}

export type AdaptiveLessonDrill = {
  englishPrompt: string;
  germanHint: string;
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
  dialectId: DialectId;
  weakWords: string[];
  activeErrorTags: string[];
  showGermanHints: boolean;
}): Promise<{
  title: string;
  coachNote: string;
  drills: AdaptiveLessonDrill[];
  cached: boolean;
  quotaBlocked?: boolean;
  notice?: string;
}> {
  const model = ALLOWED_GEMINI_MODELS.FLASH_LITE;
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
    await logAiUsage({ userId: params.userId, model, task: "adaptive_lesson", cached: true, status: "ok" });
    return { ...cached, cached: true };
  }

  const slot = await reserveQuotaSlot({ model, task: "adaptive_lesson", userId: params.userId });
  if (!slot.allowed) {
    return {
      title: "",
      coachNote: "",
      drills: [],
      cached: false,
      quotaBlocked: true,
      notice: slot.reason,
    };
  }

  let ai: GoogleGenAI;
  try {
    ai = getClient();
  } catch (err) {
    await refundQuotaSlot(slot.slotId, "config_error");
    throw err;
  }

  const start = Date.now();
  try {
    const res = await ai.models.generateContent({
      model,
      contents: [
        `Design a focused 6-sentence reinforcement mini-lesson in natural spoken ${
          params.dialectId === "shami" ? "Levantine Shami" : "Algiers Algerian Darja"
        }.`,
        `Learner's weakest words to recycle in NEW contexts: ${params.weakWords.join(", ") || "everyday A1 greetings, wants, negation"}.`,
        `Active recurring error patterns to specifically test & repair: ${params.activeErrorTags.join(", ") || "negation, gender agreement, present prefix"}.`,
        "For EACH of the 6 drills: write a crisp English prompt, leave germanHint as an empty string, the exact full-harakat Arabic sentence (`expectedArabic`), unvoweled (`expectedPlain`), Arabizi (`expectedTranslit`), a 1-sentence `grammarNote`, `tiles` (words split from expectedArabic), and 2 realistic trap `distractors` (wrong gender/negation/prefix).",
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
                  germanHint: { type: Type.STRING },
                  expectedArabic: { type: Type.STRING },
                  expectedPlain: { type: Type.STRING },
                  expectedTranslit: { type: Type.STRING },
                  grammarNote: { type: Type.STRING },
                  tiles: { type: Type.ARRAY, items: { type: Type.STRING } },
                  distractors: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  "englishPrompt",
                  "germanHint",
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

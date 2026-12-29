"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  BookmarkCheck,
  BookmarkPlus,
  Loader2,
  MessageSquare,
  Mic,
  Send,
  Sparkles,
} from "lucide-react";
import type { ChatFeedback } from "@/db/schema";
import { aiFetch } from "@/lib/ai/client";
import { getPackForTrack, getTrackMeta } from "@/lib/languages/registry";
import type { TrackId } from "@/lib/languages/types";
import { BidiText } from "./BidiText";
import { ClickableArabic } from "./ClickableArabic";
import { LiveVoicePanel, type LiveUnitSummary } from "./LiveVoicePanel";
import { SpeakButton } from "./SpeakButton";

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;

const STARTER_REPLY_HINTS: Record<TrackId, string[]> = {
  shami: [
    "مَرْحَبَا! تَمَام، الحَمْدُ لِلَّه",
    "بِدِّي قَهْوَة، لَو سَمَحْت",
    "مُمْكِن تِحْكِي أَبْطَأ؟",
  ],
  algerian: [
    "سَلَام! لَابَاس الحَمْدُ لِلَّه",
    "نْحَبّ قَهْوَة، يْعَيّشَك",
    "تْقَدَّر تَهْضَر بْشْوِيَّة؟",
  ],
  german: [
    "Hallo! Alles gut bei dir?",
    "Ich hätt gern einen Kaffee.",
    "Kannst du das bitte wiederholen?",
  ],
  bulgarian: [
    "Здравей! Добре съм, мерси.",
    "Едно кафе, моля.",
    "Може ли по-бавно?",
  ],
  lithuanian: [
    "Labas! Gerai, ačiū.",
    "Vieną kavą, prašau.",
    "Gal gali lėčiau?",
  ],
};

interface ChatMessage {
  id?: string;
  role: "user" | "assistant";
  arabic?: string | null;
  arabicPlain?: string | null;
  translit?: string | null;
  english?: string | null;
  feedback?: ChatFeedback | null;
}

interface StoryState {
  title: string;
  lines: Array<{ speaker: string; ar: string; plain: string; tr: string; en: string }>;
  keyNotes: string[];
  question: { promptEn: string; answerEn: string };
  targetWords?: Array<{ ar: string; plain: string; tr: string; en: string }>;
  cached?: boolean;
}

const STORY_TOPIC_PRESETS: Array<{ label: string; topic: string }> = [
  { label: "Café order", topic: "ordering coffee and pastries at a café" },
  { label: "Taxi ride", topic: "taking a taxi and giving directions" },
  { label: "Market haggle", topic: "bargaining for fresh produce at the market" },
  { label: "Family dinner", topic: "dinner at a friend's family home" },
  { label: "Apartment repair", topic: "calling the landlord about an apartment repair" },
  { label: "My weak spots", topic: "everyday chat practicing my weak spots" },
];

export function ChatView({
  dialectId,
  scenarios,
  onInspectWord,
  activeUnitId,
  units,
  forceBossCall = false,
  seenWordsCount,
  unitProgressPct,
}: {
  dialectId: TrackId;
  scenarios: Array<{ id: string; title: string; setting: string; slug?: string }>;
  onInspectWord: (word: string) => void;
  activeUnitId?: string;
  units?: LiveUnitSummary[];
  forceBossCall?: boolean;
  seenWordsCount?: number;
  unitProgressPct?: number;
}) {
  const [subTab, setSubTab] = useState<"live" | "roleplay" | "story">("live");
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [scenarioId, setScenarioId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [hideEn, setHideEn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaNotice, setQuotaNotice] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});

  const [topic, setTopic] = useState(STORY_TOPIC_PRESETS[0]!.topic);
  const [story, setStory] = useState<StoryState | null>(null);
  const [storyLoading, setStoryLoading] = useState(false);
  const [showPlainStory, setShowPlainStory] = useState(false);
  const [showStoryAnswer, setShowStoryAnswer] = useState(false);

  const messageScrollRef = useRef<HTMLDivElement | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const el = messageScrollRef.current;
    if (el && messages.length > 0) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, sending]);

  useEffect(() => {
    setMessages([]);
    setSessionId(undefined);
    setScenarioId("");
    setStory(null);
    setSavedKeys({});
    setError(null);
    setQuotaNotice(null);
  }, [dialectId]);

  useEffect(() => {
    if (forceBossCall) {
      setSubTab("live");
    }
  }, [forceBossCall]);

  const sendTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setError(null);
    setQuotaNotice(null);
    const text = input.trim();
    setInput("");
    setSending(true);
    try {
      const res = await aiFetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          dialectId,
          scenarioId: scenarioId || undefined,
          message: text,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.quotaBlocked || res.status === 429) {
          setQuotaNotice(
            data.reply?.notice ??
              "Your Gemini API key hit today's text chat rate limit — wait a moment or try again shortly."
          );
          return;
        }
        setError(data.reply?.notice ?? data.error ?? "Failed to send message.");
        return;
      }
      setSessionId(data.sessionId);
      setMessages((prev) => [
        ...prev,
        { role: "user", arabicPlain: text, english: text, feedback: data.feedback },
        data.assistantMessage,
      ]);
    } catch {
      setError("Network error — could not send message.");
    } finally {
      setSending(false);
    }
  };

  const saveVocab = async (v: { ar: string; plain: string; tr: string; en: string }) => {
    const key = `${dialectId}:${v.plain || v.ar}`;
    setError(null);
    try {
      const res = await fetch("/api/lexemes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dialectId,
          arabic: v.ar,
          plain: v.plain || undefined,
          translit: v.tr,
          en: v.en,
        }),
      });
      if (!res.ok) {
        setError("Could not save word right now.");
        return;
      }
      setSavedKeys((prev) => ({ ...prev, [key]: true }));
      setSavedNotice(`Saved for review: "${v.en}"`);
      setTimeout(() => setSavedNotice(null), 2600);
    } catch {
      setError("Network error — could not save word.");
    }
  };

  const generateStory = async () => {
    const trimmed = topic.trim();
    if (trimmed.length < 2) {
      setError("Pick a topic or write a few words first.");
      return;
    }
    setError(null);
    setQuotaNotice(null);
    setStoryLoading(true);
    setShowStoryAnswer(false);
    try {
      const res = await aiFetch("/api/ai/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dialectId, topic: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.quotaBlocked || res.status === 429) {
          setQuotaNotice(
            data.error ??
              "Your Gemini API key hit today's story rate limit — wait a moment or try again shortly."
          );
          return;
        }
        setError(data.error ?? "Could not create story.");
        return;
      }
      setStory(
        data.story
          ? {
              ...data.story,
              targetWords: Array.isArray(data.targetWords) ? data.targetWords : undefined,
            }
          : null
      );
    } catch {
      setError("Network error — could not create story.");
    } finally {
      setStoryLoading(false);
    }
  };

  const activePack = getPackForTrack(dialectId);
  const activeMeta = getTrackMeta(dialectId);
  const textDir = activePack.dir;
  const htmlLang = activeMeta.tts.htmlLang;
  const wordCharRegex = activePack.scriptAdapter.wordCharRegex;
  const hasHarakatFading = activePack.features.hasHarakatFading;
  const showTranslit =
    activePack.features.hasArabizi || Boolean(activePack.features.hasTranslitMode);
  const registerLabel = activeMeta.prompts.registerComparisonLabel ?? "Textbook phrasing";
  const otherDialectLabel = activeMeta.prompts.judgeOtherLabel;

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[54rem] flex-col gap-4 animate-fade-up">
      {/* Unified 3-mode switcher matching LabView / mode-tabs pill track */}
      <div className="flex flex-col items-center gap-2.5">
        <div
          className="grid w-full grid-cols-3 items-center gap-[3px] rounded-full border border-[var(--specular-border)] p-[3px] sm:mx-auto sm:inline-flex sm:w-auto"
          style={{
            background: "color-mix(in srgb, var(--bg-elevated) 78%, transparent)",
            boxShadow: "var(--specular-rim)",
          }}
          role="tablist"
          aria-label="Conversation modes"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "live"}
            onClick={() => setSubTab("live")}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border px-2 text-[0.82rem] font-medium transition-colors sm:px-5 ${
              subTab === "live"
                ? "border-[var(--border-strong)] bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_2px_8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(245,241,234,0.12)]"
                : "border-transparent bg-transparent text-[var(--muted)] hover:bg-[var(--panel-soft)] hover:text-[var(--text-soft)]"
            }`}
          >
            <Mic className="h-4 w-4 shrink-0" />
            <span>Voice</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "roleplay"}
            onClick={() => setSubTab("roleplay")}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border px-2 text-[0.82rem] font-medium transition-colors sm:px-5 ${
              subTab === "roleplay"
                ? "border-[var(--border-strong)] bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_2px_8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(245,241,234,0.12)]"
                : "border-transparent bg-transparent text-[var(--muted)] hover:bg-[var(--panel-soft)] hover:text-[var(--text-soft)]"
            }`}
          >
            <MessageSquare className="h-4 w-4 shrink-0" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "story"}
            onClick={() => setSubTab("story")}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border px-2 text-[0.82rem] font-medium transition-colors sm:px-5 ${
              subTab === "story"
                ? "border-[var(--border-strong)] bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_2px_8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(245,241,234,0.12)]"
                : "border-transparent bg-transparent text-[var(--muted)] hover:bg-[var(--panel-soft)] hover:text-[var(--text-soft)]"
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Stories</span>
          </button>
        </div>

        {savedNotice && (
          <span className="rounded-full border border-[var(--correct-line)] bg-[var(--correct-soft)] px-3 py-1.5 text-[11px] font-medium text-[var(--correct-strong)]">
            {savedNotice}
          </span>
        )}
      </div>

      {quotaNotice && (
        <div className="note-card rounded-[var(--radius-md)] px-4 py-3 text-[0.84rem] leading-relaxed text-[var(--text-soft)]">
          {quotaNotice}
        </div>
      )}

      {error && (
        <div className="rounded-[var(--radius-md)] border border-[var(--error-line)] bg-[var(--error-soft)] px-4 py-3 text-[0.84rem] text-[var(--error-strong)]">
          {error}
        </div>
      )}

      {subTab === "live" && (
        <LiveVoicePanel
          dialectId={dialectId}
          activeUnitId={activeUnitId}
          units={units}
          onInspectWord={onInspectWord}
          forceBossCall={forceBossCall}
          seenWordsCount={seenWordsCount}
          unitProgressPct={unitProgressPct}
        />
      )}

      {subTab === "roleplay" && (
        <div
          className="hero-surface hero-lattice relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-[var(--radius-lg)] p-4 sm:p-6"
          style={{ paddingBottom: "calc(1rem + var(--kb-offset, 0px))" }}
        >
          <div className="relative z-[1] flex flex-col gap-3 border-b border-[var(--border)] pb-3.5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 space-y-1">
              <span className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent-strong)]">
                Roleplay Studio
              </span>
              <h2 className="font-display-serif m-0 text-[1.32rem] font-medium tracking-tight text-[var(--text)] sm:text-[1.48rem]">
                {getTrackMeta(dialectId).shortName} Tutor Chat
              </h2>
              <p className="m-0 text-[0.82rem] leading-relaxed text-[var(--muted)]">
                Instant spoken-register feedback — natural everyday speech, never textbook.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <button
                type="button"
                aria-pressed={hideEn}
                onClick={() => setHideEn((v) => !v)}
                className={`min-h-[44px] rounded-full border px-3.5 text-[0.78rem] font-medium transition ${
                  hideEn
                    ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    : "border-[var(--border)] bg-[var(--panel-soft)] text-[var(--text-soft)] hover:border-[var(--border-hover)] hover:bg-[var(--panel-raised)] hover:text-[var(--text)]"
                }`}
              >
                {hideEn ? "Show EN" : "Hide EN"}
              </button>
              <select
                aria-label="Choose roleplay scenario"
                value={scenarioId}
                onChange={(e) => {
                  setScenarioId(e.target.value);
                  setMessages([]);
                  setSessionId(undefined);
                }}
                className="min-h-[46px] w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-soft)] px-3.5 text-[16px] text-[var(--text-soft)] focus:border-[var(--accent-line)] sm:w-auto sm:min-w-[12.5rem] sm:text-[0.94rem]"
              >
                <option value="">Free café chat</option>
                {scenarios.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {messages.length === 0 && (
            <div className="relative z-[1] flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] px-3.5 py-2.5 text-[0.79rem]">
              <span className="text-[var(--text-soft)]">
                <strong className="text-[var(--text)]">Goal:</strong>{" "}
                {scenarioId
                  ? (() => {
                      const sc = scenarios.find((s) => s.id === scenarioId);
                      return sc ? `${sc.title} — ${sc.setting}` : "Hold a natural short conversation.";
                    })()
                  : `Greet your partner, order something, and ask one follow-up in ${activeMeta.shortName}.`}
              </span>
            </div>
          )}

          <div
            ref={messageScrollRef}
            className="relative z-[1] flex min-h-[16rem] max-h-[28rem] flex-col gap-3 overflow-y-auto pr-0.5"
          >
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-2 py-8 text-center">
                <span
                  className={`${getPackForTrack(dialectId).dir === "rtl" ? "arabic-inline" : "font-display-serif"} mb-2.5 text-[1.85rem] leading-[1.7] text-[var(--accent-strong)] sm:text-[2.1rem]`}
                  lang={getTrackMeta(dialectId).tts.htmlLang}
                  dir={getPackForTrack(dialectId).dir}
                >
                  {dialectId === "shami"
                    ? "يَلَّا، كِيفَك اليُوم؟"
                    : dialectId === "algerian"
                      ? "وَاش رَاك، لَابَاس؟"
                      : getTrackMeta(dialectId).nativeName}
                </span>
                <p className="m-0 max-w-[26rem] text-[0.83rem] leading-relaxed text-[var(--muted)]">
                  {getPackForTrack(dialectId).features.hasArabizi
                    ? "Reply in Arabic or Arabizi — even broken. Get instant street-dialect feedback and save useful words for review."
                    : `Reply naturally in ${getTrackMeta(dialectId).shortName} — even broken. Get instant coaching and save useful words for review.`}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {STARTER_REPLY_HINTS[dialectId].map((hint, hi) => {
                    const isRtlHint = ARABIC_CHAR_RE.test(hint);
                    return (
                      <button
                        key={hi}
                        type="button"
                        onClick={() => {
                          setInput(hint);
                          composerInputRef.current?.focus();
                        }}
                        className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--accent-line)] bg-[var(--panel-soft)] px-3.5 py-1 text-[0.82rem] text-[var(--text-soft)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--text)]"
                        dir={isRtlHint ? "rtl" : "ltr"}
                        lang={isRtlHint ? htmlLang : undefined}
                      >
                        <span className={isRtlHint ? "arabic-inline" : ""}>{hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex min-w-0 max-w-[94%] flex-col gap-1.5 rounded-[var(--radius-md)] border p-3.5 sm:max-w-[88%] sm:p-4 ${
                    m.role === "user"
                      ? "ml-auto border-[var(--accent-line)] bg-[var(--accent-soft)]"
                      : "mr-auto border-[var(--border)] bg-[var(--panel-soft)]"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <>
                      <div className="flex items-start justify-between gap-2.5">
                        <div
                          className={`min-w-0 flex-1 break-words ${
                            textDir === "rtl"
                              ? "text-[1.32rem] leading-[1.75]"
                              : "text-[1.06rem] leading-[1.55]"
                          } font-semibold text-[var(--text)]`}
                          dir={textDir}
                          lang={htmlLang}
                        >
                          <ClickableArabic
                            text={m.arabic ?? ""}
                            dir={textDir}
                            lang={htmlLang}
                            wordCharRegex={wordCharRegex}
                            onInspect={onInspectWord}
                          />
                        </div>
                        {m.arabic && (
                          <SpeakButton
                            text={m.arabic}
                            dialectId={dialectId}
                            variant="icon"
                            className="h-11 w-11 shrink-0"
                          />
                        )}
                      </div>
                      {showTranslit && m.translit && m.translit !== m.arabic && (
                        <div className="text-[11px] text-[var(--accent-strong)]">
                          {m.translit}
                        </div>
                      )}
                      {!hideEn && (
                        <div className="text-[0.83rem] leading-relaxed text-[var(--text-soft)]">
                          {m.english}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {(() => {
                        const userHasArabic = ARABIC_CHAR_RE.test(m.arabicPlain ?? "");
                        return (
                          <div
                            className={`break-words text-[0.95rem] leading-[1.7] text-[var(--text)] ${
                              userHasArabic ? "arabic-inline" : ""
                            }`}
                            dir={userHasArabic ? "rtl" : "ltr"}
                            lang={userHasArabic ? htmlLang : undefined}
                          >
                            {m.arabicPlain}
                          </div>
                        );
                      })()}
                      {m.feedback && (
                        <div className="mt-1.5 space-y-2 border-t border-[var(--border)] pt-2.5 text-[0.8rem]">
                          <div className="flex flex-wrap gap-1.5">
                            {typeof m.feedback.naturalnessScore === "number" && (
                              <span className="rounded-full bg-[var(--correct-soft)] px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--correct-strong)]">
                                Naturalness {m.feedback.naturalnessScore}/10
                              </span>
                            )}
                            {m.feedback.fushaLeaks?.length ? (
                              <span className="rounded-full bg-[var(--error-soft)] px-2.5 py-0.5 text-[11px] text-[var(--error-strong)]">
                                {registerLabel}:{" "}
                                <BidiText
                                  text={m.feedback.fushaLeaks.join(", ")}
                                  dir={textDir}
                                />
                              </span>
                            ) : null}
                            {activePack.features.hasDialectContrast && m.feedback.dialectLeaks?.length ? (
                              <span className="rounded-full bg-[var(--note-soft)] px-2.5 py-0.5 text-[11px] text-[var(--note)]">
                                {otherDialectLabel ?? "Other dialect"}:{" "}
                                <BidiText
                                  text={m.feedback.dialectLeaks.join(", ")}
                                  dir={textDir}
                                />
                              </span>
                            ) : null}
                          </div>
                          {m.feedback.corrections?.map((c, ci) => (
                            <div key={ci} className="break-words leading-[1.7] text-[var(--text-soft)]" dir="ltr">
                              <span className="line-through opacity-65">
                                <BidiText text={c.original} dir={textDir} />
                              </span>{" "}
                              →{" "}
                              <strong className="text-[var(--accent-strong)]">
                                <BidiText text={c.better} dir={textDir} />
                              </strong>{" "}
                              <span className="text-[var(--muted)]">
                                (<BidiText text={c.reason} dir={textDir} />)
                              </span>
                            </div>
                          ))}
                          {m.feedback.saveableVocab?.length ? (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {m.feedback.saveableVocab.map((v, vi) => {
                                const key = `${dialectId}:${v.plain || v.ar}`;
                                const isSaved = Boolean(savedKeys[key]);
                                return (
                                  <button
                                    key={vi}
                                    type="button"
                                    disabled={isSaved}
                                    onClick={() => void saveVocab(v)}
                                    aria-label={
                                      isSaved
                                        ? `Saved for review: ${v.en}`
                                        : `Save word: ${v.en}`
                                    }
                                    className={`inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] transition ${
                                      isSaved
                                        ? "border-[var(--correct-line)] bg-[var(--correct-soft)] text-[var(--correct-strong)]"
                                        : "border-[var(--accent-line)] bg-[var(--panel-soft)] text-[var(--text)] hover:bg-[var(--accent-soft)]"
                                    }`}
                                  >
                                    {isSaved ? (
                                      <BookmarkCheck className="h-3.5 w-3.5 shrink-0" />
                                    ) : (
                                      <BookmarkPlus className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                                    )}
                                    <span
                                      className={`${textDir === "rtl" ? "arabic-inline leading-[1.6]" : "font-medium"}`}
                                      lang={htmlLang}
                                      dir={textDir}
                                    >
                                      {v.ar}
                                    </span>
                                    <span className="text-[var(--muted)]">{v.en}</span>
                                    <span className="text-[11px] opacity-85">
                                      {isSaved ? "· Saved" : "· Save"}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          ) : null}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={sendTurn}
            className="relative z-[1] flex items-stretch gap-2 pt-1"
          >
            <input
              ref={composerInputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => {
                window.setTimeout(() => {
                  composerInputRef.current?.scrollIntoView({
                    block: "nearest",
                    behavior: "smooth",
                  });
                }, 120);
              }}
              placeholder={
                activeMeta.prompts.typingPlaceholder ?? `Type in ${activeMeta.shortName}...`
              }
              dir={
                !input.trim()
                  ? "auto"
                  : ARABIC_CHAR_RE.test(input)
                    ? "rtl"
                    : "ltr"
              }
              lang={ARABIC_CHAR_RE.test(input) ? htmlLang : undefined}
              inputMode="text"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
              className={`min-h-[48px] min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] px-3.5 py-2.5 text-[1rem] text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent-line)] ${
                ARABIC_CHAR_RE.test(input) ? "arabic-inline" : ""
              }`}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="button button--primary min-h-[48px] min-w-[48px] shrink-0 rounded-[var(--radius-md)] px-4"
            >
              {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </button>
          </form>
        </div>
      )}

      {subTab === "story" && (
        <div className="hero-surface hero-lattice relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-[var(--radius-lg)] p-4 sm:p-6">
          <div className="relative z-[1] space-y-1">
            <span className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--note)]">
              Stories at Your Level
            </span>
            <h2 className="font-display-serif m-0 text-[1.32rem] font-medium tracking-tight text-[var(--text)] sm:text-[1.48rem]">
              Story Maker
            </h2>
            <p className="m-0 text-[0.83rem] leading-relaxed text-[var(--muted)]">
              Creates a 6-line spoken dialogue built around words you know plus a few fresh expressions.
            </p>
          </div>

          <div className="relative z-[1] flex flex-wrap gap-2" role="group" aria-label="Story topic presets">
            {STORY_TOPIC_PRESETS.map((preset) => {
              const active = topic.trim().toLowerCase() === preset.topic.toLowerCase();
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setTopic(preset.topic)}
                  className={`inline-flex min-h-[44px] items-center rounded-full border px-3.5 py-1.5 text-[0.82rem] font-medium transition ${
                    active
                      ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--panel-soft)] text-[var(--text-soft)] hover:border-[var(--border-hover)] hover:bg-[var(--panel-raised)]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="relative z-[1] flex flex-col gap-2.5">
            <textarea
              aria-label="Story topic"
              rows={2}
              maxLength={120}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Describe a moment or everyday scene you want to practice…"
              lang="en"
              inputMode="text"
              autoCapitalize="sentences"
              autoCorrect="on"
              spellCheck
              enterKeyHint="done"
              className="min-h-[76px] w-full resize-none rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] px-3.5 py-3 text-[1rem] leading-snug text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent-line)]"
            />
            <button
              type="button"
              disabled={storyLoading || topic.trim().length < 2}
              onClick={() => void generateStory()}
              className="button button--primary min-h-[50px] w-full justify-center rounded-[var(--radius-md)] px-5 sm:w-auto sm:self-end"
            >
              {storyLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Create story
            </button>
          </div>

          {story && (
            <div className="relative z-[1] flex flex-col gap-3.5 animate-fade-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <h3 className="font-display-serif m-0 break-words text-[1.16rem] font-medium text-[var(--text)]">
                  <BidiText text={story.title} dir={textDir} />
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={hideEn}
                    onClick={() => setHideEn((v) => !v)}
                    className={`min-h-[44px] rounded-full border px-3.5 text-[0.78rem] font-medium transition ${
                      hideEn
                        ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "border-[var(--border)] bg-[var(--panel-soft)] text-[var(--text-soft)] hover:border-[var(--border-hover)] hover:bg-[var(--panel-raised)] hover:text-[var(--text)]"
                    }`}
                  >
                    {hideEn ? "Show EN" : "Hide EN"}
                  </button>
                  {hasHarakatFading && (
                    <button
                      type="button"
                      onClick={() => setShowPlainStory((v) => !v)}
                      className="min-h-[44px] rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-3.5 text-[0.78rem] font-medium text-[var(--text-soft)] transition hover:border-[var(--border-hover)] hover:bg-[var(--panel-raised)] hover:text-[var(--text)]"
                    >
                      {showPlainStory ? "Show vowels" : "Plain script"}
                    </button>
                  )}
                </div>
              </div>

              {story.targetWords?.length ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">
                    Focus words:
                  </span>
                  {story.targetWords.map((tw, idx) => (
                    <span
                      key={`${tw.plain || tw.ar}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[0.76rem]"
                    >
                      <span
                        className={`${textDir === "rtl" ? "arabic-inline " : ""}font-semibold text-[var(--text)]`}
                        dir={textDir}
                        lang={htmlLang}
                      >
                        {tw.ar}
                      </span>
                      {!hideEn && <span className="text-[var(--muted)]">{tw.en}</span>}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="space-y-2.5">
                {story.lines.map((line, i) => (
                  <div
                    key={i}
                    className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] px-3.5 py-3 sm:px-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-strong)]">
                        {line.speaker}
                      </div>
                      <SpeakButton
                        text={line.ar}
                        dialectId={dialectId}
                        variant="icon"
                        className="h-11 w-11 shrink-0"
                      />
                    </div>
                    <div
                      className={`mt-1 break-words ${
                        textDir === "rtl"
                          ? "text-[1.28rem] leading-[1.75]"
                          : "text-[1.06rem] leading-[1.55]"
                      } font-semibold text-[var(--text)]`}
                      dir={textDir}
                      lang={htmlLang}
                    >
                      <ClickableArabic
                        text={hasHarakatFading && showPlainStory ? line.plain : line.ar}
                        dir={textDir}
                        lang={htmlLang}
                        wordCharRegex={wordCharRegex}
                        onInspect={onInspectWord}
                      />
                    </div>
                    {showTranslit && line.tr && line.tr !== line.ar && (
                      <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                        {line.tr}
                      </div>
                    )}
                    {!hideEn && (
                      <div className="mt-0.5 text-[0.83rem] leading-relaxed text-[var(--text-soft)]">
                        {line.en}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {story.keyNotes?.length > 0 && (
                <div className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--note-line)] bg-[var(--note-soft)] p-3.5 text-[0.82rem] sm:p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--note)]">
                    Street Notes
                  </div>
                  <ul className="m-0 list-disc space-y-1 pl-4 text-[var(--text-soft)]">
                    {story.keyNotes.map((note, ni) => (
                      <li key={ni} className="leading-relaxed">
                        <BidiText text={note} dir={textDir} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-[var(--radius-md)] border border-[var(--note-line)] bg-[var(--note-soft)] p-3.5 text-[0.84rem] sm:p-4">
                <div className="font-semibold text-[var(--text)]">
                  Quick check:{" "}
                  <span className="font-normal text-[var(--text-soft)]">
                    <BidiText text={story.question.promptEn} dir={textDir} />
                  </span>
                </div>
                <div className="mt-2.5">
                  <button
                    type="button"
                    onClick={() => setShowStoryAnswer((v) => !v)}
                    className="min-h-[44px] w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-soft)] px-3.5 py-2 text-left text-[0.82rem] font-medium text-[var(--note)] transition hover:border-[var(--border-hover)] hover:bg-[var(--panel-raised)] sm:w-auto"
                  >
                    {showStoryAnswer ? (
                      <BidiText text={story.question.answerEn} dir={textDir} />
                    ) : (
                      "Reveal answer"
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

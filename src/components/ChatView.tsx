"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  BookmarkCheck,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquare,
  Mic,
  Send,
  Sparkles,
} from "lucide-react";
import type { ChatFeedback, DialectId } from "@/db/schema";
import { ClickableArabic } from "./ClickableArabic";
import { LiveVoicePanel, type LiveUnitSummary } from "./LiveVoicePanel";
import { SpeakButton } from "./SpeakButton";

interface ChatMessage {
  id?: string;
  role: "user" | "assistant";
  arabic?: string | null;
  arabicPlain?: string | null;
  translit?: string | null;
  english?: string | null;
  feedback?: ChatFeedback | null;
}

interface QuotaState {
  date: string;
  configured: boolean;
  limits: {
    flashCalls: number;
    flashTokens: number;
    decisionCalls: number;
    ttsLiteCalls: number;
    ttsFlashCalls: number;
    liveSessions: number | null;
    liveGuardEnabled: boolean;
  };
  usage: {
    flashCalls: number;
    flashTokens: number;
    flashCached: number;
    decisionCalls: number;
    decisionCached: number;
    ttsLiteCalls: number;
    ttsLiteCached: number;
    ttsFlashCalls: number;
    ttsFlashCached: number;
    ttsFlashFallbacks: number;
    liveSessions: number;
    cachedHits: number;
  };
}

interface StoryState {
  title: string;
  lines: Array<{ speaker: string; ar: string; plain: string; tr: string; en: string }>;
  keyNotes: string[];
  question: { promptEn: string; answerEn: string };
  cached?: boolean;
}

function BudgetRow({
  label,
  used,
  limit,
  cached,
  colorVar,
  softVar,
}: {
  label: string;
  used: number;
  limit: number;
  cached?: number;
  colorVar: string;
  softVar: string;
}) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
        <span className="text-[var(--text-soft)]">{label}</span>
        <span className="text-[var(--muted)]">
          {used}/{limit}
          {typeof cached === "number" && cached > 0 ? ` · ${cached} cached` : ""}
        </span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full"
        style={{ background: softVar }}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: colorVar }}
        />
      </div>
    </div>
  );
}

export function ChatView({
  dialectId,
  scenarios,
  onInspectWord,
  activeUnitId,
  units,
  initialScenarioSlug,
}: {
  dialectId: DialectId;
  scenarios: Array<{ id: string; title: string; setting: string; slug?: string }>;
  onInspectWord: (word: string) => void;
  activeUnitId?: string;
  units?: LiveUnitSummary[];
  initialScenarioSlug?: string;
}) {
  const [subTab, setSubTab] = useState<"live" | "roleplay" | "story">("live");
  const [quota, setQuota] = useState<QuotaState | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [scenarioId, setScenarioId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});

  const [topic, setTopic] = useState("ordering coffee and making weekend plans");
  const [story, setStory] = useState<StoryState | null>(null);
  const [storyLoading, setStoryLoading] = useState(false);
  const [showPlainStory, setShowPlainStory] = useState(false);
  const [showStoryAnswer, setShowStoryAnswer] = useState(false);

  const loadQuota = () => {
    fetch("/api/ai/quota")
      .then((r) => r.json())
      .then((d: QuotaState) => setQuota(d))
      .catch(() => undefined);
  };

  useEffect(() => {
    setMessages([]);
    setSessionId(undefined);
    setScenarioId("");
    setStory(null);
    setSavedKeys({});
    setError(null);
    loadQuota();
  }, [dialectId]);

  const sendTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setError(null);
    const text = input.trim();
    setInput("");
    setSending(true);
    try {
      const res = await fetch("/api/ai/chat", {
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
        setError(data.reply?.notice ?? data.error ?? "Failed to send message.");
        return;
      }
      setSessionId(data.sessionId);
      setMessages((prev) => [
        ...prev,
        { role: "user", arabicPlain: text, english: text, feedback: data.feedback },
        data.assistantMessage,
      ]);
      loadQuota();
    } catch {
      setError("Network error — could not send message.");
    } finally {
      setSending(false);
    }
  };

  const saveVocab = async (v: { ar: string; plain: string; tr: string; en: string }) => {
    const key = `${dialectId}:${v.plain || v.ar}`;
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
        setError("Could not save word to your FSRS queue.");
        return;
      }
      setSavedKeys((prev) => ({ ...prev, [key]: true }));
      setSavedNotice(`Saved "${v.en}" to your FSRS queue!`);
      setTimeout(() => setSavedNotice(null), 2600);
    } catch {
      setError("Network error — could not save word.");
    }
  };

  const generateStory = async () => {
    setError(null);
    setStoryLoading(true);
    setShowStoryAnswer(false);
    try {
      const res = await fetch("/api/ai/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dialectId, topic }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not generate story.");
        return;
      }
      setStory(data.story);
      loadQuota();
    } catch {
      setError("Network error — could not generate story.");
    } finally {
      setStoryLoading(false);
    }
  };

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[54rem] flex-col gap-4 animate-fade-up">
      {/* Sub-mode tabs: Voice Studio first (default, unlimited) */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="grid w-full grid-cols-3 gap-1 rounded-[16px] border border-[var(--border-strong)] bg-white/[0.03] p-1 sm:w-auto sm:inline-grid"
          role="tablist"
          aria-label="Conversation modes"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "live"}
            onClick={() => setSubTab("live")}
            className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] px-2 text-[0.8rem] font-semibold transition sm:px-4 sm:text-[0.82rem] ${
              subTab === "live"
                ? "border border-[var(--voice-line)] bg-[var(--voice-soft)] text-[var(--voice)]"
                : "border border-transparent text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Mic className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Voice</span>
            <span className="hidden sm:inline">Voice Studio</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "roleplay"}
            onClick={() => setSubTab("roleplay")}
            className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] px-2 text-[0.8rem] font-semibold transition sm:px-4 sm:text-[0.82rem] ${
              subTab === "roleplay"
                ? "border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                : "border border-transparent text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <MessageSquare className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Chat</span>
            <span className="hidden sm:inline">Text Chat</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "story"}
            onClick={() => setSubTab("story")}
            className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] px-2 text-[0.8rem] font-semibold transition sm:px-4 sm:text-[0.82rem] ${
              subTab === "story"
                ? "border border-[var(--note-line)] bg-[var(--note-soft)] text-[var(--note)]"
                : "border border-transparent text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Story</span>
            <span className="hidden sm:inline">i+1 Story</span>
          </button>
        </div>

        {savedNotice && (
          <span className="self-start rounded-full border border-[var(--correct-line)] bg-[var(--correct-soft)] px-3 py-1.5 font-mono text-[11px] text-[var(--correct-strong)] sm:self-auto">
            {savedNotice}
          </span>
        )}
      </div>

      {/* Collapsible AI Quota Headroom Drawer */}
      {quota && (
        <div className="surface-card overflow-hidden rounded-[14px] border border-[var(--border)] bg-white/[0.02]">
          <button
            type="button"
            onClick={() => setBudgetOpen((v) => !v)}
            aria-expanded={budgetOpen}
            className="flex min-h-[46px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-[11px] text-[var(--muted)] hover:text-[var(--text-soft)]"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-mono tabular-nums">
              <span className="voice-pill inline-flex items-center gap-1 rounded-full border border-[var(--voice-line)] bg-[var(--voice-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--voice)]">
                Live · Unlimited
              </span>
              <span>
                Flash {quota.usage.flashCalls}/{quota.limits.flashCalls}
              </span>
              <span>·</span>
              <span>
                Decision {quota.usage.decisionCalls}/{quota.limits.decisionCalls}
              </span>
              <span className="hidden sm:inline">· {quota.usage.cachedHits} cached</span>
            </div>
            {budgetOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" />
            )}
          </button>
          {budgetOpen && (
            <div className="space-y-3 border-t border-[var(--border)] px-3.5 py-3">
              {!quota.configured && (
                <div className="note-card rounded-[10px] border border-[var(--note-line)] bg-[var(--note-soft)] px-3 py-2 text-[0.76rem] text-[var(--note)]">
                  GEMINI_API_KEY is not configured yet — cached clips and stories stay available.
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--voice-line)] bg-[var(--voice-soft)] px-3 py-2 font-mono text-[11px]">
                <span className="font-semibold text-[var(--voice)]">Gemini 4 Live Voice</span>
                <span className="text-[var(--text)]">
                  Unlimited · {quota.usage.liveSessions} call
                  {quota.usage.liveSessions === 1 ? "" : "s"} today
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <BudgetRow
                  label="Flash-Lite calls"
                  used={quota.usage.flashCalls}
                  limit={quota.limits.flashCalls}
                  cached={quota.usage.flashCached}
                  colorVar="var(--accent)"
                  softVar="var(--accent-soft)"
                />
                <BudgetRow
                  label="Flash-Lite tokens"
                  used={quota.usage.flashTokens}
                  limit={quota.limits.flashTokens}
                  colorVar="var(--accent)"
                  softVar="var(--accent-soft)"
                />
                <BudgetRow
                  label="Decision-2"
                  used={quota.usage.decisionCalls}
                  limit={quota.limits.decisionCalls}
                  cached={quota.usage.decisionCached}
                  colorVar="var(--correct)"
                  softVar="var(--correct-soft)"
                />
                <BudgetRow
                  label="TTS-Lite"
                  used={quota.usage.ttsLiteCalls}
                  limit={quota.limits.ttsLiteCalls}
                  cached={quota.usage.ttsLiteCached}
                  colorVar="var(--voice)"
                  softVar="var(--voice-soft)"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2 font-mono text-[11px] tabular-nums text-[var(--muted)]">
                <span>
                  TTS-Flash fallback {quota.usage.ttsFlashCalls}/{quota.limits.ttsFlashCalls}
                </span>
                <span className="text-[var(--correct-strong)]">
                  {quota.usage.cachedHits} cache hit{quota.usage.cachedHits === 1 ? "" : "s"} today
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-[12px] border border-[var(--error-line)] bg-[var(--error-soft)] px-4 py-3 text-[0.84rem] text-[var(--error-strong)]">
          {error}
        </div>
      )}

      {subTab === "live" && (
        <LiveVoicePanel
          dialectId={dialectId}
          liveUsed={quota?.usage.liveSessions ?? 0}
          onSessionStarted={loadQuota}
          activeUnitId={activeUnitId}
          units={units}
          onInspectWord={onInspectWord}
          initialScenarioSlug={initialScenarioSlug}
        />
      )}

      {subTab === "roleplay" && (
        <div className="surface-card flex flex-col gap-4 rounded-[20px] border border-[var(--border)] bg-[var(--panel)] p-4 sm:p-6">
          <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="m-0 text-[1.12rem] font-semibold text-[var(--text)]">
                {dialectId === "shami" ? "Shami" : "Algerian Darja"} Tutor Chat
              </h2>
              <p className="m-0 mt-0.5 text-[0.78rem] text-[var(--muted)]">
                Strict anti-Fusha coaching with <code className="font-mono">gemini-3.5-flash-lite</code> &amp; response caching.
              </p>
            </div>
            <select
              aria-label="Choose roleplay scenario"
              value={scenarioId}
              onChange={(e) => {
                setScenarioId(e.target.value);
                setMessages([]);
                setSessionId(undefined);
              }}
              className="min-h-[48px] w-full rounded-[12px] border border-[var(--border-strong)] bg-black/70 px-3.5 text-[1rem] text-[var(--text-soft)] focus:border-[var(--accent)] focus:outline-none sm:w-auto sm:min-w-[12rem]"
            >
              <option value="">Free café chat</option>
              {scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-h-[16rem] max-h-[28rem] flex-col gap-3 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <span
                  className="arabic-inline mb-2 text-[2rem] leading-[1.75] text-[var(--accent)]"
                  lang="ar"
                >
                  {dialectId === "shami" ? "يَلَّا، كِيفَك اليُوم؟" : "وَاش رَاك، لَابَاس؟"}
                </span>
                <p className="m-0 max-w-[26rem] text-[0.84rem] leading-relaxed text-[var(--muted)]">
                  Reply in Arabic or Arabizi (even broken!). Get instant naturalness coaching, dialect-leak checks, and 1-tap FSRS saving.
                </p>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex max-w-[92%] flex-col gap-1.5 rounded-[16px] border p-3.5 ${
                    m.role === "user"
                      ? "ml-auto border-[var(--accent-line)] bg-[var(--accent-soft)]"
                      : "mr-auto border-[var(--border-glass)] bg-white/[0.035]"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <>
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1 text-[1.32rem] font-semibold leading-[1.75] text-[var(--text)]">
                          <ClickableArabic text={m.arabic ?? ""} onInspect={onInspectWord} />
                        </div>
                        {m.arabic && (
                          <SpeakButton
                            text={m.arabic}
                            dialectId={dialectId}
                            variant="icon"
                            className="h-11 w-11"
                          />
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--accent-strong)]">
                        {m.translit}
                      </div>
                      <div className="text-[0.82rem] leading-relaxed text-[var(--text-soft)]">
                        {m.english}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="break-words text-[0.95rem] leading-[1.75] text-[var(--text)]" dir="auto">
                        {m.arabicPlain}
                      </div>
                      {m.feedback && (
                        <div className="mt-1.5 space-y-2 border-t border-white/10 pt-2.5 text-[0.78rem]">
                          <div className="flex flex-wrap gap-1.5">
                            {typeof m.feedback.naturalnessScore === "number" && (
                              <span className="rounded-full border border-[var(--correct-line)] bg-[var(--correct-soft)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--correct-strong)]">
                                naturalness {m.feedback.naturalnessScore}/10
                              </span>
                            )}
                            {m.feedback.fushaLeaks?.length ? (
                              <span className="rounded-full border border-[var(--error-line)] bg-[var(--error-soft)] px-2.5 py-0.5 text-[10px] text-[var(--error-strong)]">
                                Fusha leak: {m.feedback.fushaLeaks.join(", ")}
                              </span>
                            ) : null}
                            {m.feedback.dialectLeaks?.length ? (
                              <span className="rounded-full border border-[var(--note-line)] bg-[var(--note-soft)] px-2.5 py-0.5 text-[10px] text-[var(--note)]">
                                Dialect leak: {m.feedback.dialectLeaks.join(", ")}
                              </span>
                            ) : null}
                          </div>
                          {m.feedback.corrections?.map((c, ci) => (
                            <div key={ci} className="leading-[1.75] text-[var(--text-soft)]" dir="auto">
                              <span className="line-through opacity-65">{c.original}</span> →{" "}
                              <strong className="text-[var(--accent-strong)]">{c.better}</strong>{" "}
                              <span className="text-[var(--muted)]">({c.reason})</span>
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
                                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] transition ${
                                      isSaved
                                        ? "border-[var(--correct-line)] bg-[var(--correct-soft)] text-[var(--correct-strong)]"
                                        : "border-[var(--accent-line)] bg-black/50 text-[var(--text)] hover:bg-[var(--accent-soft)]"
                                    }`}
                                  >
                                    {isSaved ? (
                                      <BookmarkCheck className="h-3.5 w-3.5 shrink-0" />
                                    ) : (
                                      <BookmarkPlus className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                                    )}
                                    <span className="arabic-inline leading-[1.6]" lang="ar">
                                      {v.ar}
                                    </span>
                                    <span className="text-[var(--muted)]">{v.en}</span>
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

          <form onSubmit={sendTurn} className="flex items-stretch gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                dialectId === "shami"
                  ? "Arabic or Arabizi (e.g. mar7aba, baddi 2ahwe)"
                  : "Arabic or Arabizi (e.g. salam, rani 7ab 9ahwa)"
              }
              className="min-h-[48px] min-w-0 flex-1 rounded-[12px] border border-[var(--border-strong)] bg-black/70 px-3.5 py-2.5 text-[1rem] text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="button button--primary min-h-[48px] min-w-[48px] shrink-0 px-4"
            >
              {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </button>
          </form>
        </div>
      )}

      {subTab === "story" && (
        <div className="surface-card flex flex-col gap-4 rounded-[20px] border border-[var(--border)] bg-[var(--panel)] p-4 sm:p-6">
          <div>
            <h2 className="m-0 text-[1.12rem] font-semibold text-[var(--text)]">
              i+1 Story Factory
            </h2>
            <p className="m-0 mt-1 text-[0.82rem] leading-relaxed text-[var(--muted)]">
              Builds a 6-line spoken dialogue using words you know plus fresh Tier-1 targets. Cached for 30 days.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              aria-label="Story topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="min-h-[48px] min-w-0 flex-1 rounded-[12px] border border-[var(--border-strong)] bg-black/70 px-3.5 py-2.5 text-[1rem] text-[var(--text)] focus:border-[var(--note)] focus:outline-none"
            />
            <button
              type="button"
              disabled={storyLoading}
              onClick={() => void generateStory()}
              className="button button--primary min-h-[48px] shrink-0 justify-center px-5"
            >
              {storyLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Generate
            </button>
          </div>

          {story && (
            <div className="flex flex-col gap-3.5 animate-fade-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <h3 className="m-0 text-[1.05rem] font-semibold text-[var(--text)]">
                  {story.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowPlainStory((v) => !v)}
                  className="min-h-[40px] rounded-full border border-[var(--border-strong)] bg-white/[0.04] px-3.5 text-[0.78rem] font-medium text-[var(--text-soft)] hover:text-[var(--text)]"
                >
                  {showPlainStory ? "Show harakat" : "Plain mode"}
                </button>
              </div>

              <div className="space-y-2.5">
                {story.lines.map((line, i) => (
                  <div
                    key={i}
                    className="surface-card rounded-[14px] border border-[var(--border)] bg-black/40 px-3.5 py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-strong)]">
                        {line.speaker}
                      </div>
                      <SpeakButton
                        text={line.ar}
                        dialectId={dialectId}
                        variant="icon"
                        className="h-11 w-11"
                      />
                    </div>
                    <div className="mt-1 text-[1.28rem] font-semibold leading-[1.75] text-[var(--text)]">
                      <ClickableArabic
                        text={showPlainStory ? line.plain : line.ar}
                        onInspect={onInspectWord}
                      />
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[var(--muted)]">
                      {line.tr}
                    </div>
                    <div className="mt-0.5 text-[0.82rem] leading-relaxed text-[var(--text-soft)]">
                      {line.en}
                    </div>
                  </div>
                ))}
              </div>

              {story.keyNotes?.length > 0 && (
                <div className="note-card space-y-1.5 rounded-[14px] border border-[var(--note-line)] bg-[var(--note-soft)] p-3.5 text-[0.82rem]">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--note)]">
                    Street Notes
                  </div>
                  <ul className="m-0 list-disc space-y-1 pl-4 text-[var(--text-soft)]">
                    {story.keyNotes.map((note, ni) => (
                      <li key={ni} className="leading-relaxed">
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="note-card rounded-[14px] border border-[var(--note-line)] bg-[var(--note-soft)] p-3.5 text-[0.84rem]">
                <div className="font-semibold text-[var(--text)]">
                  Comprehension check:{" "}
                  <span className="font-normal text-[var(--text-soft)]">
                    {story.question.promptEn}
                  </span>
                </div>
                <div className="mt-2.5">
                  <button
                    type="button"
                    onClick={() => setShowStoryAnswer((v) => !v)}
                    className="min-h-[44px] w-full rounded-[12px] border border-[var(--note-line)] bg-black/45 px-3.5 py-2 text-left text-[0.82rem] font-medium text-[var(--note)] transition hover:bg-black/60 sm:w-auto"
                  >
                    {showStoryAnswer ? story.question.answerEn : "Reveal answer"}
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

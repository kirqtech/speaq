"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  BookmarkPlus,
  Loader2,
  Mic,
  Send,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import type { ChatFeedback, DialectId } from "@/db/schema";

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
    decisionCalls: number;
    liveSessions: number;
    totalTokens: number;
  };
  usage: {
    flashCalls: number;
    flashCached: number;
    decisionCalls: number;
    decisionCached: number;
    liveSessions: number;
    totalTokens: number;
  };
}

interface StoryState {
  title: string;
  lines: Array<{ speaker: string; ar: string; plain: string; tr: string; en: string }>;
  keyNotes: string[];
  question: { promptEn: string; answerEn: string };
  cached?: boolean;
}

export function ChatView({
  dialectId,
  scenarios,
}: {
  dialectId: DialectId;
  scenarios: Array<{ id: string; title: string; setting: string }>;
}) {
  const [subTab, setSubTab] = useState<"roleplay" | "story" | "live">("roleplay");
  const [quota, setQuota] = useState<QuotaState | null>(null);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [scenarioId, setScenarioId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [topic, setTopic] = useState("ordering coffee and making weekend plans");
  const [story, setStory] = useState<StoryState | null>(null);
  const [storyLoading, setStoryLoading] = useState(false);
  const [showPlainStory, setShowPlainStory] = useState(false);
  const [showStoryAnswer, setShowStoryAnswer] = useState(false);

  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);

  const loadQuota = () => {
    fetch("/api/ai/quota")
      .then((r) => r.json())
      .then((d) => setQuota(d))
      .catch(() => undefined);
  };

  useEffect(() => {
    setMessages([]);
    setSessionId(undefined);
    setScenarioId("");
    setStory(null);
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
    } finally {
      setSending(false);
    }
  };

  const saveVocab = async (v: { ar: string; plain: string; tr: string; en: string }) => {
    const res = await fetch("/api/lexemes/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dialectId,
        arabic: v.ar,
        plain: v.plain,
        translit: v.tr,
        en: v.en,
      }),
    });
    if (res.ok) {
      setSavedNotice(`Saved "${v.en}" to your FSRS review queue!`);
      setTimeout(() => setSavedNotice(null), 2600);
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
    } finally {
      setStoryLoading(false);
    }
  };

  const requestLiveToken = async () => {
    setError(null);
    setLiveLoading(true);
    setLiveStatus(null);
    try {
      const res = await fetch("/api/ai/live-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dialectId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.notice ?? data.error ?? "Quota reached or live unavailable.");
        return;
      }
      setLiveStatus(
        `Single-use ephemeral token minted for ${data.model} (expires ${new Date(data.expiresAt).toLocaleTimeString()}). Ready for mic WebSocket binding.`
      );
      loadQuota();
    } finally {
      setLiveLoading(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[54rem] flex-col gap-4 animate-fade-up">
      {/* AI Quota Guard Banner */}
      <div className="nateq-card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[0.75rem]">
        <div className="flex items-center gap-2 text-[var(--text-soft)]">
          <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
          <span className="font-medium">AI Studio Quota Guard</span>
          <span className="hidden text-[var(--muted)] sm:inline">
            (Cached responses cost 0 quota)
          </span>
        </div>
        {quota && (
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
            <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5">
              flash <strong className="text-[var(--accent-strong)]">{quota.usage.flashCalls}</strong>/{quota.limits.flashCalls}
            </span>
            <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5">
              decision <strong className="text-[var(--accent-strong)]">{quota.usage.decisionCalls}</strong>/{quota.limits.decisionCalls}
            </span>
            <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5">
              live <strong className="text-[var(--accent-strong)]">{quota.usage.liveSessions}</strong>/{quota.limits.liveSessions}
            </span>
            <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5 text-[var(--muted)]">
              hits {quota.usage.flashCached + quota.usage.decisionCached}
            </span>
          </div>
        )}
      </div>

      {/* Sub-mode tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="mode-tabs">
          <button
            type="button"
            onClick={() => setSubTab("roleplay")}
            className={`mode-tab ${subTab === "roleplay" ? "is-active" : ""}`}
          >
            <Sparkles className="h-3.5 w-3.5" /> Roleplay
          </button>
          <button
            type="button"
            onClick={() => setSubTab("story")}
            className={`mode-tab ${subTab === "story" ? "is-active" : ""}`}
          >
            <BookOpen className="h-3.5 w-3.5" /> i+1 Story
          </button>
          <button
            type="button"
            onClick={() => setSubTab("live")}
            className={`mode-tab ${subTab === "live" ? "is-active" : ""}`}
          >
            <Mic className="h-3.5 w-3.5" /> Live Voice
          </button>
        </div>

        {savedNotice && (
          <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1 font-mono text-[11px] text-[var(--accent-strong)]">
            {savedNotice}
          </span>
        )}
      </div>

      {error && (
        <div className="rounded-[12px] border border-[var(--error-line)] bg-[var(--error-soft)] px-4 py-2.5 text-[0.8rem] text-[var(--error-strong)]">
          {error}
        </div>
      )}

      {subTab === "roleplay" && (
        <div className="nateq-stage flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
            <div>
              <h2 className="m-0 text-[1.1rem] font-semibold">
                {dialectId === "shami" ? "Shami" : "Algerian Darja"} Tutor Chat
              </h2>
              <p className="m-0 text-[0.76rem] text-[var(--muted)]">
                Powered by <code className="font-mono">gemini-3.5-flash-lite</code> with strict anti-Fusha prompting &amp; caching.
              </p>
            </div>
            <select
              value={scenarioId}
              onChange={(e) => {
                setScenarioId(e.target.value);
                setMessages([]);
                setSessionId(undefined);
              }}
              className="rounded-full border border-[var(--border-strong)] bg-black/70 px-3 py-1.5 text-[0.78rem] text-[var(--text-soft)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="">Free café chat</option>
              {scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-h-[16rem] max-h-[26rem] flex-col gap-3 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <span className="arabic-inline mb-2 text-[2rem] text-[var(--accent)]" lang="ar">
                  {dialectId === "shami" ? "يَلَّا، كِيفَك اليُوم؟" : "وَاش رَاك، لَابَاس؟"}
                </span>
                <p className="m-0 max-w-[26rem] text-[0.8rem] text-[var(--muted)]">
                  Reply in Arabic OR Arabizi (even broken!). You&apos;ll get instant naturalness coaching, dialect-leak checks, and 1-tap vocab saving.
                </p>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col gap-1.5 rounded-[14px] border p-3.5 ${
                    m.role === "user"
                      ? "ml-auto max-w-[90%] border-[var(--accent-line)] bg-[var(--accent-soft)]"
                      : "mr-auto max-w-[90%] border-[var(--border-glass)] bg-white/[0.03]"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <>
                      <div className="arabic-inline text-[1.3rem] font-semibold text-[var(--text)]" lang="ar">
                        {m.arabic}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--accent-strong)]">{m.translit}</div>
                      <div className="text-[0.78rem] text-[var(--text-soft)]">{m.english}</div>
                    </>
                  ) : (
                    <>
                      <div className="text-[0.9rem] text-[var(--text)]">{m.arabicPlain}</div>
                      {m.feedback && (
                        <div className="mt-1.5 border-t border-white/10 pt-2 text-[0.74rem]">
                          {typeof m.feedback.naturalnessScore === "number" && (
                            <span className="mr-2 rounded-full bg-black/50 px-2 py-0.5 font-mono text-[10px] text-[var(--accent-strong)]">
                              naturalness {m.feedback.naturalnessScore}/10
                            </span>
                          )}
                          {m.feedback.fushaLeaks?.length ? (
                            <span className="mr-2 rounded-full bg-[var(--error-soft)] px-2 py-0.5 text-[10px] text-[var(--error-strong)]">
                              Fusha leak: {m.feedback.fushaLeaks.join(", ")}
                            </span>
                          ) : null}
                          {m.feedback.dialectLeaks?.length ? (
                            <span className="rounded-full bg-[var(--warn-soft)] px-2 py-0.5 text-[10px] text-amber-300">
                              Dialect leak: {m.feedback.dialectLeaks.join(", ")}
                            </span>
                          ) : null}
                          {m.feedback.corrections?.map((c, ci) => (
                            <div key={ci} className="mt-1 text-[var(--text-soft)]">
                              <span className="line-through opacity-60">{c.original}</span> →{" "}
                              <strong className="text-[var(--accent-strong)]">{c.better}</strong>{" "}
                              <span className="text-[var(--muted)]">({c.reason})</span>
                            </div>
                          ))}
                          {m.feedback.saveableVocab?.length ? (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {m.feedback.saveableVocab.map((v, vi) => (
                                <button
                                  key={vi}
                                  type="button"
                                  onClick={() => void saveVocab(v)}
                                  className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-line)] bg-black/50 px-2.5 py-0.5 text-[11px] text-[var(--text)] hover:bg-[var(--accent-soft)]"
                                >
                                  <BookmarkPlus className="h-3 w-3 text-[var(--accent)]" />
                                  <span className="arabic-inline" lang="ar">{v.ar}</span>
                                  <span className="text-[var(--muted)]">{v.en}</span>
                                </button>
                              ))}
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

          <form onSubmit={sendTurn} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                dialectId === "shami"
                  ? "Type Shami in Arabic or Arabizi (e.g. mar7aba, baddi 2ahwe)..."
                  : "Type Darja in Arabic or Arabizi (e.g. salam, rani 7ab 9ahwa)..."
              }
              className="flex-1 rounded-[12px] border border-[var(--border-strong)] bg-black/70 px-3.5 py-2.5 text-[0.9rem] text-[var(--text)] placeholder:text-[var(--muted)]/55 focus:border-[var(--accent)] focus:outline-none"
            />
            <button type="submit" disabled={sending || !input.trim()} className="button button--primary px-4">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      )}

      {subTab === "story" && (
        <div className="nateq-stage flex flex-col gap-4 p-5 sm:p-6">
          <div>
            <h2 className="m-0 text-[1.1rem] font-semibold">i+1 Micro-Story Generator</h2>
            <p className="m-0 mt-1 text-[0.78rem] text-[var(--muted)]">
              Builds a 6-line spoken dialogue using words you&apos;ve already practiced plus fresh Tier-1 targets. Cached in Postgres for 30 days.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="flex-1 rounded-[12px] border border-[var(--border-strong)] bg-black/70 px-3.5 py-2.5 text-[0.88rem] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="button"
              disabled={storyLoading}
              onClick={() => void generateStory()}
              className="button button--primary"
            >
              {storyLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate
            </button>
          </div>

          {story && (
            <div className="nateq-card flex flex-col gap-3 p-4 animate-fade-up">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                <h3 className="m-0 text-[1rem] font-semibold">{story.title}</h3>
                <button
                  type="button"
                  onClick={() => setShowPlainStory((v) => !v)}
                  className="rounded-full border border-[var(--border)] px-2.5 py-0.5 text-[11px] text-[var(--text-soft)]"
                >
                  {showPlainStory ? "Show harakat" : "Strip harakat"}
                </button>
              </div>
              {story.lines.map((line, i) => (
                <div key={i} className="rounded-lg bg-black/35 px-3.5 py-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {line.speaker}
                  </div>
                  <div className="arabic-inline mt-0.5 text-[1.25rem] font-semibold text-[var(--text)]" lang="ar">
                    {showPlainStory ? line.plain : line.ar}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--muted)]">{line.tr}</div>
                  <div className="text-[0.78rem] text-[var(--text-soft)]/85">{line.en}</div>
                </div>
              ))}
              <div className="rounded-lg border border-[var(--accent-line)] bg-[var(--accent-soft)] p-3 text-[0.8rem]">
                <strong>Comprehension check:</strong> {story.question.promptEn}
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={() => setShowStoryAnswer((v) => !v)}
                    className="button button--ghost button--small"
                  >
                    {showStoryAnswer ? story.question.answerEn : "Reveal answer"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === "live" && (
        <div className="nateq-stage flex flex-col items-center gap-4 p-7 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]">
            <Mic className="h-6 w-6" />
          </div>
          <div>
            <h2 className="m-0 text-[1.2rem] font-semibold">
              Live Voice Partner (<code className="font-mono text-[0.95rem]">gemini-4-live</code>)
            </h2>
            <p className="mx-auto mt-1.5 max-w-[30rem] text-[0.82rem] leading-relaxed text-[var(--muted)]">
              Uses single-use ephemeral tokens (<code className="font-mono">v1alpha</code>) locked to{" "}
              <code className="font-mono">gemini-4-live</code> and capped at{" "}
              {quota?.limits.liveSessions ?? 4} sessions/day so your AI Studio key stays safe and never leaks to the browser.
            </p>
          </div>
          <button
            type="button"
            disabled={liveLoading}
            onClick={() => void requestLiveToken()}
            className="button button--primary"
          >
            {liveLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic className="h-4 w-4" />}
            Mint ephemeral Live token
          </button>
          {liveStatus && (
            <p className="m-0 max-w-[34rem] rounded-[12px] border border-[var(--accent-line)] bg-[var(--accent-soft)] px-4 py-2.5 font-mono text-[11px] text-[var(--accent-strong)]">
              {liveStatus}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

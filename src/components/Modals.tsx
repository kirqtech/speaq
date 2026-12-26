"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, Download, Loader2, LogOut, Upload, X } from "lucide-react";
import type { DialectId } from "@/db/schema";
import {
  DIALECT_META,
  type ArabicFont,
  type HarakatMode,
  type UserPrefsDTO,
} from "@/lib/types-client";

const DIALECT_BRAND: Record<
  DialectId,
  { color: string; region: string; description: string; markers: string[] }
> = {
  algerian: {
    color: "#df7d54",
    region: "Algiers · Central Darja",
    description: "Everyday Algiers spoken Arabic with Maghrebi verbs and split negation.",
    markers: ["رَانِي", "تْعَيِّش", "تَاع", "وَاش"],
  },
  shami: {
    color: "#1ea67a",
    region: "Damascus · Beirut · Amman",
    description: "Urban Levantine spoken Arabic with 2,500+ everyday phrases.",
    markers: ["بِدِّي", "عَم", "مُش", "هَلَّق"],
  },
};

interface QuotaResponse {
  date: string;
  configured: boolean;
  limits: {
    flashCalls: number;
    decisionCalls: number;
    ttsLiteCalls: number;
    ttsFlashCalls: number;
    liveSessions: number | null;
  };
  usage: {
    flashCalls: number;
    decisionCalls: number;
    ttsLiteCalls: number;
    ttsFlashCalls: number;
    liveSessions: number;
  };
}

function UsageBar({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number;
}) {
  const safeLimit = Math.max(0, limit);
  const pct = safeLimit > 0 ? Math.min(100, Math.round((used / safeLimit) * 100)) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[0.76rem]">
        <span className="text-[var(--text-soft)]">{label}</span>
        <span className="font-mono text-[11px] tabular-nums text-[var(--muted)]">
          {used} / {safeLimit}
        </span>
      </div>
      <div className="progress-track">
        <span className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Dialect Switcher Modal (Alt+D / Ctrl+K)
   -------------------------------------------------------------------------- */
export function DialectModal({
  open,
  activeDialect,
  onSelect,
  onClose,
}: {
  open: boolean;
  activeDialect: DialectId;
  onSelect: (d: DialectId) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const list: DialectId[] = ["algerian", "shami"];

  return (
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="overlay-surface animate-sheet-up sm:animate-fade-up w-full max-w-[32rem] rounded-t-[24px] p-5 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))] sm:rounded-[18px] sm:p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Select dialect"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" />

        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="m-0 text-[10.5px] font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
              Separate Progress
            </p>
            <h2 className="font-display-serif m-0 mt-0.5 text-[1.5rem] font-normal text-[var(--text)]">
              Select dialect
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-button min-h-[44px] min-w-[44px]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {list.map((id) => {
            const m = DIALECT_META[id];
            const b = DIALECT_BRAND[id];
            const active = id === activeDialect;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelect(id);
                  onClose();
                }}
                className="nateq-card flex min-h-[96px] flex-col gap-1.5 rounded-[14px] p-4 text-left transition-colors"
                style={
                  active
                    ? {
                        borderColor: `color-mix(in srgb, ${b.color} 55%, transparent)`,
                        background: `color-mix(in srgb, ${b.color} 11%, var(--panel))`,
                      }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{
                        background: b.color,
                        boxShadow: active ? `0 0 12px ${b.color}` : "none",
                      }}
                    />
                    <span className="text-[0.98rem] font-semibold text-[var(--text)]">{m.name}</span>
                    <span
                      className="arabic-inline text-[1.05rem] text-[var(--muted)]"
                      lang="ar"
                      dir="rtl"
                    >
                      {m.nativeName}
                    </span>
                  </div>
                  {active && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-on-accent)]"
                      style={{ background: b.color }}
                    >
                      Active
                    </span>
                  )}
                </div>
                <div className="text-[11.5px] text-[var(--muted)]">
                  <span>{b.region}</span>
                </div>
                <p className="m-0 mt-0.5 text-[0.79rem] leading-relaxed text-[var(--text-soft)]/85">
                  {b.description}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {b.markers.map((mk) => (
                    <span
                      key={mk}
                      dir="rtl"
                      lang="ar"
                      className="arabic-inline rounded-full border border-[var(--border)] bg-white/[0.03] px-2.5 py-0.5 text-[0.82rem] font-medium text-[var(--text-soft)]"
                    >
                      {mk}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 hidden justify-end gap-3 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--muted)] sm:flex">
          <span>
            <kbd>Alt+D</kbd> switch anytime
          </span>
          <span>
            <kbd>Esc</kbd> close
          </span>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Arabic Typeface Switcher Modal
   -------------------------------------------------------------------------- */
const FONT_OPTIONS: Array<{ id: ArabicFont; name: string; desc: string; previewClass: string }> = [
  {
    id: "modern",
    name: "Modern",
    desc: "IBM Plex Sans Arabic — crisp vowels for fast reading",
    previewClass: "font-[var(--font-arabic-modern)]",
  },
  {
    id: "classical",
    name: "Classical",
    desc: "Amiri Naskh — bookish serif, clear diacritics",
    previewClass: "font-[var(--font-arabic-classical)] text-[1.6rem] sm:text-[1.75rem]",
  },
  {
    id: "display",
    name: "Display",
    desc: "Readex Pro — bold geometric UI shapes",
    previewClass: "font-[var(--font-arabic-display)]",
  },
];

export function FontModal({
  open,
  currentFont,
  onSelect,
  onClose,
}: {
  open: boolean;
  currentFont: ArabicFont;
  onSelect: (f: ArabicFont) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="overlay-surface animate-sheet-up sm:animate-fade-up w-full max-w-[33rem] rounded-t-[24px] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] sm:rounded-[18px] sm:p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Choose Arabic typeface"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" />

        <div className="mb-3 flex items-start justify-between gap-4">
          <div>
            <p className="m-0 text-[10.5px] font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
              Arabic Typography
            </p>
            <h2 className="font-display-serif m-0 mt-0.5 text-[1.5rem] font-normal text-[var(--text)]">
              Choose a typeface
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-button min-h-[44px] min-w-[44px]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-[0.82rem] leading-relaxed text-[var(--muted)]">
          Tuned for vowel clarity and reading speed. Changes apply immediately and save to your profile.
        </p>

        <div className="flex flex-col gap-2.5">
          {FONT_OPTIONS.map((opt) => {
            const selected = opt.id === currentFont;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect(opt.id)}
                className={`nateq-card grid min-h-[68px] grid-cols-[auto_1fr_auto] items-center gap-3.5 rounded-[14px] p-3 text-left ${
                  selected ? "nateq-card-active" : "nateq-card-hover"
                }`}
              >
                <div
                  className={`grid h-[3.2rem] w-[4.6rem] place-items-center rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-[1.7rem] font-semibold text-[var(--text)] ${opt.previewClass}`}
                  lang="ar"
                  dir="rtl"
                >
                  أَهْلًا
                </div>
                <div>
                  <div className="text-[0.9rem] font-semibold text-[var(--text)]">{opt.name}</div>
                  <div className="text-[0.74rem] text-[var(--muted)]">{opt.desc}</div>
                </div>
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full border ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--ink-on-accent)]"
                      : "border-white/15 bg-[var(--bg)]/50 text-transparent"
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[2.5]" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Switch Row helper — accessible 44px .speaq-switch toggle inside >= 56px row
   -------------------------------------------------------------------------- */
function SettingSwitchRow({
  id,
  title,
  description,
  checked,
  onToggle,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      onClick={onToggle}
      className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
    >
      <div id={id} className="min-w-0">
        <div className="text-[0.86rem] font-medium text-[var(--text)]">{title}</div>
        <div className="text-[0.73rem] text-[var(--muted)]">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className="speaq-switch"
      />
    </div>
  );
}

/* --------------------------------------------------------------------------
   Right Drawer (Desktop) / Bottom Sheet (Mobile): Cheat Sheet + Settings
   -------------------------------------------------------------------------- */
export function ReferenceSheet({
  open,
  initialTab,
  prefs,
  username,
  onUpdatePrefs,
  onLogout,
  onClose,
}: {
  open: boolean;
  initialTab: "legend" | "settings";
  prefs: UserPrefsDTO;
  username: string;
  onUpdatePrefs: (patch: Partial<UserPrefsDTO>) => Promise<void>;
  onLogout: () => Promise<void>;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"legend" | "settings">(initialTab);
  const [syncText, setSyncText] = useState("");
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [quota, setQuota] = useState<QuotaResponse | null>(null);
  const [quotaLoading, setQuotaLoading] = useState(false);
  const [quotaError, setQuotaError] = useState<string | null>(null);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isAlgerian = prefs.activeDialect === "algerian";

  const fetchQuota = () => {
    setQuotaLoading(true);
    setQuotaError(null);
    fetch("/api/ai/quota")
      .then((res) => {
        if (!res.ok) throw new Error("Unable to load usage");
        return res.json() as Promise<QuotaResponse>;
      })
      .then((d) => setQuota(d))
      .catch(() => setQuotaError("Couldn't load today's AI usage right now."))
      .finally(() => setQuotaLoading(false));
  };

  const handleImportNateq = async () => {
    setSyncStatus(null);
    try {
      const parsed = JSON.parse(syncText);
      const res = await fetch("/api/nateq/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nateqMastery: parsed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSyncStatus(data.error ?? "Import failed.");
        return;
      }
      setSyncStatus(`Matched ${data.matched} Shami items · added ${data.seeded} reading cards.`);
    } catch {
      setSyncStatus("Paste valid JSON exported from Nateq.");
    }
  };

  const handleExportNateq = async () => {
    setSyncStatus(null);
    const res = await fetch("/api/nateq/sync");
    const data = await res.json();
    if (!res.ok) {
      setSyncStatus("Export failed.");
      return;
    }
    const jsonStr = JSON.stringify(data.nateq_mastery, null, 2);
    setSyncText(jsonStr);
    await navigator.clipboard?.writeText(jsonStr).catch(() => undefined);
    setSyncStatus(`Copied ${data.exportedCount} entries to clipboard.`);
  };

  const voiceAudioUsed = quota
    ? quota.usage.ttsLiteCalls + quota.usage.ttsFlashCalls
    : 0;
  const voiceAudioLimit = quota
    ? quota.limits.ttsLiteCalls + quota.limits.ttsFlashCalls
    : 0;

  return (
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end"
      onClick={onClose}
    >
      <div
        className="overlay-surface animate-sheet-up sm:animate-drawer-in flex max-h-[90dvh] w-full flex-col rounded-t-[24px] border-t border-[var(--top-border)] sm:h-full sm:max-h-none sm:max-w-[29rem] sm:rounded-none sm:border-t-0 sm:border-l"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Cheat sheet and settings"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/15 sm:hidden" />

        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5 sm:py-4">
          <div className="mode-tabs">
            <button
              type="button"
              onClick={() => setTab("legend")}
              className={`mode-tab min-h-[40px] ${tab === "legend" ? "is-active" : ""}`}
            >
              Cheat sheet
            </button>
            <button
              type="button"
              onClick={() => setTab("settings")}
              className={`mode-tab min-h-[40px] ${tab === "settings" ? "is-active" : ""}`}
            >
              Settings
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-button min-h-[44px] min-w-[44px]"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-5 py-5 pb-[max(2.75rem,env(safe-area-inset-bottom,0px))]">
          {tab === "legend" ? (
            <div className="flex flex-col gap-5 text-[0.82rem]">
              <p className="m-0 leading-relaxed text-[var(--muted)]">
                Type Arabizi directly (or switch to Arabic keyboard). Press <kbd>?</kbd> in any drill for a hint, <kbd>Alt+F</kbd> for Invisible Ink, <kbd>Alt+D</kbd> to switch dialect.
              </p>

              <div className="nateq-card p-3.5">
                <h3 className="m-0 mb-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Numbers &amp; Gutturals
                </h3>
                <div className="grid grid-cols-2 gap-2 font-mono text-[0.78rem]">
                  {[
                    ["ء أ إ ؤ ئ", "2 / '"],
                    ["ع", "3"],
                    ["ح", "7 / H"],
                    ["خ", "kh / 5 / 7'"],
                    ["غ", "gh / 8 / 3'"],
                    ["ق", isAlgerian ? "9 / g / q" : "q / 2 / 9"],
                  ].map(([ar, key]) => (
                    <div
                      key={ar}
                      className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--bg)]/60 px-2.5 py-1.5"
                    >
                      <span className="arabic-inline text-[1.05rem] text-[var(--text)]" lang="ar">
                        {ar}
                      </span>
                      <kbd>{key}</kbd>
                    </div>
                  ))}
                </div>
              </div>

              <div className="nateq-card p-3.5">
                <h3 className="m-0 mb-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Emphatics (Case Matters)
                </h3>
                <div className="flex flex-col gap-1.5 font-mono text-[0.78rem]">
                  {[
                    ["س / ص", "s / S"],
                    ["د / ض", "d / D"],
                    ["ت / ط", "t / T"],
                    ["ذ / ظ", "dh / Z"],
                    ["ه / ح", "h / 7 (H)"],
                  ].map(([ar, key]) => (
                    <div
                      key={ar}
                      className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--bg)]/60 px-2.5 py-1.5"
                    >
                      <span className="arabic-inline text-[1.05rem] text-[var(--text)]" lang="ar">
                        {ar}
                      </span>
                      <kbd>{key}</kbd>
                    </div>
                  ))}
                </div>
              </div>

              <div className="nateq-card border-[var(--accent-line)] p-3.5">
                <h3 className="m-0 mb-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  {isAlgerian ? "Algerian Darja Fast Rules" : "Shami Fast Rules"}
                </h3>
                {isAlgerian ? (
                  <ul className="m-0 list-disc space-y-1.5 pl-4 text-[0.78rem] text-[var(--text-soft)]">
                    <li>
                      Present &ldquo;I&rdquo; takes <span className="arabic-inline">نـ</span> (we ={" "}
                      <span className="arabic-inline">نـ...ـو</span>), NOT Shami{" "}
                      <span className="arabic-inline">بـ</span>.
                    </li>
                    <li>
                      Negation wraps like <em>ne…pas</em>:{" "}
                      <span className="arabic-inline">مَا ... ش</span>. Never drop final{" "}
                      <span className="arabic-inline">ش</span>!
                    </li>
                    <li>
                      Arabizi accepts <kbd>ch</kbd> for <span className="arabic-inline">ش</span>,{" "}
                      <kbd>ou</kbd> for <span className="arabic-inline">و</span>, <kbd>9/g</kbd> for{" "}
                      <span className="arabic-inline">ق</span>.
                    </li>
                  </ul>
                ) : (
                  <ul className="m-0 list-disc space-y-1.5 pl-4 text-[0.78rem] text-[var(--text-soft)]">
                    <li>
                      Present takes <span className="arabic-inline">بـ</span>; ongoing action adds{" "}
                      <span className="arabic-inline">عَم</span>; future adds{" "}
                      <span className="arabic-inline">رَح</span>.
                    </li>
                    <li>
                      Pseudo-verbs (
                      <span className="arabic-inline">بِدِّي، عِنْدِي، فِينِي</span>) carry suffix
                      pronouns directly.
                    </li>
                    <li>
                      Negate verbs with <span className="arabic-inline">مَا</span>,
                      nouns/adjectives/participles with <span className="arabic-inline">مِش</span>.
                    </li>
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5 text-[0.82rem]">
              {/* Target CEFR */}
              <section>
                <div className="mb-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Target Level
                </div>
                <p className="m-0 mb-2 text-[0.74rem] text-[var(--muted)]">
                  Shapes your readiness goal across Path and Today.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["A1", "A1 Survival", "Core phrases & errands"],
                      ["A2", "A2 Independent", "Natural daily conversation"],
                    ] as Array<["A1" | "A2", string, string]>
                  ).map(([level, label, sub]) => {
                    const active = (prefs.targetCefr ?? "A2") === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => void onUpdatePrefs({ targetCefr: level })}
                        className={`flex min-h-[58px] flex-col items-start justify-center gap-0.5 rounded-[14px] px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent-line)]"
                            : "bg-white/[0.03] hover:bg-white/[0.055]"
                        }`}
                      >
                        <span className="text-[0.86rem] font-semibold text-[var(--text)]">
                          {label}
                        </span>
                        <span className="text-[0.7rem] text-[var(--muted)]">{sub}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Arabic Font */}
              <section>
                <div className="mb-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Arabic Font
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {FONT_OPTIONS.map((f) => {
                    const active = prefs.arabicFont === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => void onUpdatePrefs({ arabicFont: f.id })}
                        className={`flex min-h-[66px] flex-col items-center justify-center gap-0.5 rounded-[14px] py-2 text-center transition-colors ${
                          active
                            ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent-line)]"
                            : "bg-white/[0.03] hover:bg-white/[0.055]"
                        }`}
                      >
                        <span className={`text-[1.2rem] ${f.previewClass}`} lang="ar">
                          أَهْلًا
                        </span>
                        <span className="text-[11px] font-medium text-[var(--text-soft)]">
                          {f.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Arabic Size — single tonal segmented control */}
              <section>
                <div className="mb-2">
                  <span className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                    Arabic Size
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 rounded-[12px] bg-white/[0.04] p-1">
                  {(["S", "M", "L", "XL"] as const).map((sz) => {
                    const active = prefs.arabicSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => void onUpdatePrefs({ arabicSize: sz })}
                        className={`min-h-[42px] rounded-[9px] font-mono text-[0.82rem] font-medium transition-all ${
                          active
                            ? "bg-[var(--panel-raised)] text-[var(--accent-strong)] shadow-[0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.08)]"
                            : "bg-transparent text-[var(--muted)] hover:text-[var(--text-soft)]"
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Vowel Fading Mode — single tonal segmented control */}
              <section>
                <div className="mb-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Vowel Marks
                </div>
                <p className="m-0 mb-2 text-[0.74rem] text-[var(--muted)]">
                  Adaptive fades vowels off as your memory gets stronger.
                </p>
                <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-white/[0.04] p-1">
                  {(
                    [
                      ["adaptive", "Adaptive"],
                      ["full", "Full"],
                      ["plain", "Plain"],
                    ] as Array<[HarakatMode, string]>
                  ).map(([val, label]) => {
                    const active = prefs.harakatMode === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => void onUpdatePrefs({ harakatMode: val })}
                        className={`min-h-[42px] rounded-[9px] text-[0.82rem] font-medium transition-all ${
                          active
                            ? "bg-[var(--panel-raised)] text-[var(--accent-strong)] shadow-[0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.08)]"
                            : "bg-transparent text-[var(--muted)] hover:text-[var(--text-soft)]"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Daily Goal — single tonal segmented control */}
              <section>
                <div className="mb-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Daily Goal (Cards)
                </div>
                <div className="grid grid-cols-4 gap-1 rounded-[12px] bg-white/[0.04] p-1">
                  {[25, 40, 60, 100].map((g) => {
                    const active = prefs.dailyGoalCards === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => void onUpdatePrefs({ dailyGoalCards: g })}
                        className={`min-h-[42px] rounded-[9px] font-mono text-[0.82rem] font-medium transition-all ${
                          active
                            ? "bg-[var(--panel-raised)] text-[var(--accent-strong)] shadow-[0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.08)]"
                            : "bg-transparent text-[var(--muted)] hover:text-[var(--text-soft)]"
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Single Grouped Hairline Switch List (iOS / Things 3 style) */}
              <section className="divide-y divide-[var(--border)] overflow-hidden rounded-[14px] bg-white/[0.03]">
                <SettingSwitchRow
                  id="pref-sound-effects"
                  title="Sound effects"
                  description="Subtle chimes for correct recalls and streaks"
                  checked={Boolean(prefs.soundEffects)}
                  onToggle={() => void onUpdatePrefs({ soundEffects: !prefs.soundEffects })}
                />

                <SettingSwitchRow
                  id="pref-reduced-motion"
                  title="Reduced motion"
                  description="Minimize transitions, shakes, and floating effects"
                  checked={Boolean(prefs.reducedMotion)}
                  onToggle={() => void onUpdatePrefs({ reducedMotion: !prefs.reducedMotion })}
                />

                <SettingSwitchRow
                  id="pref-invisible-ink"
                  title="Invisible Ink default"
                  description="Start eligible prompts veiled until you tap"
                  checked={Boolean(prefs.invisibleInkDefault)}
                  onToggle={() =>
                    void onUpdatePrefs({ invisibleInkDefault: !prefs.invisibleInkDefault })
                  }
                />
              </section>

              {/* Calm Collapsed AI Usage Disclosure */}
              <details
                className="group overflow-hidden rounded-[14px] bg-white/[0.03]"
                onToggle={(e) => {
                  if (e.currentTarget.open) fetchQuota();
                }}
              >
                <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-[0.84rem] font-medium text-[var(--text)] [&::-webkit-details-marker]:hidden">
                  <span>AI Usage</span>
                  <ChevronDown className="h-4 w-4 text-[var(--muted)] transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="border-t border-[var(--border)] px-3.5 py-3.5">
                  {quotaLoading ? (
                    <div className="flex items-center gap-2 py-2 text-[0.78rem] text-[var(--muted)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                      <span>Checking today&apos;s usage…</span>
                    </div>
                  ) : quotaError ? (
                    <p className="m-0 text-[0.76rem] text-[var(--muted)]">{quotaError}</p>
                  ) : !quota ? (
                    <p className="m-0 text-[0.76rem] text-[var(--muted)]">
                      Daily tutor and voice allowance resets every day.
                    </p>
                  ) : !quota.configured ? (
                    <p className="m-0 text-[0.76rem] text-[var(--muted)]">
                      AI tutor and voice audio aren&apos;t connected yet on this setup.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <UsageBar
                        label="AI tutor turns"
                        used={quota.usage.flashCalls}
                        limit={quota.limits.flashCalls}
                      />
                      <UsageBar
                        label="Answer grading"
                        used={quota.usage.decisionCalls}
                        limit={quota.limits.decisionCalls}
                      />
                      <UsageBar
                        label="Voice audio"
                        used={voiceAudioUsed}
                        limit={voiceAudioLimit}
                      />
                      <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5 text-[0.78rem]">
                        <span className="text-[var(--text-soft)]">Live calls</span>
                        <span className="font-medium text-[var(--accent-strong)]">Unlimited</span>
                      </div>
                      <p className="m-0 text-[11px] text-[var(--faint)]">Resets daily</p>
                    </div>
                  )}
                </div>
              </details>

              {/* Calm Collapsed Advanced Nateq Import Bridge */}
              <details className="group nateq-card rounded-[14px]">
                <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-[0.84rem] font-medium text-[var(--text)] [&::-webkit-details-marker]:hidden">
                  <span>Advanced · Import from Nateq</span>
                  <ChevronDown className="h-4 w-4 text-[var(--muted)] transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="border-t border-[var(--border)] px-3.5 py-3.5">
                  <p className="m-0 mb-2.5 text-[0.74rem] leading-relaxed text-[var(--muted)]">
                    Paste your Nateq export JSON to bring Shami reading progress into Speaq, or export your Speaq progress back.
                  </p>
                  <textarea
                    rows={3}
                    value={syncText}
                    onChange={(e) => setSyncText(e.target.value)}
                    placeholder='{"levantine:بدي": 3, "levantine:هلق": 2}'
                    className="mb-2.5 min-h-[92px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-[16px] leading-snug text-[var(--text)] placeholder:text-[var(--faint)]/65 focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleImportNateq()}
                      className="button button--accent min-h-[46px] flex-1"
                    >
                      <Upload className="h-3.5 w-3.5" /> Import
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExportNateq()}
                      className="button button--ghost min-h-[46px] flex-1"
                    >
                      <Download className="h-3.5 w-3.5" /> Export
                    </button>
                  </div>
                  {syncStatus && (
                    <p className="m-0 mt-2.5 text-[0.75rem] text-[var(--accent-strong)]">
                      {syncStatus}
                    </p>
                  )}
                </div>
              </details>

              {/* Account */}
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
                <span className="font-mono text-[12px] text-[var(--muted)]">@{username}</span>
                <button
                  type="button"
                  onClick={() => void onLogout()}
                  className="button button--danger min-h-[46px] px-4"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
              </div>
            </div>
          )}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8"
          style={{
            background: "linear-gradient(180deg, transparent 0%, var(--panel) 100%)",
          }}
        />
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Check, Download, LogOut, Upload, X } from "lucide-react";
import type { DialectId } from "@/db/schema";
import { DIALECT_META, type ArabicFont, type HarakatMode, type UserPrefsDTO } from "@/lib/types-client";

/* --------------------------------------------------------------------------
   Dialect Switcher Modal (Alt+D / Ctrl+K) — 1:1 Nateq feel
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
  const [query, setQuery] = useState("");
  if (!open) return null;

  const list = (["shami", "algerian"] as DialectId[]).filter((id) => {
    const m = DIALECT_META[id];
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${m.name} ${m.region} ${m.description} ${m.nativeName}`.toLowerCase().includes(q);
  });

  return (
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="overlay-surface animate-fade-up w-full max-w-[32rem] rounded-[18px] p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Select dialect"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="m-0 text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--accent)]">
              Isolated Tracks
            </p>
            <h2 className="m-0 mt-0.5 text-[1.45rem] font-medium tracking-tight text-[var(--text)]">
              Select Dialect
            </h2>
          </div>
          <button type="button" onClick={onClose} className="icon-button" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Shami or Algerian Darja..."
          autoFocus
          className="mb-3 w-full rounded-[12px] border border-[var(--border)] bg-black px-3.5 py-2.5 text-[0.9rem] text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
        />

        <div className="flex flex-col gap-2">
          {list.map((id) => {
            const m = DIALECT_META[id];
            const active = id === activeDialect;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelect(id);
                  onClose();
                }}
                className={`nateq-card flex flex-col gap-1 p-4 text-left ${
                  active ? "nateq-card-active" : "nateq-card-hover"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: m.accent, boxShadow: `0 0 10px ${m.accent}` }}
                    />
                    <span className="text-[0.98rem] font-semibold text-[var(--text)]">{m.name}</span>
                    <span className="arabic-inline text-[1.05rem] text-[var(--muted)]" lang="ar" dir="rtl">
                      {m.nativeName}
                    </span>
                  </div>
                  {active && (
                    <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-black">
                      Active
                    </span>
                  )}
                </div>
                <p className="m-0 font-mono text-[11px] text-[var(--muted)]">{m.region}</p>
                <p className="m-0 mt-0.5 text-[0.78rem] leading-relaxed text-[var(--text-soft)]/80">
                  {m.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex justify-end gap-3 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--muted)]">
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
   Arabic Typeface Switcher Modal — 1:1 Nateq feel
   -------------------------------------------------------------------------- */
const FONT_OPTIONS: Array<{ id: ArabicFont; name: string; desc: string; previewClass: string }> = [
  {
    id: "modern",
    name: "Modern",
    desc: "IBM Plex Sans Arabic — crisp harakat for fast reading",
    previewClass: "font-[var(--font-arabic-modern)]",
  },
  {
    id: "classical",
    name: "Classical",
    desc: "Amiri Naskh — bookish serif, clear diacritics",
    previewClass: "font-[var(--font-arabic-classical)] text-[2rem] font-bold",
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
  if (!open) return null;

  return (
    <div className="overlay-backdrop fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="overlay-surface animate-fade-up w-full max-w-[33rem] rounded-[18px] p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Choose Arabic typeface"
      >
        <div className="mb-3 flex items-start justify-between gap-4">
          <div>
            <p className="m-0 text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--accent)]">
              Arabic Typography
            </p>
            <h2 className="m-0 mt-0.5 text-[1.4rem] font-medium tracking-tight">Choose a typeface</h2>
          </div>
          <button type="button" onClick={onClose} className="icon-button" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-[0.8rem] leading-relaxed text-[var(--muted)]">
          Tuned for tashkeel clarity and speed. Changes apply immediately and persist to your profile.
        </p>

        <div className="flex flex-col gap-2.5">
          {FONT_OPTIONS.map((opt) => {
            const selected = opt.id === currentFont;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect(opt.id)}
                className={`nateq-card grid grid-cols-[auto_1fr_auto] items-center gap-3.5 p-3 text-left ${
                  selected ? "nateq-card-active" : "nateq-card-hover"
                }`}
              >
                <div
                  className={`grid h-[3.2rem] w-[4.6rem] place-items-center rounded-[10px] border border-white/5 bg-black text-[1.7rem] font-semibold text-[var(--text)] ${opt.previewClass}`}
                  lang="ar"
                  dir="rtl"
                >
                  أَهْلًا
                </div>
                <div>
                  <div className="text-[0.9rem] font-semibold text-[var(--text)]">{opt.name}</div>
                  <div className="text-[0.73rem] text-[var(--muted)]">{opt.desc}</div>
                </div>
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full border ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent)] text-black"
                      : "border-white/15 bg-black/40 text-transparent"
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
   Right Sheet Drawer: Cheat Sheet (?) + Settings + Nateq Sync Bridge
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

  if (!open) return null;

  const isAlgerian = prefs.activeDialect === "algerian";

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
      setSyncStatus(`Matched ${data.matched} Shami items · seeded ${data.seeded} FSRS reading cards.`);
    } catch {
      setSyncStatus("Paste valid JSON from localStorage.getItem('nateq_mastery').");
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

  return (
    <div className="overlay-backdrop fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div
        className="overlay-surface flex h-full w-full max-w-[29rem] flex-col border-l border-[var(--top-border)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Cheat sheet and settings"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="mode-tabs">
            <button
              type="button"
              onClick={() => setTab("legend")}
              className={`mode-tab ${tab === "legend" ? "is-active" : ""}`}
            >
              Cheat sheet
            </button>
            <button
              type="button"
              onClick={() => setTab("settings")}
              className={`mode-tab ${tab === "settings" ? "is-active" : ""}`}
            >
              Settings
            </button>
          </div>
          <button type="button" onClick={onClose} className="icon-button" aria-label="Close panel">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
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
                    <div key={ar} className="flex items-center justify-between rounded-lg border border-white/5 bg-black/40 px-2.5 py-1.5">
                      <span className="arabic-inline text-[1.05rem] text-[var(--text)]" lang="ar">{ar}</span>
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
                    <div key={ar} className="flex items-center justify-between rounded-lg border border-white/5 bg-black/40 px-2.5 py-1.5">
                      <span className="arabic-inline text-[1.05rem] text-[var(--text)]" lang="ar">{ar}</span>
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
                    <li>Present &ldquo;I&rdquo; takes <span className="arabic-inline">نـ</span> (we = <span className="arabic-inline">نـ...ـو</span>), NOT Shami <span className="arabic-inline">بـ</span>.</li>
                    <li>Negation wraps like French <em>ne…pas</em>: <span className="arabic-inline">مَا ... ش</span>. Never drop final <span className="arabic-inline">ش</span>!</li>
                    <li>Arabizi accepts <kbd>ch</kbd> for <span className="arabic-inline">ش</span>, <kbd>ou</kbd> for <span className="arabic-inline">و</span>, <kbd>9/g</kbd> for <span className="arabic-inline">ق</span>.</li>
                  </ul>
                ) : (
                  <ul className="m-0 list-disc space-y-1.5 pl-4 text-[0.78rem] text-[var(--text-soft)]">
                    <li>Present takes <span className="arabic-inline">بـ</span>; ongoing action adds <span className="arabic-inline">عَم</span>; future adds <span className="arabic-inline">رَح</span>.</li>
                    <li>Pseudo-verbs (<span className="arabic-inline">بِدِّي، عِنْدِي، فِينِي</span>) carry suffix pronouns directly.</li>
                    <li>Negate verbs with <span className="arabic-inline">مَا</span>, nouns/adjectives/participles with <span className="arabic-inline">مِش</span>.</li>
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5 text-[0.82rem]">
              {/* Arabic Font */}
              <section>
                <div className="mb-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Arabic Font
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {FONT_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ arabicFont: f.id })}
                      className={`nateq-card flex flex-col items-center gap-0.5 py-2.5 text-center ${
                        prefs.arabicFont === f.id ? "nateq-card-active" : "nateq-card-hover"
                      }`}
                    >
                      <span className={`text-[1.2rem] ${f.previewClass}`} lang="ar">أَهْلًا</span>
                      <span className="text-[11px] font-medium text-[var(--text-soft)]">{f.name}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Arabic Size */}
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                    Arabic Size
                  </span>
                  <span className="font-mono text-[11px] text-[var(--accent)]">{prefs.arabicSize}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(["S", "M", "L", "XL"] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onUpdatePrefs({ arabicSize: sz })}
                      className={`rounded-full border py-1.5 font-mono text-[0.75rem] ${
                        prefs.arabicSize === sz
                          ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                          : "border-[var(--border)] bg-black/40 text-[var(--muted)]"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </section>

              {/* Harakat Fading Mode */}
              <section>
                <div className="mb-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Harakat Fading
                </div>
                <p className="m-0 mb-2 text-[0.72rem] text-[var(--muted)]">
                  Adaptive fades vowels off as FSRS stability rises — real WhatsApp readiness.
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ["adaptive", "Adaptive"],
                      ["full", "Full"],
                      ["plain", "Plain"],
                    ] as Array<[HarakatMode, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onUpdatePrefs({ harakatMode: val })}
                      className={`rounded-full border py-1.5 text-[0.76rem] ${
                        prefs.harakatMode === val
                          ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                          : "border-[var(--border)] bg-black/40 text-[var(--muted)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Daily Goal */}
              <section>
                <div className="mb-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                  Daily Goal (Cards)
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[25, 40, 60, 100].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onUpdatePrefs({ dailyGoalCards: g })}
                      className={`rounded-full border py-1.5 font-mono text-[0.76rem] ${
                        prefs.dailyGoalCards === g
                          ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                          : "border-[var(--border)] bg-black/40 text-[var(--muted)]"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </section>

              {/* Toggles */}
              <section className="flex flex-col gap-2">
                <label className="nateq-card flex cursor-pointer items-center justify-between px-3.5 py-2.5">
                  <div>
                    <div className="text-[0.82rem] font-medium">German L1 grammar hooks</div>
                    <div className="text-[0.7rem] text-[var(--muted)]">Show concise DE analogies when helpful</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.showGermanHints}
                    onChange={(e) => onUpdatePrefs({ showGermanHints: e.target.checked })}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>

                <label className="nateq-card flex cursor-pointer items-center justify-between px-3.5 py-2.5">
                  <div>
                    <div className="text-[0.82rem] font-medium">Invisible Ink default</div>
                    <div className="text-[0.7rem] text-[var(--muted)]">Start eligible prompts veiled with particles</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.invisibleInkDefault}
                    onChange={(e) => onUpdatePrefs({ invisibleInkDefault: e.target.checked })}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>
              </section>

              {/* Nateq Sync Bridge */}
              <section className="nateq-card p-3.5">
                <div className="mb-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  kirqtech/nateq Mastery Bridge
                </div>
                <p className="m-0 mb-2 text-[0.72rem] leading-relaxed text-[var(--muted)]">
                  Paste <code className="font-mono text-[var(--text-soft)]">localStorage.getItem(&apos;nateq_mastery&apos;)</code> from Nateq to seed FSRS reading cards, or export Speaq progress back.
                </p>
                <textarea
                  rows={3}
                  value={syncText}
                  onChange={(e) => setSyncText(e.target.value)}
                  placeholder='{"levantine:بدي": 3, "levantine:هلق": 2}'
                  className="mb-2 w-full rounded-lg border border-[var(--border)] bg-black/60 p-2 font-mono text-[11px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="flex gap-2">
                  <button type="button" onClick={handleImportNateq} className="button button--accent button--small flex-1">
                    <Upload className="h-3.5 w-3.5" /> Import
                  </button>
                  <button type="button" onClick={handleExportNateq} className="button button--ghost button--small flex-1">
                    <Download className="h-3.5 w-3.5" /> Export
                  </button>
                </div>
                {syncStatus && (
                  <p className="m-0 mt-2 font-mono text-[11px] text-[var(--accent-strong)]">{syncStatus}</p>
                )}
              </section>

              {/* Account */}
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
                <span className="font-mono text-[12px] text-[var(--muted)]">@{username}</span>
                <button type="button" onClick={onLogout} className="button button--danger button--small">
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import {
  Button,
  DialogShell,
  GroupedList,
  ListRow,
  SectionTitle,
} from "@/components/ui";
import { useSheetDragDismiss } from "@/hooks/useSheetDragDismiss";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import {
  aiFetch,
  clearStoredByokKey,
  dispatchByokChanged,
  getStoredByokKey,
  maskApiKey,
  setStoredByokKey,
} from "@/lib/ai/client";
import { getPackForTrack, getTrackMeta, listLanguages } from "@/lib/languages/registry";
import type { LanguageId, TrackId } from "@/lib/languages/types";
import {
  DISPLAY_NAME_MAX_LENGTH,
  formatGreetingName,
  type ArabicFont,
  type HarakatMode,
  type UserPrefsDTO,
} from "@/lib/types-client";

const TRACK_MARKERS: Record<string, string[]> = {
  algerian: ["رَانِي", "تْعَيِّش", "تَاع", "وَاش"],
  shami: ["بِدِّي", "عَم", "مُش", "هَلَّق"],
  german: ["geht's", "mal", "doch", "passt schon"],
  bulgarian: ["Здравей", "да", "няма", "моля"],
  lithuanian: ["Labas", "kavos", "Ačiū", "tai"],
};

interface QuotaUsageCounts {
  flashCalls: number;
  decisionCalls: number;
  ttsLiteCalls: number;
  ttsFlashCalls: number;
  liveSessions: number;
}

interface QuotaResponse {
  date: string;
  configured: boolean;
  serverConfigured?: boolean;
  keySource?: "server" | "byok" | "none";
  keyOrigin?: "header" | "db" | "none";
  byokSaved?: boolean;
  byokLast4?: string | null;
  canPersistEncrypted?: boolean;
  limits: {
    flashCalls: number;
    decisionCalls: number;
    ttsLiteCalls: number;
    ttsFlashCalls: number;
    liveSessions: number | null;
  };
  usage: QuotaUsageCounts;
  byokUsage?: QuotaUsageCounts;
}

interface KeyStatusResponse {
  serverConfigured: boolean;
  canPersistEncrypted: boolean;
  hasSavedKey: boolean;
  keyLast4: string | null;
  updatedAt: string | null;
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
  activeDialect: TrackId;
  onSelect: (d: TrackId) => void;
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

  const languages = listLanguages();
  const hasMultipleLanguages = languages.length > 1;
  const activePack = getPackForTrack(activeDialect);
  const [focusedLangId, setFocusedLangId] = useState<LanguageId>(activePack.id);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(dialogRef, open);
  const drag = useSheetDragDismiss({ open, onClose, scrollRef });

  useEffect(() => {
    if (open) {
      setFocusedLangId(getPackForTrack(activeDialect).id);
    }
  }, [open, activeDialect]);

  if (!open) return null;

  const focusedLang = languages.find((l) => l.id === focusedLangId) ?? activePack;
  const focusedHasDialects = focusedLang.tracks.length > 1;
  const showSplit = hasMultipleLanguages;

  return (
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`overlay-surface animate-sheet-up sm:animate-fade-up flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[24px] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] sm:max-h-[min(88dvh,36rem)] sm:rounded-[18px] sm:p-6 ${
          showSplit ? "max-w-[42rem]" : "max-w-[32rem]"
        }`}
        style={drag.sheetStyle}
        {...drag.sheetProps}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={hasMultipleLanguages ? "Select language or dialect" : "Select dialect"}
      >
        <div
          {...drag.handleProps}
          className="-mt-2 mb-2 flex cursor-grab items-center justify-center py-2 active:cursor-grabbing sm:hidden"
          aria-hidden="true"
        >
          <div className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
        </div>

        <div
          {...drag.handleProps}
          className="mb-4 flex shrink-0 items-start justify-between gap-4"
        >
          <div>
            <h2 className="font-display-serif m-0 text-[1.45rem] font-normal text-[var(--text)]">
              {hasMultipleLanguages ? "Select language" : "Select dialect"}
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

        <div
          ref={scrollRef}
          className={`min-h-0 flex-1 overflow-y-auto pr-0.5 ${
            showSplit
              ? "flex flex-col gap-4 sm:grid sm:grid-cols-[12.5rem_minmax(0,1fr)] sm:items-start sm:gap-5"
              : "flex flex-col gap-3"
          }`}
        >
          {showSplit && (
            <nav
              aria-label="Languages"
              className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-col sm:gap-1"
            >
              <div className="col-span-2 mb-0.5 px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)] sm:mb-1">
                Language
              </div>
              {languages.map((lang) => {
                const isFocused = lang.id === focusedLang.id;
                const isActiveLang = lang.id === activePack.id;
                const dotMeta =
                  lang.tracks.find((t) => t.id === activeDialect) ?? lang.tracks[0]!;
                const isRtl = lang.dir === "rtl";
                return (
                  <button
                    key={lang.id}
                    type="button"
                    aria-pressed={isFocused}
                    onClick={() => setFocusedLangId(lang.id)}
                    className={`flex min-h-[44px] items-center justify-between gap-2 rounded-[11px] px-3 py-2 text-left transition-all active:scale-[0.985] ${
                      isFocused
                        ? "bg-[var(--panel-raised)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_var(--border-strong)]"
                        : "bg-transparent text-[var(--text-soft)] hover:bg-[var(--panel-soft)]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          background: dotMeta.accent,
                        }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[0.86rem] font-medium leading-tight">
                          {lang.name}
                        </span>
                        <span
                          dir={lang.dir}
                          lang={dotMeta.tts.htmlLang}
                          className={`${isRtl ? "arabic-inline" : ""} block truncate text-[0.72rem] leading-tight text-[var(--muted)]`}
                        >
                          {lang.nativeName}
                        </span>
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-[var(--muted)]">
                      {lang.tracks.length > 1 && (
                        <ChevronRight className="h-3.5 w-3.5 opacity-70" />
                      )}
                      {lang.tracks.length === 1 && isActiveLang && (
                        <Check className="h-3.5 w-3.5" style={{ color: dotMeta.accent }} />
                      )}
                    </span>
                  </button>
                );
              })}
            </nav>
          )}

          <div className="flex min-w-0 flex-col gap-2.5 sm:border-l sm:border-[var(--border)] sm:pl-5">
            {showSplit && (
              <div className="px-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                {focusedHasDialects
                  ? `${focusedLang.name} · ${focusedLang.tracks.length} dialects`
                  : focusedLang.name}
              </div>
            )}

            {focusedHasDialects ? (
              focusedLang.tracks.map((track) => {
                const m = getTrackMeta(track.id);
                const markers = TRACK_MARKERS[track.id] ?? [];
                const active = track.id === activeDialect;
                const isRtl = focusedLang.dir === "rtl";
                return (
                  <button
                    key={track.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      onSelect(track.id);
                      onClose();
                    }}
                    className={`flex flex-col gap-1.5 rounded-[var(--radius-md)] border p-3.5 text-left transition-all active:scale-[0.99] ${
                      active
                        ? ""
                        : "border-[var(--border)] bg-[var(--panel-soft)] hover:border-[var(--border-strong)] hover:bg-[var(--panel-raised)]"
                    }`}
                    style={
                      active
                        ? {
                            borderColor: `color-mix(in srgb, ${m.accent} 48%, transparent)`,
                            background: `color-mix(in srgb, ${m.accent} 10%, var(--panel))`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            background: m.accent,
                          }}
                        />
                        <span className="truncate text-[0.92rem] font-semibold text-[var(--text)]">
                          {m.name}
                        </span>
                        <span
                          className={`${isRtl ? "arabic-inline" : ""} shrink-0 text-[0.96rem] text-[var(--muted)]`}
                          lang={m.tts.htmlLang}
                          dir={focusedLang.dir}
                        >
                          {m.nativeName}
                        </span>
                      </div>
                      {active && (
                        <span
                          className="shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[var(--ink-on-accent)]"
                          style={{ background: m.accent }}
                        >
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">{m.region}</div>
                    <p className="m-0 text-[0.78rem] leading-snug text-[var(--text-soft)]/85">
                      {m.description}
                    </p>
                    {markers.length > 0 && (
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {markers.map((mk) => (
                          <span
                            key={mk}
                            dir={focusedLang.dir}
                            lang={m.tts.htmlLang}
                            className={`${isRtl ? "arabic-inline" : ""} rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-2.5 py-0.5 text-[0.78rem] font-medium text-[var(--text-soft)]`}
                          >
                            {mk}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })
            ) : (
              (() => {
                const track = focusedLang.tracks[0]!;
                const m = getTrackMeta(track.id);
                const markers = TRACK_MARKERS[track.id] ?? [];
                const active = track.id === activeDialect;
                const isRtl = focusedLang.dir === "rtl";
                return (
                  <div
                    className="flex flex-col gap-2.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-4"
                    style={
                      active
                        ? {
                            borderColor: `color-mix(in srgb, ${m.accent} 45%, transparent)`,
                            background: `color-mix(in srgb, ${m.accent} 9%, var(--panel))`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{
                            background: m.accent,
                          }}
                        />
                        <span className="truncate text-[1.02rem] font-semibold text-[var(--text)]">
                          {m.name}
                        </span>
                        <span
                          className={`${isRtl ? "arabic-inline" : ""} shrink-0 text-[0.95rem] text-[var(--muted)]`}
                          lang={m.tts.htmlLang}
                          dir={focusedLang.dir}
                        >
                          {m.nativeName}
                        </span>
                      </div>
                      {active && (
                        <span
                          className="shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[var(--ink-on-accent)]"
                          style={{ background: m.accent }}
                        >
                          Active
                        </span>
                      )}
                    </div>

                    <div className="text-[11.5px] text-[var(--muted)]">{m.region}</div>
                    <p className="m-0 text-[0.82rem] leading-relaxed text-[var(--text-soft)]/85">
                      {m.description}
                    </p>

                    {markers.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {markers.map((mk) => (
                          <span
                            key={mk}
                            dir={focusedLang.dir}
                            lang={m.tts.htmlLang}
                            className={`${isRtl ? "arabic-inline" : ""} rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-2.5 py-0.5 text-[0.8rem] font-medium text-[var(--text-soft)]`}
                          >
                            {mk}
                          </span>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (!active) onSelect(track.id);
                        onClose();
                      }}
                      className="mt-1 inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-sm)] px-4 text-[0.84rem] font-semibold transition-opacity hover:opacity-90"
                      style={{
                        background: m.accent,
                        color: m.theme.inkOnAccent,
                      }}
                    >
                      {active ? `Continue ${m.name}` : `Switch to ${m.name}`}
                    </button>
                  </div>
                );
              })()
            )}
          </div>
        </div>

        <div className="mt-4 hidden shrink-0 justify-end gap-3 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--muted)] sm:flex">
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
const FONT_OPTIONS: Array<{
  id: ArabicFont;
  name: string;
  desc: string;
  fontFamily: string;
  scale: number;
}> = [
  {
    id: "modern",
    name: "Modern",
    desc: "IBM Plex Sans Arabic — crisp vowels for fast reading",
    fontFamily: 'var(--font-arabic-modern), "IBM Plex Sans Arabic", sans-serif',
    scale: 1,
  },
  {
    id: "classical",
    name: "Classical",
    desc: "Amiri Naskh — bookish serif, clear diacritics",
    fontFamily: 'var(--font-arabic-classical), "Amiri", serif',
    scale: 1.14,
  },
  {
    id: "display",
    name: "Display",
    desc: "Readex Pro — bold geometric UI shapes",
    fontFamily: 'var(--font-arabic-display), "Readex Pro", sans-serif',
    scale: 0.96,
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
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(dialogRef, open);
  const drag = useSheetDragDismiss({ open, onClose });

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
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="overlay-surface animate-sheet-up sm:animate-fade-up w-full max-w-[33rem] rounded-t-[24px] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] sm:rounded-[18px] sm:p-6"
        style={drag.sheetStyle}
        {...drag.sheetProps}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Choose Arabic typeface"
      >
        <div
          {...drag.handleProps}
          className="-mt-2 mb-2 flex cursor-grab items-center justify-center py-2 active:cursor-grabbing sm:hidden"
          aria-hidden="true"
        >
          <div className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
        </div>

        <div
          {...drag.handleProps}
          className="mb-3 flex items-start justify-between gap-4"
        >
          <div>
            <h2 className="font-display-serif m-0 text-[1.45rem] font-normal text-[var(--text)]">
              Arabic typeface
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
          Applies immediately and saves to your profile.
        </p>

        <div className="flex flex-col gap-2">
          {FONT_OPTIONS.map((opt) => {
            const selected = opt.id === currentFont;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect(opt.id)}
                className={`grid min-h-[68px] grid-cols-[auto_1fr_auto] items-center gap-3.5 rounded-[var(--radius-md)] border p-3 text-left transition-all active:scale-[0.99] ${
                  selected
                    ? "border-[var(--accent-line)] bg-[var(--accent-soft)]"
                    : "border-[var(--border)] bg-[var(--panel-soft)] hover:border-[var(--border-strong)] hover:bg-[var(--panel-raised)]"
                }`}
              >
                <div
                  className="grid h-[3.2rem] w-[4.6rem] place-items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-soft)] font-normal text-[var(--text)]"
                  style={{ fontFamily: opt.fontFamily, fontSize: `calc(1.7rem * ${opt.scale})` }}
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
                      : "border-[var(--border)] bg-[var(--bg)]/50 text-transparent"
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
      className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--panel-raised)]"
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
  initialSection,
  prefs,
  username,
  displayName,
  onUpdatePrefs,
  onUpdateDisplayName,
  onOpenProfile,
  onLogout,
  onAccountDeleted,
  onClose,
}: {
  open: boolean;
  initialTab: "legend" | "settings";
  initialSection?: "byok";
  prefs: UserPrefsDTO;
  username: string;
  displayName?: string | null;
  onUpdatePrefs: (patch: Partial<UserPrefsDTO>) => Promise<void>;
  onUpdateDisplayName?: (next: string | null) => Promise<boolean>;
  onOpenProfile?: () => void;
  onLogout: () => Promise<void>;
  onAccountDeleted?: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"legend" | "settings">(initialTab);
  const [displayNameDraft, setDisplayNameDraft] = useState(displayName ?? "");
  const [displayNameSaving, setDisplayNameSaving] = useState(false);
  const [displayNameFeedback, setDisplayNameFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [syncText, setSyncText] = useState("");
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [exportingAccount, setExportingAccount] = useState(false);
  const [dataFeedback, setDataFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [quota, setQuota] = useState<QuotaResponse | null>(null);
  const [quotaLoading, setQuotaLoading] = useState(false);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [keyStatus, setKeyStatus] = useState<KeyStatusResponse | null>(null);
  const [keyLoading, setKeyLoading] = useState(false);
  const [byokInput, setByokInput] = useState("");
  const [showByokInput, setShowByokInput] = useState(false);
  const [localByokLast4, setLocalByokLast4] = useState<string | null>(null);
  const [keyFeedback, setKeyFeedback] = useState<{
    kind: "ok" | "warn" | "error";
    text: string;
  } | null>(null);
  const [keyBusy, setKeyBusy] = useState<"save" | "test" | "remove" | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const byokDetailsRef = useRef<HTMLDetailsElement | null>(null);
  useFocusTrap(dialogRef, open);
  const drag = useSheetDragDismiss({ open, onClose, scrollRef });

  useEffect(() => {
    if (open) {
      setTab(initialSection === "byok" ? "settings" : initialTab);
      setLocalByokLast4(maskApiKey(getStoredByokKey()));
      setDisplayNameDraft(displayName ?? "");
      setDisplayNameFeedback(null);
    }
  }, [open, initialTab, initialSection, displayName]);

  useEffect(() => {
    if (!open || initialSection !== "byok" || tab !== "settings") return;
    const timer = window.setTimeout(() => {
      const details = byokDetailsRef.current;
      if (!details) return;
      details.open = true;
      details.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, initialSection, tab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const activePack = getPackForTrack(prefs.activeDialect);
  const activeMeta = getTrackMeta(prefs.activeDialect);
  const isAlgerian = prefs.activeDialect === "algerian";
  const hasDisplayFading = activePack.features.hasHarakatFading;
  const hasArabizi = activePack.features.hasArabizi;
  const hasNateqSync = activePack.features.hasNateqSync;

  const fetchQuota = () => {
    setQuotaLoading(true);
    setQuotaError(null);
    aiFetch("/api/ai/quota")
      .then((res) => {
        if (!res.ok) throw new Error("Unable to load usage");
        return res.json() as Promise<QuotaResponse>;
      })
      .then((d) => setQuota(d))
      .catch(() => setQuotaError("Couldn't load today's AI usage right now."))
      .finally(() => setQuotaLoading(false));
  };

  const fetchKeyStatus = () => {
    setKeyLoading(true);
    aiFetch("/api/ai/key")
      .then((res) => {
        if (!res.ok) throw new Error("Unable to load key status");
        return res.json() as Promise<KeyStatusResponse>;
      })
      .then((d) => {
        setKeyStatus(d);
        setLocalByokLast4(maskApiKey(getStoredByokKey()));
      })
      .catch(() => setKeyFeedback({ kind: "error", text: "Couldn't load API key status." }))
      .finally(() => setKeyLoading(false));
  };

  const handleSaveByokKey = async () => {
    const trimmed = byokInput.trim();
    if (trimmed.length < 10) {
      setKeyFeedback({
        kind: "error",
        text: "Paste a valid Gemini API key from aistudio.google.com/apikey.",
      });
      return;
    }
    setKeyBusy("save");
    setKeyFeedback(null);
    try {
      if (keyStatus?.canPersistEncrypted) {
        const res = await fetch("/api/ai/key", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiKey: trimmed }),
        });
        const data = (await res.json()) as {
          error?: string;
          keyLast4?: string | null;
          updatedAt?: string | null;
        };
        if (!res.ok) {
          setKeyFeedback({ kind: "error", text: data.error ?? "Couldn't save encrypted key." });
          return;
        }
        clearStoredByokKey();
        setLocalByokLast4(null);
        setByokInput("");
        setKeyStatus((prev) => ({
          serverConfigured: prev?.serverConfigured ?? false,
          canPersistEncrypted: true,
          hasSavedKey: true,
          keyLast4: data.keyLast4 ?? maskApiKey(trimmed),
          updatedAt: data.updatedAt ?? new Date().toISOString(),
        }));
        setKeyFeedback({
          kind: "ok",
          text: `Saved encrypted to your account (••••${data.keyLast4 ?? maskApiKey(trimmed)}). Syncs across devices.`,
        });
        dispatchByokChanged();
      } else {
        setStoredByokKey(trimmed);
        const last4 = maskApiKey(trimmed);
        setLocalByokLast4(last4);
        setByokInput("");
        setKeyFeedback({
          kind: "ok",
          text: `Saved in this browser only (••••${last4}). Cleared automatically when you sign out.`,
        });
      }
      fetchQuota();
    } catch {
      setKeyFeedback({ kind: "error", text: "Network error saving key — try again." });
    } finally {
      setKeyBusy(null);
    }
  };

  const handleTestByokKey = async () => {
    const draft = byokInput.trim();
    setKeyBusy("test");
    setKeyFeedback(null);
    try {
      const res = await aiFetch("/api/ai/key/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft ? { apiKey: draft } : {}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        rateLimited?: boolean;
        latencyMs?: number;
        source?: "byok" | "server" | "none";
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setKeyFeedback({
          kind: "error",
          text: data.error ?? "Key check failed. Double-check it at aistudio.google.com/apikey.",
        });
        return;
      }
      if (data.rateLimited) {
        setKeyFeedback({
          kind: "warn",
          text: data.error ?? "Key is valid, though temporarily rate-limited.",
        });
        return;
      }
      const sourceLabel = data.source === "byok" ? "Your Gemini key" : "Gemini key";
      setKeyFeedback({
        kind: "ok",
        text: `${sourceLabel} works (${data.latencyMs ?? 0}ms, zero tokens used).`,
      });
    } catch {
      setKeyFeedback({ kind: "error", text: "Network error testing key — try again." });
    } finally {
      setKeyBusy(null);
    }
  };

  const handleRemoveByokKey = async () => {
    setKeyBusy("remove");
    setKeyFeedback(null);
    try {
      clearStoredByokKey();
      setLocalByokLast4(null);
      if (keyStatus?.hasSavedKey) {
        const res = await fetch("/api/ai/key", { method: "DELETE" });
        if (!res.ok) {
          setKeyFeedback({ kind: "error", text: "Couldn't remove saved key from account." });
          return;
        }
        setKeyStatus((prev) =>
          prev ? { ...prev, hasSavedKey: false, keyLast4: null, updatedAt: null } : prev
        );
        dispatchByokChanged();
      }
      setKeyFeedback({
        kind: "ok",
        text: "Personal key removed. Core A0–A2 lessons continue working with no key.",
      });
      fetchQuota();
    } catch {
      setKeyFeedback({ kind: "error", text: "Network error removing key — try again." });
    } finally {
      setKeyBusy(null);
    }
  };

  const displayNamePlaceholder = formatGreetingName(null, username) || "Your name";

  const handleSaveDisplayName = async () => {
    if (!onUpdateDisplayName || displayNameSaving) return;
    const trimmed = displayNameDraft.trim();
    const current = (displayName ?? "").trim();
    if (trimmed === current) return;
    if (trimmed.length > DISPLAY_NAME_MAX_LENGTH) {
      setDisplayNameFeedback({
        kind: "error",
        text: `Keep it under ${DISPLAY_NAME_MAX_LENGTH} characters.`,
      });
      return;
    }
    setDisplayNameSaving(true);
    setDisplayNameFeedback(null);
    try {
      const ok = await onUpdateDisplayName(trimmed.length > 0 ? trimmed : null);
      if (ok) {
        setDisplayNameFeedback({ kind: "ok", text: "Saved" });
      } else {
        setDisplayNameFeedback({ kind: "error", text: "Couldn't save — try again." });
      }
    } catch {
      setDisplayNameFeedback({ kind: "error", text: "Couldn't save — try again." });
    } finally {
      setDisplayNameSaving(false);
    }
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

  const handleExportAccountJson = async () => {
    setExportingAccount(true);
    setDataFeedback(null);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      const url = tz
        ? `/api/account/export?tz=${encodeURIComponent(tz)}`
        : "/api/account/export";
      const res = await fetch(url, { method: "GET" });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        setDataFeedback({
          kind: "error",
          text: err?.error ?? "Couldn't export your progress right now.",
        });
        return;
      }
      const blob = await res.blob();
      const disposition = res.headers.get("content-disposition") ?? "";
      const match = /filename="([^"]+)"/.exec(disposition);
      const fallbackDate = new Date().toISOString().slice(0, 10);
      const filename = match?.[1] ?? `speaq-export-${fallbackDate}.json`;

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);

      setDataFeedback({
        kind: "ok",
        text: `Downloaded ${filename}.`,
      });
    } catch {
      setDataFeedback({
        kind: "error",
        text: "Network error exporting data — try again.",
      });
    } finally {
      setExportingAccount(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (deleteConfirmText.trim() !== "DELETE") {
      setDeleteError('Type "DELETE" to confirm.');
      return;
    }
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setDeleteError(data?.error ?? "Couldn't delete account — try again.");
        return;
      }
      setDeleteDialogOpen(false);
      setDeleteConfirmText("");
      if (onAccountDeleted) {
        onAccountDeleted();
      } else {
        await onLogout();
      }
    } catch {
      setDeleteError("Network error deleting account — try again.");
    } finally {
      setDeletingAccount(false);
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
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end"
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="overlay-surface animate-sheet-up sm:animate-drawer-in flex max-h-[90dvh] w-full flex-col rounded-t-[24px] border-t border-[var(--top-border)] sm:h-full sm:max-h-none sm:max-w-[29rem] sm:rounded-none sm:border-t-0 sm:border-l"
        style={drag.sheetStyle}
        {...drag.sheetProps}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Cheat sheet and settings"
      >
        <div
          {...drag.handleProps}
          className="flex cursor-grab items-center justify-center pb-1 pt-2.5 active:cursor-grabbing sm:hidden"
          aria-hidden="true"
        >
          <div className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
        </div>

        <div
          {...drag.handleProps}
          className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3 sm:py-4"
        >
          <div className="mode-tabs">
            <button
              type="button"
              onClick={() => setTab("legend")}
              className={`mode-tab min-h-[44px] ${tab === "legend" ? "is-active" : ""}`}
            >
              Cheat sheet
            </button>
            <button
              type="button"
              onClick={() => setTab("settings")}
              className={`mode-tab min-h-[44px] ${tab === "settings" ? "is-active" : ""}`}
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
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 pb-[calc(max(2.75rem,env(safe-area-inset-bottom,0px))+var(--kb-offset,0px))]"
        >
          {tab === "legend" ? (
            hasArabizi ? (
            <div className="flex flex-col gap-5 text-[0.82rem]">
              <p className="m-0 leading-relaxed text-[var(--muted)]">
                Type Arabizi directly (or switch to Arabic keyboard).<span className="hidden sm:inline"> Press <kbd>?</kbd> in any drill for a hint, <kbd>Alt+F</kbd> for Invisible Ink, <kbd>Alt+D</kbd> to switch dialect.</span>
              </p>

              <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-3.5">
                <h3 className="m-0 mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                  Numbers &amp; Gutturals
                </h3>
                <div className="grid grid-cols-2 gap-1.5 text-[0.78rem]">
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
                      className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--panel-soft)] px-2.5 py-1.5"
                    >
                      <span className="arabic-inline text-[1.05rem] text-[var(--text)]" lang="ar">
                        {ar}
                      </span>
                      <kbd>{key}</kbd>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-3.5">
                <h3 className="m-0 mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                  Emphatics (Case Matters)
                </h3>
                <div className="flex flex-col gap-1.5 text-[0.78rem]">
                  {[
                    ["س / ص", "s / S"],
                    ["د / ض", "d / D"],
                    ["ت / ط", "t / T"],
                    ["ذ / ظ", "dh / Z"],
                    ["ه / ح", "h / 7 (H)"],
                  ].map(([ar, key]) => (
                    <div
                      key={ar}
                      className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--panel-soft)] px-2.5 py-1.5"
                    >
                      <span className="arabic-inline text-[1.05rem] text-[var(--text)]" lang="ar">
                        {ar}
                      </span>
                      <kbd>{key}</kbd>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[var(--radius-md)] border border-[var(--accent-line)] bg-[var(--accent-soft)] p-3.5">
                <h3 className="m-0 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                  {isAlgerian ? "Algerian Darja Fast Rules" : "Shami Fast Rules"}
                </h3>
                {isAlgerian ? (
                  <ul className="m-0 list-disc space-y-1.5 pl-4 text-[0.78rem] text-[var(--text-soft)]">
                    <li>
                      Present &ldquo;I&rdquo; takes <span className="arabic-inline" lang="ar">نـ</span> (we ={" "}
                      <span className="arabic-inline" lang="ar">نـ...ـو</span>), NOT Shami{" "}
                      <span className="arabic-inline" lang="ar">بـ</span>.
                    </li>
                    <li>
                      Negation wraps like <em>ne…pas</em>:{" "}
                      <span className="arabic-inline" lang="ar">مَا ... ش</span>. Never drop final{" "}
                      <span className="arabic-inline" lang="ar">ش</span>!
                    </li>
                    <li>
                      Arabizi accepts <kbd>ch</kbd> for <span className="arabic-inline" lang="ar">ش</span>,{" "}
                      <kbd>ou</kbd> for <span className="arabic-inline" lang="ar">و</span>, <kbd>9/g</kbd> for{" "}
                      <span className="arabic-inline" lang="ar">ق</span>.
                    </li>
                  </ul>
                ) : (
                  <ul className="m-0 list-disc space-y-1.5 pl-4 text-[0.78rem] text-[var(--text-soft)]">
                    <li>
                      Present takes <span className="arabic-inline" lang="ar">بـ</span>; ongoing action adds{" "}
                      <span className="arabic-inline" lang="ar">عَم</span>; future adds{" "}
                      <span className="arabic-inline" lang="ar">رَح</span>.
                    </li>
                    <li>
                      Pseudo-verbs (
                      <span className="arabic-inline" lang="ar">بِدِّي، عِنْدِي، فِينِي</span>) carry suffix
                      pronouns directly.
                    </li>
                    <li>
                      Negate verbs with <span className="arabic-inline" lang="ar">مَا</span>,
                      nouns/adjectives/participles with <span className="arabic-inline" lang="ar">مِش</span>.
                    </li>
                  </ul>
                )}
              </div>
            </div>
            ) : (
            <div className="flex flex-col gap-5 text-[0.82rem]">
              <p className="m-0 leading-relaxed text-[var(--muted)]">
                Shortcuts for {activeMeta.name}. Type answers directly with your keyboard and listen out loud as you go.
              </p>
              {activePack.id === "bulgarian" && (
                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-3.5">
                  <h3 className="m-0 mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                    2009 Latin Transliteration
                  </h3>
                  <div className="grid grid-cols-2 gap-1.5 text-[0.78rem]">
                    {[
                      ["ъ", "a"],
                      ["ш / щ", "sh / sht"],
                      ["ч / ж", "ch / zh"],
                      ["ц / й", "ts / y"],
                      ["ю / я", "yu / ya"],
                    ].map(([bg, lat]) => (
                      <div
                        key={bg}
                        className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--panel-soft)] px-2.5 py-1.5"
                      >
                        <span className="text-[0.95rem] font-medium text-[var(--text)]" lang="bg-BG">
                          {bg}
                        </span>
                        <kbd>{lat}</kbd>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {activePack.id === "german" && (
                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-3.5">
                  <h3 className="m-0 mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                    Spoken German Quick Notes
                  </h3>
                  <ul className="m-0 list-disc space-y-1.5 pl-4 text-[0.78rem] text-[var(--text-soft)]">
                    <li>
                      Contractions like <strong>geht&apos;s</strong>, <strong>gibt&apos;s</strong>, and{" "}
                      <strong>ich hab&apos;</strong> are standard everyday speech.
                    </li>
                    <li>
                      Modal particles (<strong>mal</strong>, <strong>doch</strong>, <strong>halt</strong>) soften tone.
                    </li>
                    <li>
                      Keyboard fallback: <kbd>ss</kbd> for <strong>ß</strong> and{" "}
                      <kbd>ae / oe / ue</kbd> for <strong>ä / ö / ü</strong> are accepted.
                    </li>
                  </ul>
                </div>
              )}
              {activePack.id === "lithuanian" && (
                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-3.5">
                  <h3 className="m-0 mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                    Lithuanian Diacritics &amp; Cases
                  </h3>
                  <ul className="m-0 list-disc space-y-1.5 pl-4 text-[0.78rem] text-[var(--text-soft)]">
                    <li>
                      Long vowels: <strong>ą ę į ų ū ė</strong> · Consonants:{" "}
                      <strong>č</strong> (ch), <strong>š</strong> (sh), <strong>ž</strong> (zh).
                    </li>
                    <li>
                      Use <strong>tu</strong> with friends and <strong>jūs</strong> with strangers or staff.
                    </li>
                    <li>
                      Café requests take the genitive: <em>kava</em> → <strong>Galima kavos?</strong>
                    </li>
                  </ul>
                </div>
              )}
              <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-3.5">
                <h3 className="m-0 mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                  Keyboard Shortcuts
                </h3>
                <div className="flex flex-col gap-1.5 text-[0.78rem]">
                  {[
                    ["Switch track", "Alt+D / Ctrl+K"],
                    ["Progressive hint", "?"],
                    ["Open cheat sheet", "F1"],
                    ["Invisible Ink", "Alt+F"],
                    ["Close panel", "Esc"],
                  ].map(([label, key]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--panel-soft)] px-2.5 py-1.5"
                    >
                      <span className="text-[var(--text-soft)]">{label}</span>
                      <kbd>{key}</kbd>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            )
          ) : (
            <div className="flex flex-col gap-5 text-[0.82rem]">
              {/* Compact Account Card */}
              <section className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-3.5">
                <div
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-sm)] border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[0.95rem] font-semibold uppercase text-[var(--accent-strong)]"
                  aria-hidden="true"
                >
                  {username.slice(0, 1) || "S"}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[0.9rem] font-semibold text-[var(--text)]">
                    @{username}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[0.73rem] text-[var(--muted)]">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: activeMeta.accent }}
                    />
                    <span className="truncate">{activeMeta.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{(prefs.targetCefr ?? "A2")} track</span>
                  </div>
                </div>
              </section>

              {/* Target CEFR */}
              <section>
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                    Goal &amp; Pace
                  </span>
                  <span className="h-px flex-1 bg-[var(--border)]" aria-hidden="true" />
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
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
                        className={`flex min-h-[60px] flex-col items-start justify-center gap-0.5 rounded-[var(--radius-md)] border px-3.5 py-2.5 text-left transition-all active:scale-[0.985] ${
                          active
                            ? "border-[var(--accent-line)] bg-[var(--accent-soft)]"
                            : "border-[var(--border)] bg-[var(--panel-soft)] hover:border-[var(--border-strong)] hover:bg-[var(--panel-raised)]"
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
                <div className="mt-3">
                  <div className="mb-1.5 text-[11px] font-medium text-[var(--muted)]">
                    Daily Goal (Cards)
                  </div>
                  <div className="grid grid-cols-4 gap-1 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-1">
                    {[25, 40, 60, 100].map((g) => {
                      const active = prefs.dailyGoalCards === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => void onUpdatePrefs({ dailyGoalCards: g })}
                          className={`min-h-[44px] rounded-[var(--radius-sm)] text-[0.86rem] font-medium tabular-nums transition-all ${
                            active
                              ? "bg-[var(--panel-raised)] text-[var(--accent-strong)] shadow-[0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_var(--border-strong)]"
                              : "bg-transparent text-[var(--muted)] hover:text-[var(--text-soft)]"
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Arabic Reading Display — Live Mini-Preview + Font + Size + Vowel Fading */}
              {hasDisplayFading && (
              <section>
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                    Arabic Reading
                  </span>
                  <span className="h-px flex-1 bg-[var(--border)]" aria-hidden="true" />
                </div>

                {/* Live Mini-Preview */}
                <div className="mb-3 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[radial-gradient(ellipse_75%_60%_at_50%_0%,rgba(var(--accent-rgb),0.08)_0%,transparent_72%),var(--bg-elevated)] px-4 py-3.5 text-center">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-[var(--muted)]">
                    <span className="uppercase tracking-[0.1em]">Preview</span>
                    <span className="text-[var(--accent-strong)]">
                      {FONT_OPTIONS.find((f) => f.id === prefs.arabicFont)?.name ?? "Modern"} ·{" "}
                      {prefs.arabicSize} · {prefs.harakatMode}
                    </span>
                  </div>
                  <div
                    dir="rtl"
                    lang="ar"
                    className="flex min-h-[3.3rem] items-center justify-center leading-[1.55] text-[var(--text)] transition-all duration-200"
                    style={{
                      fontFamily:
                        FONT_OPTIONS.find((f) => f.id === prefs.arabicFont)?.fontFamily ??
                        FONT_OPTIONS[0]!.fontFamily,
                      fontSize:
                        prefs.arabicSize === "S"
                          ? "1.35rem"
                          : prefs.arabicSize === "L"
                            ? "1.95rem"
                            : prefs.arabicSize === "XL"
                              ? "2.25rem"
                              : "1.65rem",
                    }}
                  >
                    {prefs.harakatMode === "plain"
                      ? isAlgerian
                        ? "راني مليح، الحمد لله"
                        : "كيفك اليوم؟ تمام"
                      : isAlgerian
                        ? "رَانِي مْلِيح، الْحَمْدُ لِلّٰه"
                        : "كِيفَك الْيَوْم؟ تَمَام"}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--muted)]">
                    {prefs.harakatMode === "adaptive"
                      ? "Vowels fade out as words grow familiar."
                      : prefs.harakatMode === "full"
                        ? "All vowel marks stay visible."
                        : "Everyday unvoweled script."}
                  </div>
                </div>

                {/* Font selector */}
                <div className="grid grid-cols-3 gap-2">
                  {FONT_OPTIONS.map((f) => {
                    const active = prefs.arabicFont === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => void onUpdatePrefs({ arabicFont: f.id })}
                        className={`flex min-h-[68px] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] border py-2 text-center transition-all active:scale-[0.98] ${
                          active
                            ? "border-[var(--accent-line)] bg-[var(--accent-soft)]"
                            : "border-[var(--border)] bg-[var(--panel-soft)] hover:border-[var(--border-strong)] hover:bg-[var(--panel-raised)]"
                        }`}
                      >
                        <span
                          className="font-normal"
                          style={{ fontFamily: f.fontFamily, fontSize: `calc(1.25rem * ${f.scale})` }}
                          lang="ar"
                          dir="rtl"
                        >
                          أَهْلًا
                        </span>
                        <span className="text-[11px] font-medium text-[var(--text-soft)]">
                          {f.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Size & Vowel Marks */}
                <div className="mt-3 grid grid-cols-1 gap-3">
                  <div>
                    <div className="mb-1.5 text-[11px] font-medium text-[var(--muted)]">Size</div>
                    <div className="grid grid-cols-4 gap-1 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-1">
                      {(["S", "M", "L", "XL"] as const).map((sz) => {
                        const active = prefs.arabicSize === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => void onUpdatePrefs({ arabicSize: sz })}
                            className={`min-h-[44px] rounded-[var(--radius-sm)] text-[0.84rem] font-medium transition-all ${
                              active
                                ? "bg-[var(--panel-raised)] text-[var(--accent-strong)] shadow-[0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_var(--border-strong)]"
                                : "bg-transparent text-[var(--muted)] hover:text-[var(--text-soft)]"
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[11px] font-medium text-[var(--muted)]">
                      Vowel Marks
                    </div>
                    <div className="grid grid-cols-3 gap-1 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)] p-1">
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
                            className={`min-h-[44px] rounded-[var(--radius-sm)] text-[0.84rem] font-medium transition-all ${
                              active
                                ? "bg-[var(--panel-raised)] text-[var(--accent-strong)] shadow-[0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_var(--border-strong)]"
                                : "bg-transparent text-[var(--muted)] hover:text-[var(--text-soft)]"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
              )}

              {/* Single Grouped Hairline Switch List (iOS / Things 3 style) */}
              <section>
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                    Experience
                  </span>
                  <span className="h-px flex-1 bg-[var(--border)]" aria-hidden="true" />
                </div>
                <div className="divide-y divide-[var(--border)] overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)]">
                  <SettingSwitchRow
                    id="pref-sound-effects"
                    title="Sound effects"
                    description="Chimes for correct recalls and streaks"
                    checked={Boolean(prefs.soundEffects)}
                    onToggle={() => void onUpdatePrefs({ soundEffects: !prefs.soundEffects })}
                  />

                  <SettingSwitchRow
                    id="pref-reduced-motion"
                    title="Reduced motion"
                    description="Minimize transitions and floating effects"
                    checked={Boolean(prefs.reducedMotion)}
                    onToggle={() => void onUpdatePrefs({ reducedMotion: !prefs.reducedMotion })}
                  />

                  <SettingSwitchRow
                    id="pref-invisible-ink"
                    title="Invisible Ink default"
                    description="Veil eligible prompts until tapped"
                    checked={Boolean(prefs.invisibleInkDefault)}
                    onToggle={() =>
                      void onUpdatePrefs({ invisibleInkDefault: !prefs.invisibleInkDefault })
                    }
                  />
                </div>
              </section>

              {/* Optional BYOK Gemini API Key */}
              <details
                ref={byokDetailsRef}
                className="group overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)]"
                onToggle={(e) => {
                  if (e.currentTarget.open) fetchKeyStatus();
                }}
              >
                <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-[0.86rem] font-medium text-[var(--text)] [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-2">
                    <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>Gemini API Key</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-[11px] tabular-nums text-[var(--muted)]">
                      {localByokLast4
                        ? `Browser ••••${localByokLast4}`
                        : keyStatus?.hasSavedKey
                          ? `Saved ••••${keyStatus.keyLast4 ?? ""}`
                          : "Optional"}
                    </span>
                    <ChevronDown className="h-4 w-4 text-[var(--muted)] transition-transform duration-200 group-open:rotate-180" />
                  </span>
                </summary>
                <div className="space-y-3 border-t border-[var(--border)] px-3.5 py-3.5">
                  <p className="m-0 text-[0.75rem] leading-relaxed text-[var(--muted)]">
                    Core lessons work <strong className="font-medium text-[var(--text-soft)]">without a key</strong>. Add a free Google AI Studio key for HD audio, roleplay chat, and Live Voice.
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] bg-[var(--panel-soft)] px-3 py-2 text-[0.74rem]">
                    <span className="text-[var(--text-soft)]">Create a free key, paste, and tap Test</span>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 font-medium text-[var(--accent-strong)] underline-offset-2 hover:underline"
                    >
                      AI Studio
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {keyLoading ? (
                    <div className="flex items-center gap-2 py-1 text-[0.76rem] text-[var(--muted)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                      <span>Checking key status…</span>
                    </div>
                  ) : (
                    <>
                      <div className="relative">
                        <input
                          type={showByokInput ? "text" : "password"}
                          value={byokInput}
                          onChange={(e) => setByokInput(e.target.value)}
                          placeholder="AIza…"
                          autoComplete="off"
                          autoCapitalize="none"
                          autoCorrect="off"
                          inputMode="text"
                          enterKeyHint="done"
                          spellCheck={false}
                          aria-label="Gemini API key"
                          className="min-h-[46px] w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-soft)] py-2 pl-3 pr-12 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)]/65 focus:border-[var(--accent)] sm:text-[13px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowByokInput((v) => !v)}
                          aria-label={showByokInput ? "Hide API key" : "Show API key"}
                          className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--text)]"
                        >
                          {showByokInput ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      <p className="m-0 text-[11px] text-[var(--faint)]">
                        {keyStatus?.canPersistEncrypted
                          ? "Stored envelope-encrypted (AES-256-GCM) in your account. Never returned in plaintext."
                          : "This server doesn't have SPEAQ_KEY_ENCRYPTION_SECRET set — your key stays in this browser only and clears on sign-out."}
                      </p>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={keyBusy !== null || byokInput.trim().length === 0}
                          onClick={() => void handleSaveByokKey()}
                          className="button button--accent min-h-[44px] flex-1 disabled:opacity-50"
                        >
                          {keyBusy === "save" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : null}
                          <span>Save key</span>
                        </button>
                        <button
                          type="button"
                          disabled={
                            keyBusy !== null ||
                            (!byokInput.trim() && !localByokLast4 && !keyStatus?.hasSavedKey)
                          }
                          onClick={() => void handleTestByokKey()}
                          className="button min-h-[44px] flex-1 disabled:opacity-50"
                        >
                          {keyBusy === "test" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : null}
                          <span>Test key</span>
                        </button>
                        {(localByokLast4 || keyStatus?.hasSavedKey) && (
                          <button
                            type="button"
                            disabled={keyBusy !== null}
                            onClick={() => void handleRemoveByokKey()}
                            aria-label="Remove saved Gemini API key"
                            className="button min-h-[44px] px-3 text-[var(--error-strong)] hover:border-[var(--error-line)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {keyFeedback && (
                        <p
                          className={`m-0 text-[0.74rem] leading-snug ${
                            keyFeedback.kind === "ok"
                              ? "text-[var(--correct-strong)]"
                              : keyFeedback.kind === "warn"
                                ? "text-[var(--note)]"
                                : "text-[var(--error-strong)]"
                          }`}
                        >
                          {keyFeedback.text}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </details>

              {/* Calm Collapsed AI Usage Disclosure */}
              <details
                className="group overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)]"
                onToggle={(e) => {
                  if (e.currentTarget.open) fetchQuota();
                }}
              >
                <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-[0.84rem] font-medium text-[var(--text)] [&::-webkit-details-marker]:hidden">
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
                      No Gemini key active yet — add your own free key above for AI tutor and HD voice audio. Core A0–A2 works without one.
                    </p>
                  ) : quota.keySource === "byok" ? (
                    <div className="space-y-2.5 text-[0.78rem]">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--text-soft)]">Active source</span>
                        <span className="text-[11.5px] font-medium tabular-nums text-[var(--correct-strong)]">
                          Your Gemini key{quota.byokLast4 ? ` ••••${quota.byokLast4}` : ""}
                        </span>
                      </div>
                      <p className="m-0 text-[0.72rem] leading-relaxed text-[var(--muted)]">
                        Requests run against your own Google AI Studio quota.
                      </p>
                      <div className="divide-y divide-[var(--border)] rounded-[var(--radius-sm)] bg-[var(--panel-soft)] px-3">
                        <div className="flex items-center justify-between py-2">
                          <span className="text-[var(--muted)]">AI tutor turns today</span>
                          <span className="font-medium tabular-nums text-[var(--text)]">
                            {quota.byokUsage?.flashCalls ?? 0}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-2">
                          <span className="text-[var(--muted)]">Answer grading today</span>
                          <span className="font-medium tabular-nums text-[var(--text)]">
                            {quota.byokUsage?.decisionCalls ?? 0}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-2">
                          <span className="text-[var(--muted)]">New voice clips today</span>
                          <span className="font-medium tabular-nums text-[var(--text)]">
                            {(quota.byokUsage?.ttsLiteCalls ?? 0) +
                              (quota.byokUsage?.ttsFlashCalls ?? 0)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-2">
                          <span className="text-[var(--muted)]">Live calls today</span>
                          <span className="font-medium tabular-nums text-[var(--text)]">
                            {quota.byokUsage?.liveSessions ?? 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="m-0 text-[0.76rem] text-[var(--muted)]">
                      No Gemini key active yet — add your own free key above for AI tutor, live voice, and HD audio. Core A0–A2 works without one.
                    </p>
                  )}
                </div>
              </details>

              {/* Calm Collapsed Advanced Nateq Import Bridge */}
              {hasNateqSync && (
              <details className="group overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel-soft)]">
                <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-[0.84rem] font-medium text-[var(--text)] [&::-webkit-details-marker]:hidden">
                  <span>Import from Nateq</span>
                  <ChevronDown className="h-4 w-4 text-[var(--muted)] transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="border-t border-[var(--border)] px-3.5 py-3.5">
                  <p className="m-0 mb-2.5 text-[0.74rem] leading-relaxed text-[var(--muted)]">
                    Paste Nateq JSON to import Shami progress, or export yours back.
                  </p>
                  <textarea
                    rows={3}
                    value={syncText}
                    onChange={(e) => setSyncText(e.target.value)}
                    placeholder='{"levantine:بدي": 3, "levantine:هلق": 2}'
                    dir="ltr"
                    lang="en"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="mb-2.5 min-h-[92px] w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-soft)] p-3 text-[16px] leading-snug text-[var(--text)] placeholder:text-[var(--faint)]/65 focus:border-[var(--accent)] sm:text-[13px]"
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
              )}

              {/* Data & Privacy */}
              <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <SectionTitle size="sm">Data &amp; Privacy</SectionTitle>
                  {dataFeedback && (
                    <span
                      role="status"
                      className={`text-[11px] font-medium ${
                        dataFeedback.kind === "ok"
                          ? "text-[var(--correct-strong)]"
                          : "text-[var(--error-strong)]"
                      }`}
                    >
                      {dataFeedback.text}
                    </span>
                  )}
                </div>
                <GroupedList topBorder={true} bottomBorder={true}>
                  <ListRow
                    title="Export progress JSON"
                    subtitle="Download cards, review logs, sessions, preferences, and streak."
                    leading={
                      exportingAccount ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[var(--muted)]" aria-hidden="true" />
                      ) : (
                        <Download className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                      )
                    }
                    disabled={exportingAccount}
                    onClick={() => void handleExportAccountJson()}
                  />
                  <ListRow
                    title={
                      <span className="text-[var(--error-strong)]">Delete account</span>
                    }
                    subtitle="Permanently remove your profile and all saved learning history."
                    leading={
                      <Trash2 className="h-4 w-4 text-[var(--error-strong)]" aria-hidden="true" />
                    }
                    onClick={() => {
                      setDeleteConfirmText("");
                      setDeleteError(null);
                      setDeleteDialogOpen(true);
                    }}
                  />
                </GroupedList>
              </div>

              {/* Account */}
              <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-4">
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProfile();
                    }}
                    className="group flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-soft)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--panel-raised)]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                        <User className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-[var(--text)]">
                          Profile &amp; Following
                        </span>
                        <span className="block truncate text-[11.5px] text-[var(--muted)]">
                          Private by default · manage handle, bio &amp; follows
                        </span>
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-[var(--faint)] transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                )}
                {onUpdateDisplayName && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="settings-display-name"
                        className="text-[11px] font-medium text-[var(--muted)]"
                      >
                        Display name
                      </label>
                      {displayNameFeedback && (
                        <span
                          role="status"
                          className={`text-[11px] font-medium ${
                            displayNameFeedback.kind === "ok"
                              ? "text-[var(--correct-strong)]"
                              : "text-[var(--error-strong)]"
                          }`}
                        >
                          {displayNameFeedback.text}
                        </span>
                      )}
                    </div>
                    <form
                      className="flex items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSaveDisplayName();
                      }}
                    >
                      <input
                        id="settings-display-name"
                        type="text"
                        value={displayNameDraft}
                        onChange={(e) => {
                          setDisplayNameDraft(e.target.value);
                          if (displayNameFeedback) setDisplayNameFeedback(null);
                        }}
                        onBlur={() => void handleSaveDisplayName()}
                        placeholder={displayNamePlaceholder}
                        maxLength={DISPLAY_NAME_MAX_LENGTH}
                        autoComplete="nickname"
                        inputMode="text"
                        enterKeyHint="done"
                        className="min-h-[44px] min-w-0 flex-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-soft)] px-3 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)]/65 focus:border-[var(--accent)] sm:text-[13px]"
                      />
                      <button
                        type="submit"
                        disabled={
                          displayNameSaving ||
                          displayNameDraft.trim() === (displayName ?? "").trim()
                        }
                        className="button min-h-[44px] shrink-0 px-3.5 text-[12.5px] disabled:opacity-45"
                      >
                        {displayNameSaving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Save"
                        )}
                      </button>
                    </form>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] text-[var(--muted)]">@{username}</span>
                  <button
                    type="button"
                    onClick={() => void onLogout()}
                    className="button button--danger min-h-[46px] px-4"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign out
                  </button>
                </div>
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
      <DialogShell
        open={deleteDialogOpen}
        onClose={() => {
          if (deletingAccount) return;
          setDeleteDialogOpen(false);
          setDeleteConfirmText("");
          setDeleteError(null);
        }}
        title="Delete account?"
        eyebrow="Permanent action"
        subtitle="This permanently deletes your profile, preferences, FSRS cards, review logs, sessions, and saved AI keys. This cannot be undone."
        size="sm"
        closeLabel="Cancel account deletion"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="md"
              disabled={deletingAccount}
              onClick={() => {
                setDeleteDialogOpen(false);
                setDeleteConfirmText("");
                setDeleteError(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="md"
              loading={deletingAccount}
              disabled={deleteConfirmText.trim() !== "DELETE"}
              onClick={() => void handleConfirmDeleteAccount()}
            >
              Delete permanently
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
            <span className="text-[12.5px] text-[var(--muted)]">
              Want a backup first?
            </span>
            <Button
              variant="ghost"
              size="sm"
              loading={exportingAccount}
              onClick={() => void handleExportAccountJson()}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON
            </Button>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="delete-account-confirm"
              className="text-[12.5px] font-medium text-[var(--text-soft)]"
            >
              Type <strong className="text-[var(--text)]">DELETE</strong> to confirm
            </label>
            <input
              id="delete-account-confirm"
              type="text"
              value={deleteConfirmText}
              onChange={(e) => {
                setDeleteConfirmText(e.target.value);
                if (deleteError) setDeleteError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && deleteConfirmText.trim() === "DELETE") {
                  e.preventDefault();
                  void handleConfirmDeleteAccount();
                }
              }}
              placeholder="DELETE"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={deletingAccount}
              className="min-h-[44px] w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-soft)] px-3 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)] focus:border-[var(--error-strong)] focus:outline-none"
            />
            {deleteError && (
              <p role="alert" className="m-0 text-[12px] font-medium text-[var(--error-strong)]">
                {deleteError}
              </p>
            )}
          </div>
        </div>
      </DialogShell>
    </div>
  );
}

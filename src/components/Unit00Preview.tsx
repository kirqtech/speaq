"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Volume2 } from "lucide-react";
import {
  formatPreviewNote,
  getPreviewArabicText,
  UNIT00_PREVIEW_DATA,
  type Unit00PreviewPhrase,
} from "@/data/unit00-preview";
import {
  getLanguageMetaForTrack,
  getTrackMeta,
  listLanguageMetas,
} from "@/lib/languages/meta-registry";
import type { TrackId } from "@/lib/languages/types";
import {
  canUseWebSpeech,
  speakWithWebSpeech,
  stopWebSpeech,
  waitForSpeechVoices,
} from "@/lib/audio/web-speech";
import { BidiText } from "./BidiText";

interface Unit00PreviewProps {
  dialect: TrackId;
  onSelectDialect: (dialect: TrackId) => void;
  onBack: () => void;
  onCreateAccount: () => void;
}

export function Unit00Preview({
  dialect,
  onSelectDialect,
  onBack,
  onCreateAccount,
}: Unit00PreviewProps) {
  const [showHarakat, setShowHarakat] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const playbackIdRef = useRef(0);
  const backButtonRef = useRef<HTMLButtonElement | null>(null);

  const meta = UNIT00_PREVIEW_DATA[dialect];
  const activeTrackMeta = getTrackMeta(dialect);
  const activeLangMeta = getLanguageMetaForTrack(dialect);
  const languages = listLanguageMetas();
  const hasDisplayFading = activeTrackMeta.features.hasHarakatFading;
  const showTranslit =
    activeTrackMeta.features.hasArabizi || Boolean(activeTrackMeta.features.hasTranslitMode);
  const isArabic = activeTrackMeta.script === "arabic";

  const stopAudio = useCallback(() => {
    playbackIdRef.current += 1;
    stopWebSpeech();
    setPlayingId(null);
  }, []);

  useEffect(() => {
    const supported = canUseWebSpeech();
    setSpeechSupported(supported);
    if (supported) {
      void waitForSpeechVoices(500);
    }
    backButtonRef.current?.focus();

    return () => {
      playbackIdRef.current += 1;
      stopWebSpeech();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        stopAudio();
        onBack();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onBack, stopAudio]);

  const handleDialectChange = (nextDialect: TrackId) => {
    if (nextDialect === dialect) return;
    stopAudio();
    setExpandedId(null);
    onSelectDialect(nextDialect);
  };

  const handleBack = () => {
    stopAudio();
    onBack();
  };

  const handleCreateAccount = () => {
    stopAudio();
    onCreateAccount();
  };

  const togglePlay = async (phrase: Unit00PreviewPhrase) => {
    if (playingId === phrase.id) {
      stopAudio();
      return;
    }

    const playbackId = ++playbackIdRef.current;
    stopWebSpeech();
    const attemptSpeak = () =>
      speakWithWebSpeech({
        text: phrase.arabicVoweled,
        dialectId: phrase.dialectId,
        onStart: () => {
          if (playbackIdRef.current === playbackId) {
            setPlayingId(phrase.id);
          }
        },
        onEnd: () => {
          if (playbackIdRef.current === playbackId) {
            setPlayingId(null);
          }
        },
        onError: () => {
          if (playbackIdRef.current === playbackId) {
            setPlayingId(null);
          }
        },
      });

    let result = attemptSpeak();
    if (!result.started && result.reason === "no-voice" && canUseWebSpeech()) {
      await waitForSpeechVoices(350);
      if (playbackIdRef.current !== playbackId) return;
      result = attemptSpeak();
    }
    if (!result.started && playbackIdRef.current === playbackId) {
      setPlayingId(null);
    }
  };

  return (
    <div
      className="flex min-h-[100dvh] items-start justify-center overflow-x-clip px-4 py-5 sm:items-center sm:px-8 sm:py-8"
      style={{
        background:
          "radial-gradient(ellipse 60% 48% at 18% 20%, rgba(var(--accent-rgb), 0.10) 0%, transparent 70%), radial-gradient(ellipse 46% 40% at 84% 82%, rgba(var(--voice-rgb), 0.05) 0%, transparent 68%), var(--bg)",
      }}
    >
      <section
        aria-labelledby="unit00-preview-heading"
        className="animate-fade-up mx-auto w-full max-w-[44rem] rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg-elevated)]/90 p-5 shadow-[0_28px_80px_-28px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(245,241,234,0.06)] sm:p-8"
      >
        <div className="flex items-center justify-between gap-3">
          <button
            ref={backButtonRef}
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-full border border-transparent px-2.5 text-[0.82rem] font-medium text-[var(--muted)] transition-colors hover:border-[var(--border)] hover:bg-[var(--panel)] hover:text-[var(--text-soft)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <span className="rounded-full border border-[var(--border)] bg-[var(--panel)]/80 px-2.5 py-1 text-[0.7rem] font-medium tracking-[0.04em] text-[var(--muted)]">
            Unit 00 · Preview
          </span>
        </div>

        <div className="mt-4 space-y-1.5">
          <h1
            id="unit00-preview-heading"
            className="font-display-serif m-0 text-[clamp(1.75rem,3vw,2.2rem)] font-normal leading-[1.15] text-[var(--text)]"
          >
            Try five real phrases first
          </h1>
          <p className="m-0 text-[0.88rem] leading-relaxed text-[var(--muted)]">
            {meta.subtitle}. Tap any card to reveal its meaning.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-2">
            {languages.length > 1 && (
              <div
                className="inline-flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Preview language"
              >
                {languages.map((lang) => {
                  const active = activeLangMeta.id === lang.id;
                  const firstTrackId = lang.trackIds[0];
                  if (!firstTrackId) return null;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleDialectChange(firstTrackId)}
                      className={`inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-full border px-3 text-[0.74rem] font-medium transition-all duration-200 ${
                        active
                          ? "border-[var(--border-strong)] bg-[var(--panel-raised)] text-[var(--text)]"
                          : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:border-[var(--border-hover)] hover:text-[var(--text-soft)]"
                      }`}
                    >
                      <span>{lang.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeLangMeta.trackIds.length > 1 && (
              <div
                className="inline-flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Preview dialect"
              >
                {activeLangMeta.trackIds.map((trackId) => {
                  const option = UNIT00_PREVIEW_DATA[trackId];
                  const active = dialect === trackId;
                  return (
                    <button
                      key={trackId}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleDialectChange(trackId)}
                      className={`inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-full border px-3.5 text-[0.78rem] font-medium transition-all duration-200 ${
                        active
                          ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--text)] shadow-sm"
                          : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:border-[var(--border-hover)] hover:text-[var(--text-soft)]"
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full transition-transform duration-200"
                        style={{
                          background: option.dotColor,
                          transform: active ? "scale(1.1)" : "scale(1)",
                        }}
                      />
                      <span>{option.pillLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {hasDisplayFading && (
            <button
              type="button"
              aria-pressed={showHarakat}
              onClick={() => setShowHarakat((prev) => !prev)}
              className={`inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-full border px-3.5 text-[0.78rem] font-medium transition-all duration-200 ${
                showHarakat
                  ? "border-[var(--border-strong)] bg-[var(--panel-raised)] text-[var(--text-soft)]"
                  : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:border-[var(--border-hover)] hover:text-[var(--text-soft)]"
              }`}
            >
              <span>Vowels</span>
              <span className="text-[0.7rem] font-semibold tabular-nums text-[var(--accent-strong)]">
                {showHarakat ? "ON" : "OFF"}
              </span>
            </button>
          )}
        </div>

        <ul className="mt-5 flex list-none flex-col gap-3 p-0" aria-label={`${meta.label} Unit 00 phrases`}>
          {meta.phrases.map((phrase) => {
            const isExpanded = expandedId === phrase.id;
            const isPlaying = playingId === phrase.id;
            const panelId = `unit00-meaning-${phrase.id}`;
            const arabicText = getPreviewArabicText(phrase, showHarakat);
            const audioLabel = isPlaying
              ? `Stop audio for ${showTranslit ? phrase.translit : phrase.arabicVoweled}`
              : `Listen to ${showTranslit ? phrase.translit : phrase.arabicVoweled} in ${meta.label}`;

            return (
              <li
                key={phrase.id}
                className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--panel)]/85 transition-colors duration-200 hover:border-[var(--border-hover)]"
              >
                <div className="flex items-center gap-2 p-3 sm:gap-3 sm:p-4">
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => togglePlay(phrase)}
                      aria-label={audioLabel}
                      aria-pressed={isPlaying}
                      title={audioLabel}
                      data-state={isPlaying ? "playing" : "idle"}
                      className={`relative inline-flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full border transition-all duration-150 active:scale-95 sm:h-9 sm:w-9 ${
                        isPlaying
                          ? "border-[var(--voice-line)] bg-[var(--voice-soft)] text-[var(--voice)] shadow-[0_0_0_2px_var(--voice-soft)]"
                          : "border-[var(--border)] bg-transparent text-[var(--muted)] hover:border-[var(--voice-line)] hover:bg-[var(--panel-raised)] hover:text-[var(--voice)]"
                      }`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    onClick={() =>
                      setExpandedId((current) => (current === phrase.id ? null : phrase.id))
                    }
                    className="flex min-h-[44px] min-w-0 flex-1 touch-manipulation items-center justify-between gap-3 rounded-[12px] px-1.5 py-1 text-left transition-colors"
                  >
                    <div className="min-w-0 flex flex-col gap-0.5">
                      {showTranslit ? (
                        <span className="text-[0.84rem] font-medium text-[var(--accent-strong)]">
                          {phrase.translit}
                        </span>
                      ) : (
                        <span
                          className="text-[clamp(1.18rem,3.4vw,1.45rem)] font-semibold leading-[1.35] text-[var(--text)]"
                          lang={activeTrackMeta.tts.htmlLang}
                          dir={activeTrackMeta.dir}
                        >
                          <bdi dir={activeTrackMeta.dir}>{phrase.arabicVoweled}</bdi>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 text-[0.72rem] text-[var(--faint)]">
                        <span>{isExpanded ? "Hide meaning" : "Tap to reveal"}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </div>

                    {showTranslit && (
                      <div
                        className={`${
                          isArabic
                            ? "arabic-inline text-[clamp(1.45rem,4.5vw,1.9rem)] leading-[1.5]"
                            : "text-[clamp(1.18rem,3.6vw,1.45rem)] leading-[1.35]"
                        } shrink-0 font-semibold text-[var(--text)]`}
                        dir={activeTrackMeta.dir}
                        lang={activeTrackMeta.tts.htmlLang}
                      >
                        <bdi dir={activeTrackMeta.dir}>
                          {isArabic ? arabicText : phrase.arabicVoweled}
                        </bdi>
                      </div>
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div
                    id={panelId}
                    className="animate-fade-up border-t border-[var(--border)]/80 px-4 py-3.5 text-[0.86rem] leading-relaxed sm:px-5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-medium text-[var(--text)]">
                        {phrase.translationEn}
                      </span>
                      <span className="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[0.72rem] font-medium text-[var(--muted)]">
                        {phrase.kind}
                      </span>
                    </div>

                    {phrase.literalGloss && (
                      <p className="mt-1.5 mb-0 text-[0.8rem] text-[var(--muted)]">
                        Literally:{" "}
                        <span className="text-[var(--text-soft)]">
                          <BidiText text={phrase.literalGloss} dir={activeTrackMeta.dir} />
                        </span>
                      </p>
                    )}

                    {phrase.note && (
                      <p className="mt-2 mb-0 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg-elevated)]/75 px-3 py-2 text-[0.78rem] text-[var(--muted)]">
                        <span className="font-medium text-[var(--text-soft)]">
                          {phrase.noteLabel}:
                        </span>{" "}
                        <BidiText text={formatPreviewNote(phrase.note)} dir={activeTrackMeta.dir} />
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-6 flex flex-col gap-3 border-t border-[var(--border)]/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0 text-[0.76rem] text-[var(--faint)]">
            No account or API key used for this preview.
          </p>
          <button
            type="button"
            onClick={handleCreateAccount}
            className="button button--primary touch-target-lg w-full rounded-[var(--radius-sm)] text-[0.9rem] sm:w-auto"
          >
            Create free account to save progress
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}

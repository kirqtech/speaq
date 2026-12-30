"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Keyboard,
  Mic,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import { BidiText } from "@/components/BidiText";
import {
  Badge,
  Button,
  DialogShell,
  Eyebrow,
  GroupedList,
  ListRow,
  MetricValue,
  ProgressBar,
  SectionTitle,
  SurfaceCard,
  TonalCell,
} from "@/components/ui";
import { aiFetch } from "@/lib/ai/client";
import { playTtsAudio, stopAllAppAudio } from "@/lib/audio/player";
import { speakWithWebSpeech } from "@/lib/audio/web-speech";
import { withClientTzHeaders } from "@/lib/date";
import { scoreEitCheckpoint } from "@/lib/eit/scoring";
import { getLanguageMetaForTrack, getTrackMeta } from "@/lib/languages/meta-registry";
import type {
  EitAiEvaluationDTO,
  EitCheckpointDTO,
  EitSelfScore,
} from "@/lib/types-curriculum";

type ItemPhase = "listen" | "pause" | "respond" | "self_check";

interface EitCheckpointViewProps {
  open: boolean;
  checkpoint: EitCheckpointDTO;
  /** True when launched from an optional placement shortcut rather than a milestone unit. */
  isPlacementShortcut?: boolean;
  reducedMotion?: boolean;
  onClose: () => void;
  onCompleted?: (scorePct: number) => void;
}

const PAUSE_DURATION_MS = 1500;
const MAX_RECORD_MS = 12_000;

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read audio blob."));
    reader.readAsDataURL(blob);
  });
}

function chooseRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  return candidates.find((c) => MediaRecorder.isTypeSupported(c));
}

export function EitCheckpointView({
  open,
  checkpoint,
  isPlacementShortcut = false,
  reducedMotion = false,
  onClose,
  onCompleted,
}: EitCheckpointViewProps) {
  const trackMeta = getTrackMeta(checkpoint.trackId);
  const langMeta = getLanguageMetaForTrack(checkpoint.trackId);
  const dir = langMeta.dir;
  const htmlLang = trackMeta.tts.htmlLang;

  const [itemIndex, setItemIndex] = useState(0);
  const [phase, setPhase] = useState<ItemPhase>("listen");
  const [finished, setFinished] = useState(false);

  // Audio playback state
  const [playingTarget, setPlayingTarget] = useState(false);
  const [loadingTarget, setLoadingTarget] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [hasListened, setHasListened] = useState(false);

  // Pause countdown state
  const [pauseProgress, setPauseProgress] = useState(0);

  // Local response state (never auto-uploaded!)
  const [responseMode, setResponseMode] = useState<"voice" | "type">("voice");
  const [typedText, setTypedText] = useState("");
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [localAudioUrl, setLocalAudioUrl] = useState<string | null>(null);
  const [localAudioBlob, setLocalAudioBlob] = useState<Blob | null>(null);
  const [playingLocal, setPlayingLocal] = useState(false);

  // Scores & optional explicit BYOK AI reviews
  const [scores, setScores] = useState<Record<string, EitSelfScore>>({});
  const [aiReviews, setAiReviews] = useState<Record<string, EitAiEvaluationDTO>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNeedsByok, setAiNeedsByok] = useState(false);

  // Persistence state
  const [savingSummary, setSavingSummary] = useState(false);
  const [savedSummary, setSavedSummary] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recorderMimeTypeRef = useRef<string | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pauseIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pauseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localAudioElRef = useRef<HTMLAudioElement | null>(null);
  const localUrlRef = useRef<string | null>(null);
  const savedOnceRef = useRef(false);

  const currentItem = checkpoint.items[itemIndex] ?? checkpoint.items[0];
  const currentAiReview = currentItem ? aiReviews[currentItem.id] : undefined;

  const stopMediaTracks = useCallback(() => {
    if (recordTimerRef.current) {
      clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const rec = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (rec) {
      rec.onstop = null;
      rec.ondataavailable = null;
      if (rec.state !== "inactive") {
        try {
          rec.stop();
        } catch {
          // Ignore stop errors on detached recorder.
        }
      }
    }
    const stream = mediaStreamRef.current;
    mediaStreamRef.current = null;
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors.
        }
      }
    }
  }, []);

  const stopLocalPlayback = useCallback(() => {
    const el = localAudioElRef.current;
    localAudioElRef.current = null;
    if (el) {
      el.onended = null;
      el.onerror = null;
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore pause errors.
      }
    }
    if (mountedRef.current) setPlayingLocal(false);
  }, []);

  const revokeLocalUrl = useCallback(() => {
    const prev = localUrlRef.current;
    localUrlRef.current = null;
    if (prev) {
      try {
        URL.revokeObjectURL(prev);
      } catch {
        // Ignore revoke errors.
      }
    }
  }, []);

  const clearPauseTimer = useCallback(() => {
    if (pauseIntervalRef.current) {
      clearInterval(pauseIntervalRef.current);
      pauseIntervalRef.current = null;
    }
    if (pauseTimeoutRef.current) {
      clearTimeout(pauseTimeoutRef.current);
      pauseTimeoutRef.current = null;
    }
  }, []);

  // Reset per-item transient state cleanly when moving between items
  const resetItemState = useCallback(() => {
    stopAllAppAudio();
    stopMediaTracks();
    stopLocalPlayback();
    clearPauseTimer();
    revokeLocalUrl();
    setPhase("listen");
    setPlayingTarget(false);
    setLoadingTarget(false);
    setAudioNotice(null);
    setHasListened(false);
    setPauseProgress(0);
    setTypedText("");
    setRecording(false);
    setMicError(null);
    setLocalAudioUrl(null);
    setLocalAudioBlob(null);
    setAiLoading(false);
    setAiError(null);
    setAiNeedsByok(false);
  }, [clearPauseTimer, revokeLocalUrl, stopLocalPlayback, stopMediaTracks]);

  // Reset everything when checkpoint changes or modal opens/closes
  useEffect(() => {
    if (!open) {
      resetItemState();
      return;
    }
    resetItemState();
    setItemIndex(0);
    setFinished(false);
    setScores({});
    setAiReviews({});
    setSavingSummary(false);
    setSavedSummary(false);
    setSaveError(null);
    savedOnceRef.current = false;
  }, [open, checkpoint.id, resetItemState]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopAllAppAudio();
      stopMediaTracks();
      stopLocalPlayback();
      clearPauseTimer();
      revokeLocalUrl();
    };
  }, [clearPauseTimer, revokeLocalUrl, stopLocalPlayback, stopMediaTracks]);

  const startPausePhase = useCallback(() => {
    clearPauseTimer();
    setPhase("pause");
    if (reducedMotion) {
      setPauseProgress(100);
      pauseTimeoutRef.current = setTimeout(() => {
        pauseTimeoutRef.current = null;
        if (mountedRef.current) setPhase("respond");
      }, PAUSE_DURATION_MS);
      return;
    }
    const start = Date.now();
    setPauseProgress(0);
    pauseIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / PAUSE_DURATION_MS) * 100));
      if (!mountedRef.current) {
        clearPauseTimer();
        return;
      }
      setPauseProgress(pct);
      if (elapsed >= PAUSE_DURATION_MS) {
        clearPauseTimer();
        setPhase("respond");
      }
    }, 50);
  }, [clearPauseTimer, reducedMotion]);

  const handlePlayTarget = useCallback(async () => {
    if (!currentItem) return;
    stopLocalPlayback();
    setAudioNotice(null);
    setHasListened(true);

    const onStop = () => {
      if (mountedRef.current) {
        setPlayingTarget(false);
        setLoadingTarget(false);
      }
    };

    const result = await playTtsAudio({
      text: currentItem.targetText,
      dialectId: checkpoint.trackId,
      onLoading: () => {
        if (mountedRef.current) setLoadingTarget(true);
      },
      onPlaying: () => {
        if (mountedRef.current) {
          setLoadingTarget(false);
          setPlayingTarget(true);
        }
      },
      onEnded: () => {
        if (mountedRef.current) {
          setPlayingTarget(false);
          setLoadingTarget(false);
          if (phase === "listen") {
            startPausePhase();
          }
        }
      },
      onStop,
      onAudioError: () => {
        if (mountedRef.current) {
          setPlayingTarget(false);
          setLoadingTarget(false);
          setAudioNotice("Audio could not play — you can still read or continue.");
        }
      },
      isMounted: () => mountedRef.current,
    });

    if (result.status === "fallback" && mountedRef.current) {
      setLoadingTarget(false);
      const spoke = speakWithWebSpeech({
        text: currentItem.targetText,
        dialectId: checkpoint.trackId,
        onEnd: () => {
          if (mountedRef.current) {
            setPlayingTarget(false);
            if (phase === "listen") {
              startPausePhase();
            }
          }
        },
        onError: () => {
          if (mountedRef.current) {
            setPlayingTarget(false);
            setAudioNotice("Offline or voice unavailable — continue whenever you're ready.");
          }
        },
      });
      if (spoke) {
        setPlayingTarget(true);
        setAudioNotice("Using device voice fallback.");
      } else {
        setAudioNotice("Audio unavailable on this device — you can still self-check.");
      }
    }
  }, [checkpoint.trackId, currentItem, phase, startPausePhase, stopLocalPlayback]);

  const handleStartRecording = useCallback(async () => {
    setMicError(null);
    stopAllAppAudio();
    stopLocalPlayback();

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicError("Microphone recording isn't available here. You can type your response or skip.");
      setResponseMode("type");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      mediaStreamRef.current = stream;
      chunksRef.current = [];
      const mimeType = chooseRecorderMimeType();
      recorderMimeTypeRef.current = mimeType || null;
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (mediaRecorderRef.current !== recorder) return;
        mediaRecorderRef.current = null;
        const currentStream = mediaStreamRef.current;
        mediaStreamRef.current = null;
        if (currentStream) {
          currentStream.getTracks().forEach((t) => t.stop());
        }
        if (recordTimerRef.current) {
          clearTimeout(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        if (!mountedRef.current) return;
        setRecording(false);
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType || "audio/webm",
        });
        chunksRef.current = [];
        if (blob.size > 0) {
          revokeLocalUrl();
          const url = URL.createObjectURL(blob);
          localUrlRef.current = url;
          setLocalAudioUrl(url);
          setLocalAudioBlob(blob);
          setPhase("self_check");
        }
      };

      recorder.start();
      setRecording(true);
      recordTimerRef.current = setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
          mediaRecorderRef.current.stop();
        }
      }, MAX_RECORD_MS);
    } catch {
      setMicError("Microphone access was blocked or unavailable. Use type or skip instead.");
      setResponseMode("type");
    }
  }, [revokeLocalUrl, stopLocalPlayback]);

  const handleStopRecording = useCallback(() => {
    if (recordTimerRef.current) {
      clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === "recording") {
      rec.stop();
    } else {
      stopMediaTracks();
      setRecording(false);
    }
  }, [stopMediaTracks]);

  const handleToggleLocalPlayback = useCallback(async () => {
    if (!localAudioUrl) return;
    stopAllAppAudio();
    if (playingLocal) {
      stopLocalPlayback();
      return;
    }
    const audio = new Audio(localAudioUrl);
    localAudioElRef.current = audio;
    audio.onended = () => {
      if (mountedRef.current) {
        setPlayingLocal(false);
      }
      localAudioElRef.current = null;
    };
    audio.onerror = () => {
      if (mountedRef.current) {
        setPlayingLocal(false);
      }
      localAudioElRef.current = null;
    };
    try {
      await audio.play();
      if (mountedRef.current) setPlayingLocal(true);
    } catch {
      setPlayingLocal(false);
    }
  }, [localAudioUrl, playingLocal, stopLocalPlayback]);

  // Optional, strictly explicit opt-in BYOK Gemini second opinion
  const handleAskGemini = useCallback(async () => {
    if (!currentItem) return;
    const hasAudio = Boolean(localAudioBlob && localAudioBlob.size > 0);
    const hasText = typedText.trim().length > 0;
    if (!hasAudio && !hasText) {
      setAiError("Record aloud or type your attempt first before asking for an AI review.");
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setAiNeedsByok(false);

    try {
      const payload: Record<string, unknown> = {
        dialectId: checkpoint.trackId,
        targetText: currentItem.targetText,
        targetTranslit: currentItem.translit,
        meaningEn: currentItem.meaningEn,
        keyWords: currentItem.keyWords,
      };
      if (hasAudio && localAudioBlob) {
        payload.audioBase64 = await blobToBase64(localAudioBlob);
        payload.audioMimeType =
          localAudioBlob.type || recorderMimeTypeRef.current || "audio/webm";
      } else {
        payload.typedResponse = typedText.trim();
      }

      const res = await aiFetch("/api/eit/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        evaluation?: EitAiEvaluationDTO;
        error?: string;
        code?: string;
      };

      if (!mountedRef.current) return;

      if (res.status === 403 || data.code === "BYOK_REQUIRED") {
        setAiNeedsByok(true);
        setAiError(
          data.error ||
            "Add your own Gemini API key in Settings for optional AI second opinions. Self-check always works free."
        );
        return;
      }

      if (!res.ok || !data.evaluation) {
        setAiError(data.error || "Could not get an AI second opinion right now.");
        return;
      }

      setAiReviews((prev) => ({ ...prev, [currentItem.id]: data.evaluation! }));
      setScores((prev) => ({ ...prev, [currentItem.id]: data.evaluation!.verdict }));
    } catch {
      if (mountedRef.current) {
        setAiError("Network error while reaching Gemini. You can continue with self-check.");
      }
    } finally {
      if (mountedRef.current) setAiLoading(false);
    }
  }, [checkpoint.trackId, currentItem, localAudioBlob, typedText]);

  const summary = useMemo(
    () =>
      scoreEitCheckpoint(checkpoint.items, scores, {
        milestoneNumber: checkpoint.milestoneNumber,
        cefrBand: checkpoint.cefrBand,
      }),
    [checkpoint.cefrBand, checkpoint.items, checkpoint.milestoneNumber, scores]
  );

  const persistCompletion = useCallback(
    async (finalScores: Record<string, EitSelfScore>) => {
      if (savedOnceRef.current) return;
      savedOnceRef.current = true;
      setSavingSummary(true);
      setSaveError(null);

      const finalSummary = scoreEitCheckpoint(checkpoint.items, finalScores, {
        milestoneNumber: checkpoint.milestoneNumber,
        cefrBand: checkpoint.cefrBand,
      });
      const aiReviewedCount = Object.keys(aiReviews).length;

      try {
        const res = await fetch("/api/session/complete", {
          method: "POST",
          headers: withClientTzHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            dialectId: checkpoint.trackId,
            mode: "eit_checkpoint",
            unitId: checkpoint.unitId,
            cardsSeen: finalSummary.totalItems,
            cardsCorrect: finalSummary.cleanCount,
            summary: {
              checkpointId: checkpoint.id,
              unitId: checkpoint.unitId,
              milestoneNumber: checkpoint.milestoneNumber,
              cefrBand: checkpoint.cefrBand,
              scorePct: finalSummary.scorePct,
              cleanCount: finalSummary.cleanCount,
              partialCount: finalSummary.partialCount,
              missedCount: finalSummary.missedCount,
              skippedCount: finalSummary.skippedCount,
              scoredCount: finalSummary.scoredCount,
              aiReviewedCount,
              isPlacementShortcut,
              selfCheckedOnly: aiReviewedCount === 0,
            },
          }),
        });
        if (!res.ok) {
          throw new Error("Save failed");
        }
        if (mountedRef.current) {
          setSavedSummary(true);
        }
        onCompleted?.(finalSummary.scorePct);
      } catch {
        savedOnceRef.current = false;
        if (mountedRef.current) {
          setSaveError("Couldn't save this checkpoint to Progress right now.");
        }
      } finally {
        if (mountedRef.current) setSavingSummary(false);
      }
    },
    [aiReviews, checkpoint, isPlacementShortcut, onCompleted]
  );

  const advanceWithScore = useCallback(
    (score: EitSelfScore) => {
      if (!currentItem) return;
      const nextScores = { ...scores, [currentItem.id]: score };
      setScores(nextScores);

      if (itemIndex + 1 >= checkpoint.items.length) {
        resetItemState();
        setFinished(true);
        void persistCompletion(nextScores);
      } else {
        resetItemState();
        setItemIndex((prev) => prev + 1);
      }
    },
    [checkpoint.items.length, currentItem, itemIndex, persistCompletion, resetItemState, scores]
  );

  const progressPct = finished
    ? 100
    : Math.round(((itemIndex + (phase === "self_check" ? 0.8 : phase === "respond" ? 0.5 : phase === "pause" ? 0.3 : 0.1)) / checkpoint.items.length) * 100);

  const aiReviewedCount = Object.keys(aiReviews).length;

  return (
    <DialogShell
      open={open}
      onClose={onClose}
      size="lg"
      layout="dialog"
      title={checkpoint.title}
      subtitle={`${isPlacementShortcut ? "Optional placement check" : "Optional spoken checkpoint"} · ${checkpoint.items.length} short items`}
      ariaLabel={checkpoint.title}
    >
      <div className="flex flex-col gap-5 pb-2">
        <ProgressBar
          value={progressPct}
          size="sm"
          tone={finished ? "correct" : "accent"}
          ariaLabel="EIT checkpoint progress"
        />

        {finished ? (
          <div className="flex flex-col gap-5">
            <SurfaceCard className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <Eyebrow tone="accent">
                    {isPlacementShortcut ? "Placement check complete" : "Checkpoint complete"}
                  </Eyebrow>
                  <SectionTitle size="lg">
                    <span className="tabular-nums">
                      {summary.hasScores ? `${summary.scorePct}% recall` : "Completed"}
                    </span>
                  </SectionTitle>
                  <p className="m-0 max-w-[32rem] text-[0.86rem] leading-relaxed text-[var(--text-soft)]">
                    {summary.placementRecommendation.detail}
                  </p>
                </div>
                <div className="text-right">
                  <MetricValue
                    size="lg"
                    tone={
                      !summary.hasScores
                        ? "default"
                        : summary.scorePct >= 80
                          ? "correct"
                          : summary.scorePct >= 50
                            ? "warn"
                            : "default"
                    }
                  >
                    {summary.hasScores ? `${summary.scorePct}%` : "—"}
                  </MetricValue>
                  <div className="mt-1">
                    <Badge tone={summary.scorePct >= 80 ? "correct" : "neutral"} size="xs">
                      {summary.placementRecommendation.label}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <TonalCell tone="correct" className="p-3">
                  <Eyebrow>Clean</Eyebrow>
                  <div className="font-display-serif mt-1 text-[1.45rem] font-medium tabular-nums text-[var(--text)]">
                    {summary.cleanCount}
                  </div>
                </TonalCell>
                <TonalCell tone="warn" className="p-3">
                  <Eyebrow>Partial</Eyebrow>
                  <div className="font-display-serif mt-1 text-[1.45rem] font-medium tabular-nums text-[var(--text)]">
                    {summary.partialCount}
                  </div>
                </TonalCell>
                <TonalCell tone="error" className="p-3">
                  <Eyebrow>Missed</Eyebrow>
                  <div className="font-display-serif mt-1 text-[1.45rem] font-medium tabular-nums text-[var(--text)]">
                    {summary.missedCount}
                  </div>
                </TonalCell>
                <TonalCell tone="quiet" className="p-3">
                  <Eyebrow>Skipped</Eyebrow>
                  <div className="font-display-serif mt-1 text-[1.45rem] font-medium tabular-nums text-[var(--text)]">
                    {summary.skippedCount}
                  </div>
                </TonalCell>
              </div>
            </SurfaceCard>

            <p className="m-0 text-[12.5px] leading-relaxed text-[var(--muted)]">
              {aiReviewedCount === 0
                ? "Self-checked locally — your audio never left your browser."
                : `${aiReviewedCount} of ${checkpoint.items.length} items included an optional BYOK Gemini second opinion; the rest were self-checked locally.`}
              {savingSummary && " Saving to Progress…"}
              {savedSummary && " Saved to Progress."}
            </p>
            {saveError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--error-line)] bg-[var(--error-soft)] px-3.5 py-2.5 text-[12.5px] text-[var(--error-strong)]">
                <span>{saveError}</span>
                <Button size="sm" variant="ghost" onClick={() => void persistCompletion(scores)}>
                  Retry save
                </Button>
              </div>
            )}

            <GroupedList>
              {checkpoint.items.map((item) => {
                const st = scores[item.id] ?? "skipped";
                const tone =
                  st === "clean"
                    ? "correct"
                    : st === "partial"
                      ? "warn"
                      : st === "missed"
                        ? "error"
                        : "neutral";
                return (
                  <ListRow
                    key={item.id}
                    title={<BidiText text={item.targetText} dir={dir} />}
                    subtitle={`${item.translit} · ${item.meaningEn}`}
                    trailing={
                      <Badge tone={tone} size="xs">
                        {st === "missed" ? "Missed" : st.charAt(0).toUpperCase() + st.slice(1)}
                      </Badge>
                    }
                  />
                );
              })}
            </GroupedList>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <Button
                variant="ghost"
                onClick={() => {
                  resetItemState();
                  setItemIndex(0);
                  setScores({});
                  setAiReviews({});
                  setFinished(false);
                  setSavedSummary(false);
                  setSaveError(null);
                  savedOnceRef.current = false;
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Retake
              </Button>
              <Button variant="primary" onClick={onClose}>
                Back to Path
              </Button>
            </div>
          </div>
        ) : currentItem ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[12px] text-[var(--muted)] tabular-nums">
                <span>
                  Item {itemIndex + 1} of {checkpoint.items.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentItem.syllables} syllables</span>
              </div>
              <Badge tone="neutral" size="xs">
                {phase === "listen"
                  ? "1. Listen"
                  : phase === "pause"
                    ? "2. Hold"
                    : phase === "respond"
                      ? "3. Repeat"
                      : "4. Self-check"}
              </Badge>
            </div>

            <SurfaceCard className="flex flex-col gap-4 p-5 sm:p-6">
              {phase === "listen" && (
                <div className="flex flex-col items-center gap-4 py-4 text-center">
                  <Eyebrow tone="voice">Listen once</Eyebrow>
                  <p className="m-0 max-w-[26rem] text-[0.92rem] leading-relaxed text-[var(--text-soft)]">
                    Tap play to hear the phrase, pause briefly, then repeat it from memory in your own voice.
                  </p>
                  <Button
                    variant="primary"
                    size="lg"
                    loading={loadingTarget}
                    onClick={() => void handlePlayTarget()}
                  >
                    {playingTarget ? <Pause className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    {playingTarget ? "Playing…" : hasListened ? "Replay phrase" : "Play phrase"}
                  </Button>
                  {audioNotice && (
                    <p className="m-0 max-w-[26rem] text-[12px] text-[var(--muted)]">
                      {audioNotice}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <Button variant="ghost" size="sm" onClick={startPausePhase}>
                      Continue
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => advanceWithScore("skipped")}
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      Skip item
                    </Button>
                  </div>
                </div>
              )}

              {phase === "pause" && (
                <div className="flex flex-col items-center gap-4 py-6 text-center">
                  <Eyebrow tone="note">Hold it in mind</Eyebrow>
                  <p className="font-display-serif m-0 text-[1.45rem] font-medium text-[var(--text)]">
                    Get ready to repeat…
                  </p>
                  <div className="w-full max-w-[16rem]">
                    <ProgressBar
                      value={pauseProgress}
                      size="sm"
                      tone="note"
                      ariaLabel="Brief recall pause"
                    />
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setPhase("respond")}>
                    Speak now
                  </Button>
                </div>
              )}

              {phase === "respond" && (
                <div className="flex flex-col gap-4 py-2">
                  <div className="text-center">
                    <Eyebrow tone="accent">Repeat or type</Eyebrow>
                    <p className="m-0 mt-1 text-[0.88rem] text-[var(--text-soft)]">
                      Audio stays local in your browser unless you opt into AI review.
                    </p>
                  </div>

                  {responseMode === "voice" ? (
                    <div className="flex flex-col items-center gap-3 py-2">
                      <button
                        type="button"
                        onClick={recording ? handleStopRecording : () => void handleStartRecording()}
                        className="inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-full px-6 text-[0.95rem] font-semibold transition-colors"
                        style={
                          recording
                            ? {
                                background: "var(--error-soft)",
                                border: "1px solid var(--error-line)",
                                color: "var(--error-strong)",
                              }
                            : {
                                background: "var(--accent)",
                                color: "var(--ink-on-accent)",
                                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)",
                              }
                        }
                      >
                        {recording ? (
                          <>
                            <span
                              className="h-2.5 w-2.5 rounded-full motion-safe:animate-pulse"
                              style={{ background: "var(--error-strong)" }}
                              aria-hidden="true"
                            />
                            <Square className="h-4 w-4" />
                            Stop recording
                          </>
                        ) : (
                          <>
                            <Mic className="h-4 w-4" />
                            Record aloud
                          </>
                        )}
                      </button>

                      {micError && (
                        <p className="m-0 max-w-[26rem] text-center text-[12px] text-[var(--warn)]">
                          {micError}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          stopMediaTracks();
                          setRecording(false);
                          setResponseMode("type");
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border)] bg-transparent px-4 text-[12.5px] font-medium text-[var(--muted)] transition-colors hover:bg-white/[0.04] hover:text-[var(--text)]"
                      >
                        <Keyboard className="h-3.5 w-3.5" />
                        Can&apos;t speak right now — type or skip
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <label
                        htmlFor="eit-typed-input"
                        className="text-[12.5px] font-medium text-[var(--text-soft)]"
                      >
                        Type what you heard (transliteration or target script)
                      </label>
                      <textarea
                        id="eit-typed-input"
                        rows={2}
                        dir="auto"
                        value={typedText}
                        onChange={(e) => setTypedText(e.target.value)}
                        placeholder="Type what you recall…"
                        className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-3 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)] focus:border-[var(--accent)] focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setResponseMode("voice")}
                        >
                          <Mic className="h-3.5 w-3.5" />
                          Use mic instead
                        </Button>
                        <Button variant="primary" onClick={() => setPhase("self_check")}>
                          Compare answer
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                    <Button variant="ghost" size="sm" onClick={() => void handlePlayTarget()}>
                      <Volume2 className="h-3.5 w-3.5" />
                      Replay
                    </Button>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setPhase("self_check")}>
                        Reveal target
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => advanceWithScore("skipped")}
                      >
                        Skip
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {phase === "self_check" && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Eyebrow tone="correct">Target utterance</Eyebrow>
                      {currentItem.focusNote && (
                        <span className="text-[11.5px] text-[var(--muted)]">
                          {currentItem.focusNote}
                        </span>
                      )}
                    </div>
                    <p
                      className={`m-0 text-[1.45rem] font-semibold leading-snug text-[var(--text)] ${dir === "rtl" ? "arabic-display" : ""}`}
                      lang={htmlLang}
                      dir={dir}
                    >
                      <bdi dir={dir}>{currentItem.targetText}</bdi>
                    </p>
                    <p className="m-0 text-[0.9rem] text-[var(--text-soft)]">
                      {currentItem.translit}
                    </p>
                    <p className="m-0 text-[0.84rem] text-[var(--muted)]">
                      {currentItem.meaningEn}
                    </p>

                    {currentItem.keyWords.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11.5px] text-[var(--faint)]">Key words:</span>
                        {currentItem.keyWords.map((kw) => (
                          <Badge key={kw} tone="note" size="xs">
                            <BidiText text={kw} dir={dir} />
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Replay row */}
                  <div className="flex flex-wrap items-center gap-2 border-y border-[var(--border)] py-3">
                    <Button variant="ghost" size="sm" onClick={() => void handlePlayTarget()}>
                      <Volume2 className="h-3.5 w-3.5" />
                      Replay target
                    </Button>
                    {localAudioUrl && (
                      <Button
                        variant="accent"
                        size="sm"
                        onClick={() => void handleToggleLocalPlayback()}
                      >
                        {playingLocal ? (
                          <Square className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                        {playingLocal ? "Stop my take" : "Play my take"}
                      </Button>
                    )}
                    {!localAudioUrl && typedText.trim().length > 0 && (
                      <div className="min-w-0 flex-1 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-[13px] text-[var(--text-soft)]">
                        <span className="text-[var(--faint)]">You typed: </span>
                        <BidiText text={typedText.trim()} dir={dir} />
                      </div>
                    )}
                  </div>

                  {/* Optional explicit opt-in BYOK Gemini second opinion */}
                  <div className="flex flex-col gap-2">
                    {!currentAiReview ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12px] text-[var(--muted)]">
                          Optional: ask Gemini (uses your BYOK key only if tapped).
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={aiLoading}
                          disabled={!localAudioBlob && typedText.trim().length === 0}
                          onClick={() => void handleAskGemini()}
                        >
                          {!aiLoading && <Sparkles className="h-3.5 w-3.5" />}
                          Get AI second opinion
                        </Button>
                      </div>
                    ) : (
                      <TonalCell
                        tone={
                          currentAiReview.verdict === "clean"
                            ? "correct"
                            : currentAiReview.verdict === "partial"
                              ? "warn"
                              : "error"
                        }
                        className="flex flex-col gap-1.5 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Eyebrow
                            tone={
                              currentAiReview.verdict === "clean"
                                ? "correct"
                                : currentAiReview.verdict === "partial"
                                  ? "warn"
                                  : "error"
                            }
                          >
                            Gemini second opinion (BYOK)
                          </Eyebrow>
                          <span className="text-[12.5px] font-semibold tabular-nums text-[var(--text)]">
                            {currentAiReview.score}%
                          </span>
                        </div>
                        <p className="m-0 text-[0.84rem] leading-relaxed text-[var(--text-soft)]">
                          {currentAiReview.feedback}
                        </p>
                      </TonalCell>
                    )}

                    {aiError && (
                      <p
                        className="m-0 text-[12px] leading-relaxed"
                        style={{ color: aiNeedsByok ? "var(--note)" : "var(--error-strong)" }}
                      >
                        {aiError}
                      </p>
                    )}
                  </div>

                  {/* Self-check scoring buttons */}
                  <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
                    <Button
                      variant="primary"
                      onClick={() => advanceWithScore("clean")}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Clean
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => advanceWithScore("partial")}
                    >
                      Partial
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => advanceWithScore("missed")}
                    >
                      <XCircle className="h-4 w-4" />
                      Missed key word
                    </Button>
                  </div>
                </div>
              )}
            </SurfaceCard>

            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={onClose}>
                Exit checkpoint
              </Button>
              <span className="text-[11.5px] text-[var(--faint)]">
                Non-blocking · never locks your path
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </DialogShell>
  );
}

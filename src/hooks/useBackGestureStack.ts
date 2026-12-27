"use client";

import { useEffect, useRef } from "react";

export interface BackStackLayer {
  id: string;
  active: boolean;
  onClose: () => void;
}

/**
 * Returns the id of the topmost active layer (LIFO: last entry in `layers` wins).
 */
export function resolveTopBackLayer(
  layers: ReadonlyArray<{ id: string; active: boolean }>
): string | null {
  for (let i = layers.length - 1; i >= 0; i -= 1) {
    const layer = layers[i];
    if (layer?.active) return layer.id;
  }
  return null;
}

/**
 * Computes which layers transitioned to active (push) vs inactive (pop) since the previous snapshot.
 */
export function diffActiveLayers(
  prevIds: ReadonlyArray<string>,
  nextIds: ReadonlyArray<string>
): { added: string[]; removed: string[] } {
  const prevSet = new Set(prevIds);
  const nextSet = new Set(nextIds);
  const added = nextIds.filter((id) => !prevSet.has(id));
  const removed = prevIds.filter((id) => !nextSet.has(id));
  return { added, removed };
}

/**
 * Manages lightweight history.pushState entries + popstate listeners so Android/iOS
 * swipe-back closes overlays in exact LIFO order instead of exiting the PWA.
 *
 * Order `layers` from lowest priority (bottom) to highest priority (topmost):
 * e.g. [session, scenario, dialectModal, fontModal, referenceSheet, wordInspector].
 */
export function useBackGestureStack(layers: ReadonlyArray<BackStackLayer>): void {
  const layersRef = useRef(layers);
  layersRef.current = layers;

  // Stack of layer IDs for which we currently hold a pushed history entry
  const pushedStackRef = useRef<string[]>([]);
  // Layers closed by a hardware/swipe back popstate event (skip history.back cleanup)
  const closedByPopRef = useRef<Set<string>>(new Set());
  // Number of programmatic history.back() calls whose popstate events we should ignore
  const pendingBackCountRef = useRef(0);

  const activeKey = layers
    .filter((l) => l.active)
    .map((l) => l.id)
    .join("|");

  // Listen for hardware / swipe back (popstate)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const onPopState = () => {
      if (pendingBackCountRef.current > 0) {
        pendingBackCountRef.current -= 1;
        return;
      }

      if (pushedStackRef.current.length === 0) return;

      const poppedId = pushedStackRef.current.pop();
      if (!poppedId) return;

      const currentLayers = layersRef.current;
      const topId = resolveTopBackLayer(currentLayers);
      const targetId =
        currentLayers.find((l) => l.id === poppedId && l.active)?.id ?? topId;

      if (targetId) {
        closedByPopRef.current.add(targetId);
        const layer = currentLayers.find((l) => l.id === targetId);
        layer?.onClose();
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Reconcile pushed history entries whenever the active overlay set changes
  useEffect(() => {
    if (typeof window === "undefined") return;

    const nextActiveIds = layersRef.current.filter((l) => l.active).map((l) => l.id);
    const { added, removed } = diffActiveLayers(pushedStackRef.current, nextActiveIds);

    // Handle removals (closed via UI button, Escape, or backdrop tap)
    let backsNeeded = 0;
    if (removed.length > 0) {
      const remaining: string[] = [];
      for (const id of pushedStackRef.current) {
        if (removed.includes(id)) {
          if (closedByPopRef.current.has(id)) {
            closedByPopRef.current.delete(id);
          } else {
            backsNeeded += 1;
          }
        } else {
          remaining.push(id);
        }
      }
      pushedStackRef.current = remaining;
    }

    // Also clear any stale closedByPop flags for layers that are no longer active
    for (const id of Array.from(closedByPopRef.current)) {
      if (!nextActiveIds.includes(id)) {
        closedByPopRef.current.delete(id);
      }
    }

    if (backsNeeded > 0) {
      pendingBackCountRef.current += backsNeeded;
      try {
        window.history.go(-backsNeeded);
      } catch {
        pendingBackCountRef.current = Math.max(0, pendingBackCountRef.current - backsNeeded);
      }
    }

    // Push entries for newly opened layers (preserving priority order)
    for (const id of added) {
      pushedStackRef.current.push(id);
      try {
        const nextUrl = window.location.pathname + window.location.search + window.location.hash;
        window.history.pushState(
          { speaqOverlay: id, depth: pushedStackRef.current.length },
          "",
          nextUrl
        );
      } catch {
        pushedStackRef.current.pop();
      }
    }
  }, [activeKey]);
}

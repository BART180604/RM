"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const exitTransitionMs = 180;

/**
 * Petit automate d'ouverture/fermeture animée.
 * La fermeture reste montée `durationMs` ; les changements d'état partent
 * d'actions utilisateur (jamais d'un effet), et le minuteur est nettoyé.
 */
export function useAnimatedDisclosure(initial = false, durationMs: number = exitTransitionMs) {
  const [open, setOpen] = useState(initial);
  const [closing, setClosing] = useState(false);
  const timer = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const openPanel = useCallback(() => {
    clearTimer();
    setClosing(false);
    setOpen(true);
  }, [clearTimer]);

  const closePanel = useCallback(() => {
    clearTimer();
    if (!open) {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      setClosing(false);
      return;
    }
    setClosing(true);
    timer.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      timer.current = null;
    }, durationMs);
  }, [clearTimer, open, durationMs]);

  const togglePanel = useCallback(() => {
    if (open && !closing) {
      closePanel();
    } else {
      openPanel();
    }
  }, [open, closing, closePanel, openPanel]);

  return { open, closing, openPanel, closePanel, togglePanel };
}

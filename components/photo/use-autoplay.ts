"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type Countdown, createCountdown } from "@/lib/countdown";

/** Time each photo stays on screen while the slideshow plays. */
export const AUTOPLAY_MS = 10_000;

export type Autoplay = {
  /** True while the slideshow is switched on (the visitor's ⏵ / ⏸). */
  playing: boolean;
  toggle: () => void;
  /** True while the countdown is held (hover, hidden tab, loading…). */
  paused: boolean;
  /** Changes each time the countdown starts again (progress bar key). */
  cycle: string;
};

/**
 * The slideshow: calls `onTick` after `AUTOPLAY_MS` of running time. The
 * countdown starts again on every new photo and every `restartKey` change,
 * and holds while the photo loads, the pointer is on a photo or the tab is
 * hidden.
 */
export function useAutoplay(options: {
  /** False until the single-photo layout is on. */
  enabled: boolean;
  /** Whether the slideshow plays when the visit starts. */
  startPlaying: boolean;
  loaded: boolean;
  /** The shown photo, the visitor's choices and rail scrolls, and whether
      the full page is open. */
  restartKey: string;
  /** The element whose photos, when hovered, hold the slideshow. */
  hoverRoot: React.RefObject<HTMLElement | null>;
  /** False in full page: the photo fills the screen, hovering it is not
      reading a caption. */
  holdOnHover: boolean;
  onTick: () => void;
}): Autoplay {
  const {
    enabled,
    startPlaying,
    loaded,
    restartKey,
    hoverRoot,
    holdOnHover,
    onTick,
  } = options;
  const [choice, setChoice] = useState<boolean | null>(null);
  // Each ⏵ gives the shown photo its full time again (bar and timer agree).
  const [plays, setPlays] = useState(0);
  const key = `${restartKey}|${plays}`;
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(false);
  const playing = enabled && (choice ?? startPlaying);
  const running = playing && loaded && !(hovered && holdOnHover) && !hidden;

  const tick = useRef(onTick);
  useEffect(() => {
    tick.current = onTick;
  }, [onTick]);

  const countdown = useRef<Countdown | null>(null);
  useEffect(() => {
    const created = createCountdown(AUTOPLAY_MS, () => tick.current());
    created.pause();
    countdown.current = created;
    return () => created.stop();
  }, []);

  // A new photo, a visitor's choice or a rail scroll: the full time again.
  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    if (lastKey.current === key) return;
    lastKey.current = key;
    countdown.current?.restart();
  }, [key]);

  useEffect(() => {
    if (running) countdown.current?.resume();
    else countdown.current?.pause();
  }, [running]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // A mouse on a photo or its caption holds the slideshow (time to read).
  useEffect(() => {
    const root = hoverRoot.current;
    if (!enabled || !root) return undefined;
    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target : null;
      setHovered(target?.closest("figure") != null);
    };
    const onLeave = () => setHovered(false);
    root.addEventListener("pointerover", onOver);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointerover", onOver);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled, hoverRoot]);

  return useMemo(
    () => ({
      playing,
      toggle: () => {
        if (!playing) setPlays((n) => n + 1);
        setChoice(!playing);
      },
      paused: !running,
      cycle: key,
    }),
    [playing, running, key],
  );
}

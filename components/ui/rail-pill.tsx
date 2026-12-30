"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";
import styles from "./rail-pill.module.css";
import { createSlidePill, type SlidePill } from "./slide-pill";

/**
 * The links of a rail, with the header's pill under the current one: it
 * slides to the entry chosen and can be dragged to another; releasing it
 * shows that entry. On the "x" axis (the strip of a phone) it is a ring
 * around the current logo. `current` is null where nothing is selected (no
 * JavaScript, other layout): the rail is then a plain list of anchors.
 */
export function RailPill({
  current,
  axis = "y",
  children,
}: {
  current: number | null;
  axis?: "x" | "y";
  children: ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const controller = useRef<SlidePill>(undefined);
  const enabled = current !== null;

  // Layout effects: the pill is in place before the first paint.
  useLayoutEffect(() => {
    if (!enabled || !track.current || !pill.current) return undefined;
    const created = createSlidePill(track.current, pill.current, {
      axis,
      scroller: track.current.closest("nav"),
    });
    controller.current = created;
    return () => {
      created.destroy();
      controller.current = undefined;
    };
  }, [enabled, axis]);
  useLayoutEffect(() => {
    if (current !== null) controller.current?.sync(current);
  }, [current]);

  return (
    <div ref={track} className={styles[axis]} data-rail-track="">
      <div
        ref={pill}
        className={styles.pill}
        data-rail-pill=""
        aria-hidden="true"
      />
      {children}
    </div>
  );
}

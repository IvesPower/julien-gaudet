"use client";

import { type PointerEvent, type ReactNode, useEffect, useRef } from "react";
import styles from "./ticket-tilt.module.css";

/** Largest tilt, in degrees, when the pointer is at an edge. */
const MAX_TILT = 15;

function clamp(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

/**
 * Tilts the server-rendered ticket towards the mouse, like a ticket held in
 * the hand. Touch pointers and reduced motion leave it flat. Only writes two
 * CSS variables, at most once per frame; the CSS does the transform.
 *
 * The pointer is tracked on a frame that never moves, and only the inner
 * element rotates: a tilted edge recedes, and if it were the tracked element
 * the pointer would leave it, flattening the ticket and making it wobble.
 */
export function TicketTilt({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function setTilt(x: string, y: string) {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      inner.current?.style.setProperty("--tilt-x", x);
      inner.current?.style.setProperty("--tilt-y", y);
    });
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = clamp(((event.clientX - box.left) / box.width) * 2 - 1);
    const y = clamp(((event.clientY - box.top) / box.height) * 2 - 1);
    // Pointer at the top tips the top edge back: rotateX follows -y.
    setTilt(`${-y * MAX_TILT}deg`, `${x * MAX_TILT}deg`);
  }

  function onPointerLeave() {
    setTilt("0deg", "0deg");
  }

  return (
    <div
      className={styles.frame}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div ref={inner} className={styles.tilt}>
        {children}
      </div>
    </div>
  );
}

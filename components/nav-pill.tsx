"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";
import { usePathname } from "@/i18n/navigation";
import {
  SAMPLES_PER_SECOND,
  boundCenter,
  landingPoint,
  releaseVelocity,
  type SpringState,
  springPath,
  widthAt,
} from "@/lib/nav-pill";
import { nearestIndex } from "@/lib/photo-rail";
import styles from "./site-header.module.css";

/** Pixels before a press on the bar becomes a drag. */
const DRAG_THRESHOLD = 5;
/** Moves kept to read the speed of a release. */
const HISTORY = 6;
/** A release faster than this (px/s) is a throw: the pill bounces a little. */
const THROW_SPEED = 150;

type Drag = {
  pointer: number;
  startX: number;
  /** Where the pill was grabbed, from its center. */
  offset: number;
  /** False when the press was outside the pill, which then runs to it. */
  onPill: boolean;
  moved: boolean;
  history: { time: number; x: number }[];
};

// Dragging the link itself would cancel the pointer events.
const onDragStart = (event: DragEvent) => event.preventDefault();

/**
 * Drives the pill of the bar. It works on the DOM directly: React has nothing
 * to render while the pill moves.
 */
function createPill(track: HTMLElement, pill: HTMLElement) {
  const links = [...track.querySelectorAll<HTMLAnchorElement>("a")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let centers: number[] = [];
  let widths: number[] = [];
  let state: SpringState = { x: 0, v: 0 };
  let slide: { animation: Animation; path: SpringState[] } | undefined;
  /** The section asked for last, before its page is there; -1 for none. */
  let selected = -1;
  let drag: Drag | undefined;
  let ignoreClick = false;
  let shownPath: string | undefined;

  /** Text of the section under the pill, or where it is heading, in rust. */
  const markNear = (x: number) => {
    const near = selected < 0 ? -1 : nearestIndex(centers, x);
    links.forEach((link, index) =>
      link.toggleAttribute("data-near", index === near),
    );
  };
  /** Where the pill is on screen, even in the middle of a slide. */
  const reached = (): SpringState => {
    if (!slide) return state;
    const { animation, path } = slide;
    const seconds = Number(animation.currentTime ?? 0) / 1000;
    const step = Math.round(seconds * SAMPLES_PER_SECOND);
    return path[Math.min(step, path.length - 1)] ?? state;
  };
  const stop = () => {
    slide?.animation.cancel();
    slide = undefined;
  };
  const jump = (x: number) => {
    stop();
    state = { x, v: 0 };
    const width = widthAt(x, centers, widths);
    pill.style.width = `${width}px`;
    pill.style.transform = `translateX(${x - width / 2}px)`;
    markNear(x);
  };
  /**
   * Slides to `x`. The whole path is handed to the browser as an animation of
   * `transform` alone, which it runs apart from the page: loading a heavy
   * section does not hold the pill back. The width changes by scaling.
   */
  const glide = (x: number, damping: number) => {
    const path = springPath(reached(), x, damping);
    jump(x);
    const finalWidth = widthAt(x, centers, widths);
    if (reducedMotion.matches || path.length < 2 || finalWidth === 0) return;
    const animation = pill.animate(
      path.map((step) => {
        const width = widthAt(step.x, centers, widths);
        return {
          transform: `translateX(${step.x - width / 2}px) scaleX(${width / finalWidth})`,
        };
      }),
      { duration: ((path.length - 1) / SAMPLES_PER_SECOND) * 1000 },
    );
    slide = { animation, path };
    animation.addEventListener("finish", () => {
      if (slide?.animation === animation) slide = undefined;
    });
  };
  const select = (index: number, newDamping = 1) => {
    const wasHidden = selected < 0;
    selected = index;
    pill.toggleAttribute("data-shown", index >= 0);
    const center = centers[index];
    if (center === undefined) {
      return markNear(state.x);
    }
    // Coming from a page outside the sections, it appears in place.
    if (wasHidden) jump(center);
    else glide(center, newDamping);
  };
  const measure = () => {
    centers = links.map((link) => link.offsetLeft + link.offsetWidth / 2);
    widths = links.map((link) => link.offsetWidth);
    const center = centers[selected];
    if (center !== undefined) jump(center);
  };

  const pointerX = (event: PointerEvent) =>
    event.clientX - track.getBoundingClientRect().left;

  const onPointerDown = (event: PointerEvent) => {
    ignoreClick = false;
    if (drag || event.button !== 0 || selected < 0) return;
    const position = reached().x;
    const x = pointerX(event);
    const onPill =
      Math.abs(x - position) <= widthAt(position, centers, widths) / 2;
    drag = {
      pointer: event.pointerId,
      startX: event.clientX,
      offset: onPill ? x - position : 0,
      onPill,
      moved: false,
      history: [{ time: event.timeStamp, x }],
    };
    if (onPill) {
      // Caught on its way, the pill stops under the pointer.
      jump(position);
      track.toggleAttribute("data-held", true);
    }
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    if (!drag.moved) {
      if (Math.abs(event.clientX - drag.startX) < DRAG_THRESHOLD) return;
      drag.moved = true;
      track.setPointerCapture(event.pointerId);
      track.toggleAttribute("data-held", true);
    }
    const x = pointerX(event);
    drag.history = [
      ...drag.history.slice(1 - HISTORY),
      { time: event.timeStamp, x },
    ];
    const center = boundCenter(
      x - drag.offset,
      centers[0] ?? 0,
      centers.at(-1) ?? 0,
    );
    if (drag.onPill) jump(center);
    else glide(center, 1);
  };
  const onPointerEnd = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { moved, history, onPill } = drag;
    drag = undefined;
    track.toggleAttribute("data-held", false);
    if (!moved || event.type === "pointercancel") return select(selected);
    // The click that follows a drag is not a choice.
    ignoreClick = true;
    const velocity = releaseVelocity(history, event.timeStamp);
    if (onPill) state = { ...state, v: velocity };
    const index = nearestIndex(centers, landingPoint(reached().x, velocity));
    const isNew = index !== selected;
    select(index, Math.abs(velocity) > THROW_SPEED ? 0.8 : 1);
    // The link itself opens the page, as if it had been clicked.
    if (isNew) links[index]?.click();
  };
  const onClick = (event: MouseEvent) => {
    // `detail` is 0 for the keyboard and for the click() above.
    if (ignoreClick && event.detail > 0) {
      ignoreClick = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const index = links.findIndex(
      (link) => event.target instanceof Node && link.contains(event.target),
    );
    // Leaves at once, without waiting for the page.
    if (index >= 0 && index !== selected) select(index);
  };
  const observer = new ResizeObserver(measure);
  observer.observe(track);
  track.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);
  track.addEventListener("click", onClick, true);
  track.addEventListener("dragstart", onDragStart);
  measure();
  track.toggleAttribute("data-pill-ready", true);

  return {
    /** Goes to the section of the page shown, when the page changes. */
    sync(path: string) {
      if (path === shownPath) return;
      shownPath = path;
      const index = links.findIndex(
        (link) => link.getAttribute("aria-current") === "page",
      );
      if (index !== selected) select(index);
    },
    destroy() {
      stop();
      observer.disconnect();
      track.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      track.removeEventListener("click", onClick, true);
      track.removeEventListener("dragstart", onDragStart);
      track.toggleAttribute("data-pill-ready", false);
    },
  };
}

/**
 * The sections of the bar, with a pill under the current one. The pill slides
 * to the section chosen and can be dragged to another; releasing it opens the
 * page. Without JavaScript the current link has the pill's tint itself.
 */
export function NavPill({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const track = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const controller = useRef<ReturnType<typeof createPill>>(undefined);

  // Layout effects: the pill replaces the link's tint before the first paint.
  useLayoutEffect(() => {
    if (!track.current || !pill.current) return undefined;
    const created = createPill(track.current, pill.current);
    controller.current = created;
    return () => created.destroy();
  }, []);
  useLayoutEffect(() => {
    controller.current?.sync(pathname);
  }, [pathname]);

  return (
    <div ref={track} className={styles.track} data-nav-track="">
      <div
        ref={pill}
        className={styles.pill}
        data-nav-pill=""
        aria-hidden="true"
      />
      {children}
    </div>
  );
}

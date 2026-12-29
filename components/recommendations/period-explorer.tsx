"use client";

import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import { replaceAnchor, usePanelHash } from "@/components/ui/use-anchor-panel";
import { clampIndex, indexFromHash } from "@/lib/panel-nav";
import { notchReader, wheelIndex, wheelKeyTarget } from "@/lib/wheel";
import styles from "./period-explorer.module.css";

/** A month, a year or a season: its anchor and its name on the wheel. */
export type Period = { id: string; label: string };

type Labels = { label: string; newer: string; older: string };

/** The id of the only period to show; undefined when all of them are. */
const ShownPeriod = createContext<string | undefined>(undefined);

const never = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Strong ease-out: everything here enters or leaves. */
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

/** The old list fades away in the direction of the turn. */
function fadeOut(panel: Element, direction: number): Animation {
  return panel.animate(
    {
      opacity: [1, 0],
      ...(!reducedMotion() && {
        transform: ["none", `translateY(${-14 * direction}px)`],
      }),
    },
    { duration: 170, easing: EASE, fill: "forwards" },
  );
}

/** The new list comes in, one [data-enter] element after another. */
function comeIn(panel: Element, direction: number): void {
  const moves = !reducedMotion() && {
    transform: [`translateY(${22 * direction}px) scale(0.97)`, "none"],
  };
  panel.querySelectorAll("[data-enter]").forEach((element, index) => {
    element.animate(
      { opacity: [0, 1], ...moves },
      {
        duration: 380,
        delay: Math.min(index, 10) * 35,
        easing: EASE,
        fill: "backwards",
      },
    );
  });
}

/**
 * Shows one month, year or season at a time, picked by turning the end of its
 * heading like a wheel. Before hydration, without JavaScript or with a
 * single period, every period stays on the page under its own heading.
 */
export function PeriodExplorer({
  title,
  periods,
  labels,
  className,
  main = false,
  children,
}: {
  title: string;
  /** Newest first. */
  periods: Period[];
  labels: Labels;
  className?: string;
  /** True when the heading is the main one of the page. */
  main?: boolean;
  children: ReactNode;
}) {
  const enhanced = useHydrated() && periods.length > 1;
  const ids = useMemo(() => periods.map(({ id }) => id), [periods]);
  const current = indexFromHash(usePanelHash(ids), ids);
  /** The period still on screen while it fades out. */
  const [leaving, setLeaving] = useState<number>();
  const shown = ids[leaving ?? current];
  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const exit = useRef<{ animation: Animation; direction: number }>(undefined);

  // The anchored panel sits below the shared heading, or was hidden when the
  // link was followed: bring the heading into view instead.
  useEffect(() => {
    const reveal = () => {
      if (enhanced && ids.includes(window.location.hash.slice(1))) {
        bar.current?.scrollIntoView({ block: "start" });
      }
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [enhanced, ids]);

  const shownPanel = () =>
    root.current?.querySelector("[data-period]:not([hidden])");

  // Once the old list has faded out, the new one takes its place.
  useLayoutEffect(() => {
    if (leaving !== undefined || !exit.current) return;
    const { animation, direction } = exit.current;
    exit.current = undefined;
    animation.cancel();
    const panel = root.current?.querySelector("[data-period]:not([hidden])");
    if (panel) comeIn(panel, direction);
  }, [leaving, root, exit]);

  const select = (index: number, animated: boolean) => {
    const id = ids[index];
    if (id === undefined || index === current) return;
    const panel = shownPanel();
    if (animated && panel && !exit.current) {
      const direction = index > current ? 1 : -1;
      const animation = fadeOut(panel, direction);
      exit.current = { animation, direction };
      animation.addEventListener("finish", () => setLeaving(undefined));
      // Before the anchor changes, or the new list would flash.
      flushSync(() => setLeaving(current));
    }
    replaceAnchor(id);
  };

  const Heading = main ? "h1" : "h2";
  return (
    <section ref={root} className={className} aria-label={title}>
      {enhanced && (
        <div ref={bar} className={styles.bar}>
          <Heading className={styles.heading}>
            {title}{" "}
            <span className={styles.visuallyHidden}>
              {periods[current]?.label}
            </span>
          </Heading>
          <Wheel
            periods={periods}
            current={current}
            labels={labels}
            onSelect={select}
          />
        </div>
      )}
      <ShownPeriod value={enhanced ? shown : undefined}>{children}</ShownPeriod>
    </section>
  );
}

/** A month, a year or a season, hidden while the wheel shows another one. */
export function PeriodPanel({
  id,
  name,
  title,
  label,
  main = false,
  children,
}: {
  id: string;
  /** Accessible name of the region. */
  name: string;
  title: string;
  label: string;
  /** True when its own heading is the main one of the page. */
  main?: boolean;
  children: ReactNode;
}) {
  const shown = useContext(ShownPeriod);
  const Heading = main ? "h1" : "h2";
  return (
    <section
      id={id}
      aria-label={name}
      data-period=""
      hidden={shown !== undefined && shown !== id}
    >
      {shown === undefined && (
        <Heading className={styles.panelHeading}>
          {title} <span className={styles.period}>{label}</span>
        </Heading>
      )}
      {children}
    </section>
  );
}

/** Milliseconds of a smooth turn. */
const TURN = 480;

const rowHeight = (wheel: HTMLElement) =>
  wheel.firstElementChild instanceof HTMLElement
    ? wheel.firstElementChild.offsetHeight
    : 0;

/** Lays the rows on a cylinder, from where the wheel is scrolled. */
function paint(wheel: HTMLElement): void {
  const row = rowHeight(wheel);
  if (row === 0) return;
  const flat = reducedMotion();
  [...wheel.children].forEach((element, index) => {
    if (!(element instanceof HTMLElement)) return;
    const offset = index - wheel.scrollTop / row;
    const distance = Math.min(Math.abs(offset), 1.5);
    element.style.opacity = String(1 - 0.3 * Math.min(distance, 1));
    element.style.transform = flat
      ? ""
      : `perspective(420px) rotateX(${-42 * offset}deg) scale(${1 - 0.1 * distance})`;
  });
}

function Wheel({
  periods,
  current,
  labels,
  onSelect,
}: {
  periods: Period[];
  current: number;
  labels: Labels;
  onSelect: (index: number, animated: boolean) => void;
}) {
  const wheel = useRef<HTMLDivElement>(null);
  /** The frame of the running turn; 0 when the wheel is still. */
  const frame = useRef(0);
  const count = periods.length;
  const last = count - 1;

  const turnTo = (to: number, animated: boolean) => {
    const element = wheel.current;
    const index = clampIndex(to, count);
    if (!element || index === current) return;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    const from = element.scrollTop;
    const top = index * rowHeight(element);
    if (animated && !reducedMotion()) {
      // Snapping would fight the turn.
      element.style.scrollSnapType = "none";
      let start: number | undefined;
      const turn = (now: number) => {
        start ??= now;
        const progress = Math.min(1, (now - start) / TURN);
        element.scrollTop = from + (top - from) * (1 - (1 - progress) ** 4);
        paint(element);
        if (progress < 1) {
          frame.current = requestAnimationFrame(turn);
        } else {
          frame.current = 0;
          element.style.scrollSnapType = "";
        }
      };
      frame.current = requestAnimationFrame(turn);
    } else {
      element.style.scrollSnapType = "";
      element.scrollTop = top;
    }
    onSelect(index, animated);
  };

  // The anchor can name another period (arrival, link): follow it at once.
  // During a turn, or under a finger, the wheel is already on its way.
  useLayoutEffect(() => {
    const element = wheel.current;
    if (!element || frame.current !== 0) return;
    const row = rowHeight(element);
    if (wheelIndex(element.scrollTop, row, count) !== current) {
      element.scrollTop = current * row;
    }
    paint(element);
  }, [wheel, frame, current, count]);

  useEffect(() => () => cancelAnimationFrame(frame.current), [frame]);

  // React listens to the mouse wheel passively, which cannot hold the page.
  const turnBy = useRef<(step: number) => void>(undefined);
  const ends = useRef({ first: true, last: false });
  useLayoutEffect(() => {
    turnBy.current = (step) => turnTo(current + step, true);
    ends.current = { first: current === 0, last: current === last };
  });
  useEffect(() => {
    const element = wheel.current;
    if (!element) return undefined;
    const read = notchReader();
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.deltaY === 0) return;
      const lines = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : 24;
      const { step, handled } = read(
        event.deltaY * lines,
        event.timeStamp,
        ends.current,
      );
      if (handled) event.preventDefault();
      if (step !== 0) turnBy.current?.(step);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [wheel, ends, turnBy]);

  /** A finger scrolls the wheel itself. */
  const onScroll = () => {
    const element = wheel.current;
    if (!element || frame.current !== 0) return;
    paint(element);
    const index = wheelIndex(element.scrollTop, rowHeight(element), count);
    if (index !== current) onSelect(index, true);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const next = wheelKeyTarget(event.key, current, count);
    if (next === undefined) return;
    event.preventDefault();
    // Keys can repeat fast: no motion to wait for.
    turnTo(next, false);
  };

  const arrow = (step: 1 | -1, name: string, path: string) => {
    const end = current === (step === 1 ? last : 0);
    // aria-disabled rather than disabled: the arrow keeps the focus.
    return (
      <button
        type="button"
        className={styles.arrow}
        aria-label={name}
        aria-disabled={end}
        onClick={() => turnTo(current + step, true)}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={path} />
        </svg>
      </button>
    );
  };

  return (
    <div className={styles.picker}>
      <div
        ref={wheel}
        className={styles.wheel}
        // A number input cannot scroll its values under the pointer or finger.
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
        role="spinbutton"
        tabIndex={0}
        aria-label={labels.label}
        // Up is newer, so the value grows with time.
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={last - current}
        aria-valuetext={periods[current]?.label}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
      >
        {periods.map(({ id, label }, index) => (
          <div
            key={id}
            className={styles.row}
            data-current={index === current ? "" : undefined}
            aria-hidden="true"
            onClick={() => turnTo(index, true)}
          >
            {label}
          </div>
        ))}
      </div>
      <div className={styles.arrows}>
        {arrow(-1, labels.newer, "M6 15l6-6 6 6")}
        {arrow(1, labels.older, "M6 9l6 6 6-6")}
      </div>
    </div>
  );
}

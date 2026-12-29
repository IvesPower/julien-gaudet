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
  useSyncExternalStore,
} from "react";
import { replaceAnchor, usePanelHash } from "@/components/ui/use-anchor-panel";
import { clampIndex, indexFromHash } from "@/lib/panel-nav";
import { wheelIndex, wheelKeyTarget } from "@/lib/wheel";
import styles from "./period-explorer.module.css";

/** A month or a year: its anchor and its name on the wheel. */
export type Period = { id: string; label: string };

/** The id of the only period to show; undefined when all of them are. */
const ShownPeriod = createContext<string | undefined>(undefined);

const never = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/**
 * Shows one month or one year at a time, picked by turning the end of its
 * heading like a wheel. Before hydration, without JavaScript or with a
 * single period, every period stays on the page under its own heading.
 */
export function PeriodExplorer({
  title,
  periods,
  labels,
  className,
  children,
}: {
  title: string;
  /** Newest first. */
  periods: Period[];
  labels: { label: string; newer: string; older: string };
  className?: string;
  children: ReactNode;
}) {
  const enhanced = useHydrated() && periods.length > 1;
  const ids = useMemo(() => periods.map(({ id }) => id), [periods]);
  const current = indexFromHash(usePanelHash(ids), ids);
  const bar = useRef<HTMLDivElement>(null);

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

  return (
    <section className={className} aria-label={title}>
      {enhanced && (
        <div ref={bar} className={styles.bar}>
          <h2 className={styles.heading}>
            {title}{" "}
            <span className={styles.visuallyHidden}>
              {periods[current]?.label}
            </span>
          </h2>
          <Wheel periods={periods} current={current} labels={labels} />
        </div>
      )}
      <ShownPeriod value={enhanced ? ids[current] : undefined}>
        {children}
      </ShownPeriod>
    </section>
  );
}

const rowHeight = (wheel: HTMLElement) =>
  wheel.firstElementChild?.getBoundingClientRect().height ?? 0;

/** A month or a year, hidden while the wheel shows another one. */
export function PeriodPanel({
  id,
  name,
  title,
  label,
  children,
}: {
  id: string;
  /** Accessible name of the region. */
  name: string;
  title: string;
  label: string;
  children: ReactNode;
}) {
  const shown = useContext(ShownPeriod);
  return (
    <section
      id={id}
      aria-label={name}
      hidden={shown !== undefined && shown !== id}
    >
      {shown === undefined && (
        <h2 className={styles.panelHeading}>
          {title} <span className={styles.period}>{label}</span>
        </h2>
      )}
      {children}
    </section>
  );
}

function Wheel({
  periods,
  current,
  labels,
}: {
  periods: Period[];
  current: number;
  labels: { label: string; newer: string; older: string };
}) {
  const wheel = useRef<HTMLDivElement>(null);
  /** Where a smooth turn is heading, so that quick presses add up. */
  const target = useRef(current);
  const count = periods.length;
  const last = count - 1;

  const turnTo = (index: number) => {
    target.current = clampIndex(index, count);
    // Smooth through the style sheet, which reduced motion turns off.
    const element = wheel.current;
    element?.scrollTo({ top: target.current * rowHeight(element) });
  };

  // The anchor can name another period (arrival, link): follow it at once.
  // After a turn, the wheel already sits on the current row.
  useLayoutEffect(() => {
    const element = wheel.current;
    if (!element) return;
    const row = rowHeight(element);
    if (wheelIndex(element.scrollTop, row, count) === current) return;
    target.current = current;
    element.scrollTo({ top: current * row, behavior: "instant" });
  }, [wheel, target, current, count]);

  const onScroll = () => {
    const element = wheel.current;
    if (!element) return;
    const index = wheelIndex(element.scrollTop, rowHeight(element), count);
    const period = periods[index];
    if (period && index !== current) replaceAnchor(period.id);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const next = wheelKeyTarget(event.key, target.current, count);
    if (next === undefined) return;
    event.preventDefault();
    turnTo(next);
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
        onClick={() => turnTo(target.current + step)}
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
        onScrollEnd={() => {
          target.current = current;
        }}
        onKeyDown={onKeyDown}
      >
        {periods.map(({ id, label }, index) => (
          <div
            key={id}
            className={styles.row}
            data-current={index === current ? "" : undefined}
            aria-hidden="true"
            onClick={() => turnTo(index)}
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

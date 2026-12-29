import { clampIndex } from "./panel-nav";

/** The row in the middle of a wheel scrolled by `scrollTop` pixels. */
export function wheelIndex(
  scrollTop: number,
  rowHeight: number,
  length: number,
): number {
  if (rowHeight <= 0) return 0;
  return clampIndex(Math.round(scrollTop / rowHeight), length);
}

/** The row a key leads to; undefined when the wheel ignores the key. */
export function wheelKeyTarget(
  key: string,
  index: number,
  length: number,
): number | undefined {
  switch (key) {
    case "ArrowDown":
      return clampIndex(index + 1, length);
    case "ArrowUp":
      return clampIndex(index - 1, length);
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return undefined;
  }
}

/** Pixels of scroll that make one notch. */
const NOTCH = 24;
/** A pause that long starts a new move. */
const PAUSE_MS = 200;
/** One turn, during which the momentum of a swipe is held. */
const TURN_MS = 420;

/**
 * Reads the mouse wheel notch by notch: one notch turns one row, whatever its
 * strength. `handled` is false when the page should scroll instead, which
 * happens at the ends.
 */
export function notchReader(): (
  delta: number,
  now: number,
  at: { first: boolean; last: boolean },
) => { step: -1 | 0 | 1; handled: boolean } {
  let sum = 0;
  let lastMove = Number.NEGATIVE_INFINITY;
  let turnEnd = Number.NEGATIVE_INFINITY;
  return (delta, now, at) => {
    if (now < turnEnd) return { step: 0, handled: true };
    if (delta > 0 ? at.last : at.first) return { step: 0, handled: false };
    if (now - lastMove > PAUSE_MS) sum = 0;
    lastMove = now;
    sum += delta;
    if (Math.abs(sum) < NOTCH) return { step: 0, handled: true };
    const step = sum > 0 ? 1 : -1;
    sum = 0;
    turnEnd = now + TURN_MS;
    return { step, handled: true };
  };
}

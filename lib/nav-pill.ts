/** The motion of the header's pill: positions in pixels, speeds in px/s. */

export type SpringState = { x: number; v: number };

/** How fast the spring reaches its target, in seconds. */
const RESPONSE = 0.35;
/** A longer frame (tab in the background) counts as this one, in seconds. */
const MAX_FRAME = 0.032;
const SUBSTEPS = 4;

/**
 * Moves a spring by one frame. `damping` 1 settles without passing the
 * target, less goes a little past it. At rest the state is exactly the target.
 */
export function stepSpring(
  { x, v }: SpringState,
  target: number,
  frame: number,
  damping: number,
): SpringState {
  const frequency = (2 * Math.PI) / RESPONSE;
  const dt = Math.min(frame, MAX_FRAME) / SUBSTEPS;
  for (let i = 0; i < SUBSTEPS; i += 1) {
    v += (-(frequency ** 2) * (x - target) - 2 * damping * frequency * v) * dt;
    x += v * dt;
  }
  const settled = Math.abs(x - target) < 0.1 && Math.abs(v) < 4;
  return settled ? { x: target, v: 0 } : { x, v };
}

export const SAMPLES_PER_SECOND = 120;

/** Every state of a spring until it rests, `SAMPLES_PER_SECOND` apart. */
export function springPath(
  from: SpringState,
  target: number,
  damping: number,
): SpringState[] {
  const path = [from];
  let state = from;
  // At rest within a second; the limit only guards the loop.
  while (
    (state.x !== target || state.v !== 0) &&
    path.length < 3 * SAMPLES_PER_SECOND
  ) {
    state = stepSpring(state, target, 1 / SAMPLES_PER_SECOND, damping);
    path.push(state);
  }
  return path;
}

/** Width of the pill centered on `x`: blended between the nearest sections. */
export function widthAt(
  x: number,
  centers: readonly number[],
  widths: readonly number[],
): number {
  const next = centers.findIndex((center) => x <= center);
  if (next === 0) return widths[0] ?? 0;
  const [c1, c2] = [centers[next - 1], centers[next]];
  const [w1, w2] = [widths[next - 1], widths[next]];
  if (
    c1 === undefined ||
    c2 === undefined ||
    w1 === undefined ||
    w2 === undefined
  ) {
    return widths.at(-1) ?? 0;
  }
  return w1 + ((w2 - w1) * (x - c1)) / (c2 - c1);
}

/** The most the pill can go past an end. */
const STRETCH = 60;

/** Follows the pointer, with more and more resistance past the ends. */
export function boundCenter(x: number, first: number, last: number): number {
  const over = x - Math.min(Math.max(x, first), last);
  const resisted = (over * STRETCH * 0.55) / (STRETCH + 0.55 * Math.abs(over));
  return x - over + resisted;
}

const MAX_SPEED = 2500;
/** A pointer still for that long is put down, not thrown. */
const PAUSE_MS = 80;

/** Speed of the pointer when released, from its last moves. */
export function releaseVelocity(
  history: ReadonlyArray<{ time: number; x: number }>,
  now: number,
): number {
  const first = history[0];
  const last = history.at(-1);
  if (!first || !last || last.time <= first.time) return 0;
  if (now - last.time > PAUSE_MS) return 0;
  const speed = ((last.x - first.x) / (last.time - first.time)) * 1000;
  return Math.min(Math.max(speed, -MAX_SPEED), MAX_SPEED);
}

/** Where a pill released at `x` would stop by itself. */
export function landingPoint(x: number, velocity: number): number {
  return x + velocity * 0.06;
}

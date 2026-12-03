/** A wheel movement smaller than this (in pixels) is ignored. */
export const WHEEL_MIN_DELTA = 8;
/**
 * One photo per wheel gesture: a wheel event starts a new gesture when the
 * previous one is at least this many ms old (a trackpad flick sends
 * momentum events every few ms for a second or more).
 */
export const WHEEL_GESTURE_GAP_MS = 200;

type Step = -1 | 0 | 1;

/** Index of the value closest to `target`; the lower index on a tie. */
export function nearestIndex(
  centers: readonly number[],
  target: number,
): number {
  let best = 0;
  let bestDistance = Infinity;
  centers.forEach((center, index) => {
    const distance = Math.abs(center - target);
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}

/**
 * The step a wheel event asks for, given the time of the previous wheel
 * event (any event, stepping or not): only the first event of a gesture.
 */
export function wheelStep(deltaY: number, now: number, last: number): Step {
  if (Math.abs(deltaY) < WHEEL_MIN_DELTA || now - last < WHEEL_GESTURE_GAP_MS) {
    return 0;
  }
  return deltaY > 0 ? 1 : -1;
}

/**
 * True for a wheel the rail handles: mostly vertical and not a zoom
 * (ctrl + wheel, trackpad pinch), which stays the browser's.
 */
export function isRailWheel(event: {
  deltaX: number;
  deltaY: number;
  ctrlKey: boolean;
}): boolean {
  return !event.ctrlKey && Math.abs(event.deltaY) >= Math.abs(event.deltaX);
}

/** ↑ and ← go to the previous photo, ↓ and → to the next one. */
export function arrowStep(key: string): Step {
  if (key === "ArrowUp" || key === "ArrowLeft") return -1;
  if (key === "ArrowDown" || key === "ArrowRight") return 1;
  return 0;
}

const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/** True for a plain key pressed outside form fields and editable content. */
export function isPhotoKeyTarget(event: {
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  target: { tagName?: string; isContentEditable?: boolean } | null;
}): boolean {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return false;
  }
  const target = event.target;
  if (!target) return true;
  return !target.isContentEditable && !EDITABLE_TAGS.has(target.tagName ?? "");
}

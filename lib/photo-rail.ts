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
 * The step a finger swipe on the photo asks for: to the left (next) or to
 * the right (previous), only when mostly horizontal and long enough.
 */
export function swipeStep(dx: number, dy: number, threshold = 50): Step {
  if (Math.abs(dx) <= Math.abs(dy)) return 0;
  if (dx <= -threshold) return 1;
  if (dx >= threshold) return -1;
  return 0;
}

/** True for a mostly downward swipe, long enough to close the full page. */
export function dismissSwipe(dx: number, dy: number, threshold = 80): boolean {
  return dy >= threshold && dy > Math.abs(dx);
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

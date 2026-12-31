import { readingIndex } from "@/lib/panel-nav";

/** A scroll still for that long is over. */
const STILL_MS = 100;
/** What a person does to take over a glide. */
const TAKEOVER = ["pointerdown", "touchstart", "wheel", "keydown"] as const;

export type EntryScroller = ReturnType<typeof createEntryScroller>;

/**
 * The entries of a desktop, stacked in a scroll area: `show` and `bring` go
 * to an entry, and `onPick` tells which one a scroll reached. An entry gone
 * to stays selected until the next real scroll, even when it cannot reach
 * the top of the area.
 */
export function createEntryScroller(
  area: HTMLElement,
  onPick: (index: number) => void,
) {
  const entries = [...area.querySelectorAll<HTMLElement>("article")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let shown = -1;
  /** Where the area stopped on the entry it was sent to. */
  let held: number | undefined;
  /**
   * How far the visitor scrolled past the top of `shown`, from under the
   * header: a share of its height, or pixels when it starts lower.
   */
  let past = 0;
  let width = area.clientWidth;
  /** Going to `shown` by itself: the entries on the way are not picked. */
  let gliding = false;
  let still: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;

  /** Space kept at the top of the area, where the header covers it. */
  const clear = () => parseFloat(getComputedStyle(area).scrollPaddingTop) || 0;
  /** Top of an entry in the scrolled content. */
  const topOf = (entry: HTMLElement) =>
    entry.getBoundingClientRect().top -
    area.getBoundingClientRect().top +
    area.scrollTop;
  const target = () => {
    const entry = entries[shown];
    if (!entry) return 0;
    const margin = parseFloat(getComputedStyle(entry).scrollMarginTop) || 0;
    const end = area.scrollHeight - area.clientHeight;
    return Math.min(Math.max(topOf(entry) - margin - clear(), 0), end);
  };
  const jump = () => {
    clearTimeout(still);
    gliding = false;
    area.scrollTo({ top: target(), behavior: "instant" });
    held = area.scrollTop;
  };
  const remember = () => {
    const entry = entries[shown];
    if (!entry) return;
    const offset = area.scrollTop + clear() - topOf(entry);
    past = offset > 0 ? offset / entry.offsetHeight : offset;
  };
  /** Back to the same place of `shown`, whatever its new height. */
  const restore = () => {
    const entry = entries[shown];
    if (!entry) return;
    const offset = past > 0 ? past * entry.offsetHeight : past;
    area.scrollTo({
      top: topOf(entry) + offset - clear(),
      behavior: "instant",
    });
  };
  const pick = () => {
    // What the header covers is not read.
    const covered = clear();
    const index = readingIndex(
      entries.map((entry) => topOf(entry) - covered),
      {
        top: area.scrollTop,
        view: area.clientHeight - covered,
        height: area.scrollHeight - covered,
      },
    );
    const isNew = index !== shown;
    shown = index;
    remember();
    if (isNew) onPick(index);
  };
  const pickSoon = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(pick);
  };
  const onScroll = () => {
    if (gliding) {
      clearTimeout(still);
      still = setTimeout(jump, STILL_MS);
      return;
    }
    // The end of a jump, not a move of the visitor.
    if (held !== undefined && Math.abs(area.scrollTop - held) <= 1) return;
    held = undefined;
    pickSoon();
  };
  const onTakeover = () => {
    if (!gliding) return;
    clearTimeout(still);
    gliding = false;
    held = undefined;
    // Stops the browser's own animation where it is.
    area.scrollTo({ top: area.scrollTop, behavior: "instant" });
    pickSoon();
  };
  const bring = (index: number) => {
    const isFirst = shown < 0;
    shown = index;
    cancelAnimationFrame(frame);
    const top = target();
    const isThere = Math.abs(area.scrollTop - top) < 1;
    if (isFirst || reducedMotion.matches) return jump();
    if (isThere) {
      // The end of a former glide may still move the area: wait for it.
      const wasGliding = gliding;
      jump();
      gliding = wasGliding;
      if (wasGliding) still = setTimeout(jump, STILL_MS);
      return;
    }
    gliding = true;
    area.scrollTo({ top, behavior: "smooth" });
  };
  // Piles of photos fold once hydrated, text wraps again: the entry the
  // visitor was sent to stays in place. In one they scrolled to, a new width
  // (a tablet turned) keeps their place; the browser sees to the rest.
  const observer = new ResizeObserver(() => {
    const isNewWidth = area.clientWidth !== width;
    width = area.clientWidth;
    if (gliding) return;
    if (held !== undefined) jump();
    else if (isNewWidth) restore();
  });
  for (const element of [area, ...entries]) observer.observe(element);
  area.addEventListener("scroll", onScroll, { passive: true });
  for (const type of TAKEOVER) {
    area.addEventListener(type, onTakeover, { passive: true });
  }

  return {
    /** The selection changed: goes there, unless the scroll chose it. */
    show(index: number) {
      if (index === shown) return;
      if (shown < 0 && index === 0 && area.scrollTop > 0) {
        // Scrolled before the JavaScript: the visitor keeps their place.
        shown = index;
        pickSoon();
        return;
      }
      bring(index);
    },
    /** Goes to the top of an entry, even the selected one. */
    bring,
    /** Moves the keyboard to an entry: Tab goes on inside it. */
    focus(index: number) {
      const entry = entries[index];
      if (!entry) return;
      entry.tabIndex = -1;
      entry.focus({ preventScroll: true });
    },
    destroy() {
      clearTimeout(still);
      cancelAnimationFrame(frame);
      observer.disconnect();
      area.removeEventListener("scroll", onScroll);
      for (const type of TAKEOVER) area.removeEventListener(type, onTakeover);
      // The cards of a phone do not scroll down.
      area.scrollTop = 0;
    },
  };
}

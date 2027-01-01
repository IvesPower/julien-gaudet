import { nearestIndex } from "@/lib/photo-rail";

/** A scroll still for that long is over. */
const STILL_MS = 100;
/** A glide to a card, however far: the browser's own gets long with distance. */
const GLIDE_MS = 320;
/** What a person does to take over a glide. */
const TAKEOVER = ["pointerdown", "touchstart", "wheel", "keydown"] as const;

const heightOf = (card: HTMLElement | undefined) =>
  card ? Math.ceil(card.getBoundingClientRect().height) : 0;

export type CardScroller = ReturnType<typeof createCardScroller>;

/**
 * The cards of a phone, one at a time in a native horizontal scroll area:
 * `show` brings a card to the center, and `onPick` tells which card a swipe
 * stopped on. The area is as tall as the card shown. During a scroll it grows
 * at once to the tallest card in sight, so that none is cut, and it comes down
 * smoothly once the scroll is over.
 */
export function createCardScroller(
  area: HTMLElement,
  onPick: (index: number) => void,
) {
  const cards = [...area.querySelectorAll<HTMLElement>("article")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let shown = -1;
  /** The card the height follows: the last one the scroll stopped on. */
  let fitted: HTMLElement | undefined;
  /** Going to `shown` by itself: the cards on the way are not picked. */
  let gliding = false;
  /** The next frame of the glide. */
  let frame = 0;
  let width = area.clientWidth;
  let still: ReturnType<typeof setTimeout> | undefined;

  const target = () => {
    const card = cards[shown];
    if (!card) return 0;
    const centered =
      card.offsetLeft - (area.clientWidth - card.offsetWidth) / 2;
    const end = area.scrollWidth - area.clientWidth;
    return Math.min(Math.max(centered, 0), end);
  };
  const setHeight = (height: number) => {
    area.style.setProperty("--card-height", `${height}px`);
  };
  const fit = () => {
    if (fitted) setHeight(heightOf(fitted));
  };
  /** Makes room for the card on its way, or those a swipe shows. */
  const grow = () => {
    const left = area.scrollLeft;
    const coming = gliding
      ? [cards[shown]]
      : cards.filter(
          (card) =>
            card.offsetLeft < left + area.clientWidth &&
            card.offsetLeft + card.offsetWidth > left,
        );
    area.toggleAttribute("data-settling", false);
    setHeight(Math.max(...[fitted, ...coming].map(heightOf)));
  };
  const stopGlide = () => {
    cancelAnimationFrame(frame);
    gliding = false;
    area.style.removeProperty("scroll-snap-type");
  };
  const settle = () => {
    clearTimeout(still);
    stopGlide();
    fitted = cards[shown];
    area.toggleAttribute("data-settling", true);
    fit();
  };
  const glide = () => {
    cancelAnimationFrame(frame);
    gliding = true;
    grow();
    // Snapping would fight the glide.
    area.style.scrollSnapType = "none";
    const from = area.scrollLeft;
    const to = target();
    let start: number | undefined;
    const step = (now: number) => {
      start ??= now;
      const progress = Math.min(1, (now - start) / GLIDE_MS);
      if (progress === 1) return jump();
      area.scrollLeft = from + (to - from) * (1 - (1 - progress) ** 3);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  const jump = () => {
    area.scrollTo({ left: target(), behavior: "instant" });
    settle();
  };
  const onStill = () => {
    const centers = cards.map((card) => card.offsetLeft + card.offsetWidth / 2);
    const index = nearestIndex(centers, area.scrollLeft + area.clientWidth / 2);
    const picked = index !== shown;
    shown = index;
    settle();
    if (picked) onPick(index);
  };
  const onScroll = () => {
    if (gliding) return;
    // The end of a jump, not a swipe.
    if (shown >= 0 && Math.abs(area.scrollLeft - target()) < 1) return settle();
    grow();
    clearTimeout(still);
    still = setTimeout(onStill, STILL_MS);
  };
  const onTakeover = () => {
    if (!gliding) return;
    stopGlide();
    still = setTimeout(onStill, STILL_MS);
  };
  // Larger text or a rotation: the card stays whole and in the center.
  const observer = new ResizeObserver(() => {
    if (area.clientWidth !== width) {
      width = area.clientWidth;
      jump();
    } else if (!gliding && still === undefined) fit();
  });
  for (const element of [area, ...cards]) observer.observe(element);
  area.addEventListener("scroll", onScroll, { passive: true });
  for (const type of TAKEOVER) {
    area.addEventListener(type, onTakeover, { passive: true });
  }

  return {
    /** Glides to a card; the first one is there at once. */
    show(index: number) {
      if (index === shown) return;
      const isFirst = shown < 0;
      shown = index;
      const left = target();
      const isThere = Math.abs(area.scrollLeft - left) < 1;
      if (isFirst || isThere || reducedMotion.matches) return jump();
      clearTimeout(still);
      glide();
    },
    destroy() {
      clearTimeout(still);
      stopGlide();
      observer.disconnect();
      area.removeEventListener("scroll", onScroll);
      for (const type of TAKEOVER) area.removeEventListener(type, onTakeover);
      area.toggleAttribute("data-settling", false);
      area.style.removeProperty("--card-height");
    },
  };
}

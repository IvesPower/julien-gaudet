import { nearestIndex } from "@/lib/photo-rail";

/** A scroll still for that long is over. */
const STILL_MS = 100;
/** What a person does to take over a glide. */
const TAKEOVER = ["pointerdown", "touchstart", "wheel", "keydown"] as const;

export type CardScroller = ReturnType<typeof createCardScroller>;

/**
 * The cards of a phone, one at a time in a native horizontal scroll area:
 * `show` brings a card to the center, and `onPick` tells which card a swipe
 * stopped on. The area is as tall as the card shown, and changes height only
 * once the scroll is over: the arrows under it stay under the finger.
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
  const fit = () => {
    if (!fitted) return;
    const height = Math.ceil(fitted.getBoundingClientRect().height);
    area.style.setProperty("--card-height", `${height}px`);
  };
  const settle = () => {
    gliding = false;
    fitted = cards[shown];
    fit();
  };
  const jump = () => {
    area.scrollTo({ left: target(), behavior: "instant" });
    settle();
  };
  const onStill = () => {
    if (gliding) return jump();
    const centers = cards.map((card) => card.offsetLeft + card.offsetWidth / 2);
    const index = nearestIndex(centers, area.scrollLeft + area.clientWidth / 2);
    const picked = index !== shown;
    shown = index;
    settle();
    if (picked) onPick(index);
  };
  const onScroll = () => {
    clearTimeout(still);
    still = setTimeout(onStill, STILL_MS);
  };
  const onTakeover = () => {
    gliding = false;
  };
  // Larger text or a rotation: the card stays whole and in the center.
  const observer = new ResizeObserver(() => {
    if (area.clientWidth !== width) {
      width = area.clientWidth;
      jump();
    } else fit();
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
      gliding = true;
      area.scrollTo({ left, behavior: "smooth" });
    },
    destroy() {
      clearTimeout(still);
      observer.disconnect();
      area.removeEventListener("scroll", onScroll);
      for (const type of TAKEOVER) area.removeEventListener(type, onTakeover);
      area.style.removeProperty("--card-height");
    },
  };
}

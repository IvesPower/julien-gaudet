import {
  SAMPLES_PER_SECOND,
  boundCenter,
  landingPoint,
  releaseVelocity,
  type SpringState,
  springPath,
  widthAt,
} from "@/lib/slide-pill";
import { nearestIndex } from "@/lib/photo-rail";

/** Pixels before a press becomes a drag. */
const DRAG_THRESHOLD = 5;
/** Moves kept to read the speed of a release. */
const HISTORY = 6;
/** A release faster than this (px/s) is a throw: the pill bounces a little. */
const THROW_SPEED = 150;

type Drag = {
  pointer: number;
  start: number;
  /** Last place of the pointer, in window coordinates. */
  last: number;
  /** Where the pill was grabbed, from its center. */
  offset: number;
  /** False when the press was outside the pill, which then runs to it. */
  onPill: boolean;
  moved: boolean;
  /** In window coordinates: nothing to measure on each move. */
  history: { time: number; x: number }[];
};

// Dragging the link itself would cancel the pointer events.
const onDragStart = (event: DragEvent) => event.preventDefault();

export type SlidePillOptions = {
  /** The way the links follow each other. */
  axis: "x" | "y";
  /**
   * The list's own scroll area, if it has one. A press outside the pill then
   * scrolls or chooses as usual, and a drag near an edge scrolls the list.
   */
  scroller?: HTMLElement | null;
};

/** Distance to an edge of the scroll area where a drag scrolls it. */
const SCROLL_EDGE = 48;
/** Fastest scroll of the list during a drag, in pixels per frame. */
const SCROLL_SPEED = 9;

export type SlidePill = ReturnType<typeof createSlidePill>;

/**
 * Drives the pill under the current link of a list (the header's bar, the
 * rails and the phone's strips of Experience and Talks): it slides to the link
 * chosen, and can be dragged or thrown to another. It works on the DOM
 * directly: React has nothing to render while the pill moves.
 */
export function createSlidePill(
  track: HTMLElement,
  pill: HTMLElement,
  { axis, scroller }: SlidePillOptions,
) {
  const vertical = axis === "y";
  const allLinks = [...track.querySelectorAll<HTMLAnchorElement>("a")];
  /** The links on screen: those of a folded group are left out. */
  let links = allLinks;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let centers: number[] = [];
  /** Size of each link along the axis. */
  let sizes: number[] = [];
  let state: SpringState = { x: 0, v: 0 };
  let slide: { animation: Animation; path: SpringState[] } | undefined;
  /** The link asked for last, before its page is there. */
  let chosen: HTMLAnchorElement | undefined;
  /** Its place in `links`; -1 for none, or in a folded group. */
  let selected = -1;
  let drag: Drag | undefined;
  let ignoreClick = false;
  let shownKey: string | number | undefined;
  /** The size set on the pill: a drag only scales it, without a new layout. */
  let pillSize = 0;
  let nearLink: HTMLAnchorElement | undefined;
  /** The pointer moved since the last frame. */
  let isPending = false;

  /** Marks the link under the pill, or where it is heading. */
  const markNear = (x: number) => {
    const near = selected < 0 ? undefined : links[nearestIndex(centers, x)];
    if (near === nearLink) return;
    nearLink?.toggleAttribute("data-near", false);
    near?.toggleAttribute("data-near", true);
    nearLink = near;
  };
  /** Where the pill is on screen, even in the middle of a slide. */
  const reached = (): SpringState => {
    if (!slide) return state;
    const { animation, path } = slide;
    const seconds = Number(animation.currentTime ?? 0) / 1000;
    const step = Math.round(seconds * SAMPLES_PER_SECOND);
    return path[Math.min(step, path.length - 1)] ?? state;
  };
  const place = (start: number, scale = 1) =>
    vertical
      ? `translateY(${start}px) scaleY(${scale})`
      : `translateX(${start}px) scaleX(${scale})`;
  const stop = () => {
    slide?.animation.cancel();
    slide = undefined;
  };
  const jump = (x: number) => {
    stop();
    state = { x, v: 0 };
    pillSize = widthAt(x, centers, sizes);
    pill.style[vertical ? "height" : "width"] = `${pillSize}px`;
    pill.style.transform = place(x - pillSize / 2);
    markNear(x);
  };
  /** Moves the held pill: `transform` alone, so the page is not laid out. */
  const hold = (x: number) => {
    state = { x, v: 0 };
    const size = widthAt(x, centers, sizes);
    pill.style.transform = place(x - size / 2, pillSize ? size / pillSize : 1);
    markNear(x);
  };
  /**
   * Slides to `x`. The whole path is handed to the browser as an animation of
   * `transform` alone, which it runs apart from the page: loading a heavy
   * section does not hold the pill back. The size changes by scaling.
   */
  const glide = (x: number, damping: number) => {
    const path = springPath(reached(), x, damping);
    jump(x);
    const finalSize = widthAt(x, centers, sizes);
    if (reducedMotion.matches || path.length < 2 || finalSize === 0) return;
    const animation = pill.animate(
      path.map((step) => {
        const size = widthAt(step.x, centers, sizes);
        return { transform: place(step.x - size / 2, size / finalSize) };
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
    chosen = links[index];
    pill.toggleAttribute("data-shown", index >= 0);
    const center = centers[index];
    if (center === undefined) {
      return markNear(state.x);
    }
    // With nothing chosen before, it appears in place.
    if (wasHidden) jump(center);
    else glide(center, newDamping);
  };
  const measure = () => {
    links = allLinks.filter((link) => !link.closest("details:not([open])"));
    selected = chosen ? links.indexOf(chosen) : -1;
    pill.toggleAttribute("data-shown", selected >= 0);
    sizes = links.map((link) =>
      vertical ? link.offsetHeight : link.offsetWidth,
    );
    centers = links.map(
      (link, index) =>
        (vertical ? link.offsetTop : link.offsetLeft) + (sizes[index] ?? 0) / 2,
    );
    const center = centers[selected];
    if (center === undefined) stop();
    else jump(center);
  };

  const pointerAt = (event: PointerEvent) =>
    vertical ? event.clientY : event.clientX;
  const toTrack = (point: number) => {
    const box = track.getBoundingClientRect();
    return point - (vertical ? box.top : box.left);
  };

  const onPointerDown = (event: PointerEvent) => {
    ignoreClick = false;
    if (drag || event.button !== 0 || selected < 0) return;
    const position = reached().x;
    const start = pointerAt(event);
    const x = toTrack(start);
    const onPill =
      Math.abs(x - position) <= widthAt(position, centers, sizes) / 2;
    if (scroller && !onPill) return;
    drag = {
      pointer: event.pointerId,
      start,
      last: start,
      offset: onPill ? x - position : 0,
      onPill,
      moved: false,
      history: [{ time: event.timeStamp, x: start }],
    };
    if (onPill) {
      // Caught on its way, the pill stops under the pointer.
      jump(position);
      track.toggleAttribute("data-held", true);
    }
  };
  /** Puts the pill under the pointer, held by where it was grabbed. */
  const follow = (held: Drag) => {
    const center = boundCenter(
      toTrack(held.last) - held.offset,
      centers[0] ?? 0,
      centers.at(-1) ?? 0,
    );
    if (held.onPill) hold(center);
    else glide(center, 1);
  };
  /** Scrolls the list while the pill is held near one of its edges. */
  const scrollAtEdge = (held: Drag) => {
    if (!scroller) return;
    const box = scroller.getBoundingClientRect();
    const [start, end] = vertical
      ? [box.top, box.bottom]
      : [box.left, box.right];
    const before = Math.max(0, start + SCROLL_EDGE - held.last);
    const after = Math.max(0, held.last - end + SCROLL_EDGE);
    const pull = Math.min(1, Math.max(before, after) / SCROLL_EDGE);
    if (pull > 0) {
      const side = vertical ? "scrollTop" : "scrollLeft";
      const scrolled = scroller[side];
      scroller[side] += (after > before ? 1 : -1) * pull * SCROLL_SPEED;
      if (scroller[side] !== scrolled) isPending = true;
    }
  };
  /** Once per frame during a drag, however many moves the mouse reports. */
  const onFrame = () => {
    if (!drag?.moved) return;
    scrollAtEdge(drag);
    if (isPending) follow(drag);
    isPending = false;
    requestAnimationFrame(onFrame);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    drag.last = pointerAt(event);
    if (!drag.moved) {
      if (Math.abs(drag.last - drag.start) < DRAG_THRESHOLD) return;
      drag.moved = true;
      track.setPointerCapture(event.pointerId);
      track.toggleAttribute("data-held", true);
      requestAnimationFrame(onFrame);
    }
    drag.history = [
      ...drag.history.slice(1 - HISTORY),
      { time: event.timeStamp, x: drag.last },
    ];
    isPending = true;
  };
  const onPointerEnd = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { moved, history, onPill } = drag;
    // The last move may still wait for its frame.
    if (moved && isPending) follow(drag);
    isPending = false;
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
    // The link itself does its work, as if it had been clicked.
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
    // Leaves at once, without waiting for what the link does.
    if (index >= 0 && index !== selected) select(index);
  };
  // Every place is that of its first edge, which scaling must not move.
  pill.style.transformOrigin = "0 0";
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
    /** Goes to the current link when `key`, what is shown, changes. */
    sync(key: string | number) {
      if (key === shownKey) return;
      shownKey = key;
      const current = allLinks.find((link) =>
        link.hasAttribute("aria-current"),
      );
      const index = current ? links.indexOf(current) : -1;
      if (index !== selected) select(index);
      // In a folded group, it is placed when the group opens.
      chosen = current;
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
      pill.toggleAttribute("data-shown", false);
      nearLink?.toggleAttribute("data-near", false);
    },
  };
}

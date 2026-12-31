"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { replaceAnchor } from "@/components/ui/use-anchor-panel";
import {
  randomOther,
  readLastArrival,
  shuffledOrder,
  wrapIndex,
  writeLastArrival,
} from "@/lib/photo-order";
import { arrowStep, isPhotoKeyTarget, swipeStep } from "@/lib/photo-rail";
import { type Autoplay, useAutoplay } from "./use-autoplay";

type Selection = {
  /** Photo ids in the order of the content file (and of the HTML). */
  ids: readonly string[];
  /** Photo ids in this visit's shuffled order. */
  order: readonly string[];
  currentId: string;
  /** Index of `currentId` in `order`. */
  position: number;
  /** True once hydrated and shuffled: the single-photo layout is on. */
  enhanced: boolean;
  /** True once hydrated and the arrival drawn (same as `enhanced`). */
  hydrated: boolean;
  /** True once the shown photo's full-size image has loaded (or failed). */
  loaded: boolean;
  /** True when the visit started on a photo named by the URL. */
  arrivedFromLink: boolean;
  /** Counts the visitor's own choices (the slideshow restarts on it). */
  choiceCount: number;
  /** Who chose the shown photo: the visitor, or the slideshow. */
  lastSource: "visitor" | "auto";
  /** A visitor's choice: shows `id` and points the URL at it. */
  choose: (id: string) => void;
  /** The previous or next photo of the order, looping at both ends. */
  advance: (step: -1 | 1, source: "visitor" | "auto") => void;
  /** A visitor's choice of another photo, drawn at random. */
  chooseRandom: () => void;
  /** The slideshow and its play / pause switch. */
  autoplay: Autoplay;
  /** The visitor scrolled the rail: restart the slideshow's countdown. */
  notifyRailScroll: () => void;
  /** True within 3 s of the visitor's last rail scroll. */
  recentlyScrolled: () => boolean;
  /** The shown photo in a full-window view (photo-full-page.tsx). */
  fullPage: {
    open: boolean;
    show: () => void;
    close: () => void;
    /** True once the full page's own image of the shown photo is there. */
    loaded: boolean;
    /** Called by the full page when its image of `id` loads (or fails). */
    markLoaded: (id: string) => void;
  };
};

/** After a visitor scrolls the rail, it is left alone this long (ms). */
const RAIL_SCROLL_GRACE_MS = 3000;
/** A scrolling rail restarts the slideshow's countdown at most this often. */
const RAIL_RESTART_MS = 250;

const SelectionContext = createContext<Selection | null>(null);

export function usePhotoSelection(): Selection {
  const selection = useContext(SelectionContext);
  if (!selection) throw new Error("Used outside <PhotoExplorer>");
  return selection;
}

/** The browser's storage, or undefined where reading it throws. */
function browserStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** The photo id named by the URL anchor, if it is one of `ids`. */
function linkedId(ids: readonly string[]): string | undefined {
  try {
    const id = decodeURIComponent(window.location.hash.slice(1));
    return ids.includes(id) ? id : undefined;
  } catch {
    return undefined;
  }
}

type Arrival = { order: readonly string[]; arrivedFromLink: boolean };

/**
 * The photo the inline script is already fetching (lib/early-photo.ts), taken
 * once: coming back to the page draws another one.
 */
function takeEarlyId(): string | undefined {
  const id = window.earlyPhoto?.id;
  delete window.earlyPhoto;
  return id;
}

/**
 * The visit's arrival, drawn once per mounted page on the client: the
 * photo named by the link first, else the one already on its way, else a
 * shuffle that avoids last visit's arrival photo.
 */
function drawArrival(ids: readonly string[]): Arrival {
  const early = takeEarlyId();
  const linked = linkedId(ids);
  const avoid = readLastArrival(browserStorage());
  return {
    order: shuffledOrder(ids, { first: linked ?? early, avoid }),
    arrivedFromLink: linked !== undefined,
  };
}

const noSubscription = () => () => {};

/** The full-size image of the photo `id` in the server-rendered list. */
function photoImage(id: string): HTMLImageElement | null {
  return document.getElementById(id)?.querySelector("img") ?? null;
}

/** True once the shown photo's image has settled, false on the server. */
function usePhotoLoaded(id: string, active: boolean): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const image = active ? photoImage(id) : null;
      image?.addEventListener("load", onChange);
      image?.addEventListener("error", onChange);
      return () => {
        image?.removeEventListener("load", onChange);
        image?.removeEventListener("error", onChange);
      };
    },
    [id, active],
  );
  return useSyncExternalStore(
    subscribe,
    () => {
      // Settled: loaded, or failed (a broken photo must not stall the
      // slideshow nor keep the loader up).
      const image = active ? photoImage(id) : null;
      return image !== null && image.complete;
    },
    () => false,
  );
}

/**
 * Starts fetching the full-size image of the photo `id` at the size its
 * `<img>` will ask for (same `sizes` and `srcset`), so showing it is
 * instant.
 */
function preloadPhoto(id: string): void {
  const image = photoImage(id);
  if (!image?.srcset) return;
  const preload = new Image();
  preload.sizes = image.sizes;
  preload.srcset = image.srcset;
}

/**
 * Turns the server-rendered photo list into the single photo + thumbnail
 * rail, in an order shuffled on every visit, at every width. Without
 * JavaScript, every photo stays stacked in the content file's order.
 */
export function PhotoExplorer({
  ids,
  className,
  children,
}: {
  ids: string[];
  className?: string;
  children: ReactNode;
}) {
  // Random and stored values cannot be part of the prerendered HTML: the
  // arrival is read like an external store, null on the server and during
  // hydration, then drawn once for this mounted page.
  const [arrivalStore] = useState(() => {
    let drawn: Arrival | undefined;
    return () => (drawn ??= drawArrival(ids));
  });
  const arrival = useSyncExternalStore(
    noSubscription,
    arrivalStore,
    () => null,
  );
  const [pick, setPick] = useState<{
    id: string | null;
    count: number;
    source: "visitor" | "auto";
  }>({ id: null, count: 0, source: "auto" });
  const root = useRef<HTMLDivElement>(null);
  const enhanced = arrival !== null;
  const order = arrival?.order ?? ids;
  const currentId = pick.id ?? order[0] ?? "";

  // Remember this visit's arrival photo, so the next visit starts elsewhere.
  useEffect(() => {
    if (arrival && !arrival.arrivedFromLink && arrival.order[0]) {
      writeLastArrival(browserStorage(), arrival.order[0]);
    }
  }, [arrival]);

  // The browser jumped to the anchored photo of the full list; once that
  // photo is the panel, bring the panel back to the top of the page.
  useEffect(() => {
    if (enhanced && window.location.hash !== "") {
      root.current?.scrollIntoView({ block: "start" });
    }
  }, [enhanced]);

  const show = useCallback((id: string, visitor: boolean) => {
    setPick((p) => ({
      id,
      count: visitor ? p.count + 1 : p.count,
      source: visitor ? "visitor" : "auto",
    }));
  }, []);

  const choose = useCallback(
    (id: string) => {
      show(id, true);
      replaceAnchor(id);
    },
    [show],
  );

  const position = Math.max(0, order.indexOf(currentId));
  const hydrated = arrival !== null;
  const loaded = usePhotoLoaded(currentId, enhanced);

  // Once the shown photo is there, fetch the next one of the order.
  const nextId = order[wrapIndex(position + 1, order.length)];
  useEffect(() => {
    if (loaded && nextId !== undefined) preloadPhoto(nextId);
  }, [loaded, nextId]);

  const advance = useCallback(
    (step: -1 | 1, source: "visitor" | "auto") => {
      const id = order[wrapIndex(position + step, order.length)];
      if (id === undefined) return;
      if (source === "visitor") choose(id);
      else show(id, false);
    },
    [order, position, choose, show],
  );

  const chooseRandom = useCallback(() => {
    const id = order[randomOther(order.length, position)];
    if (id !== undefined) choose(id);
  }, [order, position, choose]);

  // The visitor's rail scrolls: counted (to restart the countdown) and
  // stamped (to leave the rail where they put it for a moment).
  const [railScrolls, setRailScrolls] = useState(0);
  const lastRailScroll = useRef(Number.NEGATIVE_INFINITY);
  const lastRestart = useRef(Number.NEGATIVE_INFINITY);
  const notifyRailScroll = useCallback(() => {
    const now = performance.now();
    lastRailScroll.current = now;
    // Wheel and touch fire ~60 times a second: restart the countdown (and
    // re-render) at most every RAIL_RESTART_MS.
    if (now - lastRestart.current < RAIL_RESTART_MS) return;
    lastRestart.current = now;
    setRailScrolls((n) => n + 1);
  }, []);
  const recentlyScrolled = useCallback(
    () => performance.now() - lastRailScroll.current < RAIL_SCROLL_GRACE_MS,
    [],
  );

  const [fullPageOpen, setFullPageOpen] = useState(false);
  const [fullPageLoadedId, setFullPageLoadedId] = useState<string | null>(null);
  const fullPageLoaded = fullPageLoadedId === currentId;
  const fullPage = useMemo(
    () => ({
      open: fullPageOpen,
      show: () => setFullPageOpen(true),
      close: () => setFullPageOpen(false),
      loaded: fullPageLoaded,
      markLoaded: (id: string) => setFullPageLoadedId(id),
    }),
    [fullPageOpen, fullPageLoaded],
  );

  const autoplay = useAutoplay({
    enabled: enhanced,
    startPlaying: !(arrival?.arrivedFromLink ?? false),
    // In full page, the slideshow waits for the full page's own image.
    loaded: fullPageOpen ? fullPageLoaded : loaded,
    // Opening or closing the full page restarts it too: a time line that
    // appears mid-countdown would start from zero while the timer does not.
    restartKey: `${currentId}|${pick.count}|${railScrolls}|${fullPageOpen}`,
    hoverRoot: root,
    holdOnHover: !fullPageOpen,
    onTick: () => advance(1, "auto"),
  });

  // An anchor typed or followed (back button, edited URL) is a choice;
  // other anchors of the page (the skip link's #main) change nothing.
  useEffect(() => {
    const onHashChange = () => {
      const id = linkedId(ids);
      if (id) show(id, true);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [ids, show]);

  // A click (or a tap) on the shown photo opens it full page; not the click
  // that a browser may send at the end of a swipe.
  /** True from a swipe until the next press: its closing click opens nothing. */
  const swiped = useRef(false);
  useEffect(() => {
    const element = root.current;
    if (!enhanced || !element) return undefined;
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const figure = target?.closest("figure");
      if (
        !(target instanceof HTMLImageElement) ||
        figure?.id !== currentId ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        swiped.current
      ) {
        swiped.current = false;
        return;
      }
      setFullPageOpen(true);
    };
    element.addEventListener("click", onClick);
    return () => element.removeEventListener("click", onClick);
  }, [enhanced, currentId]);

  // A finger swiping a photo to the left shows the next one, to the right
  // the previous one.
  useEffect(() => {
    const element = root.current;
    if (!enhanced || !element) return undefined;
    let start: { id: number; x: number; y: number } | null = null;
    const onDown = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      swiped.current = false;
      if (event.pointerType !== "touch" || !target?.closest("figure")) return;
      start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const onUp = (event: PointerEvent) => {
      if (!start || event.pointerId !== start.id) return;
      const step = swipeStep(event.clientX - start.x, event.clientY - start.y);
      start = null;
      if (step === 0) return;
      swiped.current = true;
      advance(step, "visitor");
    };
    const onCancel = () => {
      start = null;
    };
    element.addEventListener("pointerdown", onDown);
    element.addEventListener("pointerup", onUp);
    element.addEventListener("pointercancel", onCancel);
    return () => {
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointerup", onUp);
      element.removeEventListener("pointercancel", onCancel);
    };
  }, [enhanced, advance]);

  // ↑ ← previous photo, ↓ → next photo, anywhere on the page.
  useEffect(() => {
    if (!enhanced) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const step = arrowStep(event.key);
      if (step === 0 || event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const { altKey, ctrlKey, metaKey, shiftKey } = event;
      if (!isPhotoKeyTarget({ altKey, ctrlKey, metaKey, shiftKey, target })) {
        return;
      }
      event.preventDefault();
      advance(step, "visitor");
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enhanced, advance]);

  const value = useMemo(
    () => ({
      ids,
      order,
      currentId,
      position,
      enhanced,
      hydrated,
      loaded,
      arrivedFromLink: arrival?.arrivedFromLink ?? false,
      choiceCount: pick.count,
      lastSource: pick.source,
      choose,
      advance,
      chooseRandom,
      autoplay,
      notifyRailScroll,
      recentlyScrolled,
      fullPage,
    }),
    [
      ids,
      order,
      currentId,
      position,
      enhanced,
      hydrated,
      loaded,
      arrival,
      pick.count,
      pick.source,
      choose,
      advance,
      chooseRandom,
      autoplay,
      notifyRailScroll,
      recentlyScrolled,
      fullPage,
    ],
  );

  return (
    <SelectionContext value={value}>
      <div
        ref={root}
        className={className}
        data-enhanced={enhanced ? "" : undefined}
      >
        {children}
      </div>
    </SelectionContext>
  );
}

/** A photo of the list, hidden when another photo is shown. */
export function PhotoItem({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: ReactNode;
}) {
  const { enhanced, currentId } = usePhotoSelection();
  return (
    <li className={className} hidden={enhanced && id !== currentId}>
      {children}
    </li>
  );
}

"use client";

import {
  createContext,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useTranslations } from "next-intl";
import { StepButton } from "./photo-controls";
import { usePhotoSelection } from "./photo-selection";
import styles from "./photo-explorer.module.css";

export type Thumbnail = {
  id: string;
  /** The caption, else the alt text: names the link. */
  title: string;
  /** The `next/image` thumbnail, rendered on the server. */
  image: ReactNode;
};

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Scrolls `rail` so that `item` sits at its centre, on both axes: the
 * vertical rail ignores `left`, the phone's strip ignores `top`. Near an end
 * the browser stops the scroll there, so the rail never shows empty space.
 */
function centreInRail(item: HTMLElement, rail: HTMLElement, smooth: boolean) {
  const top = item.offsetTop + item.offsetHeight / 2 - rail.clientHeight / 2;
  const left = item.offsetLeft + item.offsetWidth / 2 - rail.clientWidth / 2;
  rail.scrollTo({ top, left, behavior: smooth ? "smooth" : "instant" });
}

/** Past this distance (px), a press on the rail is a drag, not a click. */
const DRAG_THRESHOLD = 6;

type RailRefs = {
  nav: RefObject<HTMLElement | null>;
  /** True once the rail has centred a thumbnail: later moves are smooth. */
  wasCentred: () => boolean;
  markCentred: () => void;
};

const RailContext = createContext<RailRefs | null>(null);

/**
 * The thumbnail rail: a scrolling nav of anchor links, in the visit's
 * shuffled order. On desktop, ↑ and ↓ buttons frame it and the selected
 * thumbnail is kept at its centre, away from the ends. The wheel, the finger
 * and a mouse drag scroll it freely; a click chooses.
 */
export function PhotoRail({
  thumbnails,
  className,
}: {
  thumbnails: Thumbnail[];
  className?: string;
}) {
  const t = useTranslations("PhotoPage");
  const { order, enhanced, notifyRailScroll } = usePhotoSelection();
  const nav = useRef<HTMLElement>(null);
  const centred = useRef(false);
  const byId = useMemo(
    () => new Map(thumbnails.map((thumb) => [thumb.id, thumb])),
    [thumbnails],
  );

  // When the rail's size changes (late web font, window resize, rotation),
  // put the selected thumbnail back at its centre, instantly. The
  // observer's first call (same size) does nothing: it would cut a smooth
  // scroll short.
  useEffect(() => {
    const rail = nav.current;
    if (!enhanced || !rail) return undefined;
    let size = `${rail.clientWidth}x${rail.clientHeight}`;
    const observer = new ResizeObserver(() => {
      const now = `${rail.clientWidth}x${rail.clientHeight}`;
      if (now === size) return;
      size = now;
      const item = rail.querySelector<HTMLElement>('a[aria-current="true"]');
      if (item) centreInRail(item, rail, false);
    });
    observer.observe(rail);
    return () => observer.disconnect();
  }, [enhanced]);

  useEffect(() => {
    const rail = nav.current;
    if (!enhanced || !rail) return undefined;
    let drag: { id: number; y: number; top: number; moved: boolean } | null =
      null;
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      drag = {
        id: event.pointerId,
        y: event.clientY,
        top: rail.scrollTop,
        moved: false,
      };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const distance = event.clientY - drag.y;
      if (!drag.moved && Math.abs(distance) <= DRAG_THRESHOLD) return;
      if (!drag.moved) {
        drag.moved = true;
        rail.setPointerCapture(event.pointerId);
        notifyRailScroll();
      }
      rail.scrollTop = drag.top - distance;
    };
    // The click that ends a drag does not follow the link under the mouse.
    const swallowClick = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) return;
      rail.addEventListener("click", swallowClick, {
        capture: true,
        once: true,
      });
      // A click may not follow (the pointer left the rail): drop the trap.
      setTimeout(() => {
        rail.removeEventListener("click", swallowClick, { capture: true });
      });
      notifyRailScroll();
    };

    // A link is draggable: its native drag would cancel the pointer events.
    const onDragStart = (event: Event) => event.preventDefault();

    // The wheel and the finger scroll the rail natively (passive).
    const onScrollGesture = () => notifyRailScroll();

    rail.addEventListener("dragstart", onDragStart);
    rail.addEventListener("wheel", onScrollGesture, { passive: true });
    rail.addEventListener("touchmove", onScrollGesture, { passive: true });
    rail.addEventListener("pointerdown", onPointerDown);
    rail.addEventListener("pointermove", onPointerMove);
    rail.addEventListener("pointerup", onPointerUp);
    rail.addEventListener("pointercancel", onPointerUp);
    return () => {
      rail.removeEventListener("dragstart", onDragStart);
      rail.removeEventListener("wheel", onScrollGesture);
      rail.removeEventListener("touchmove", onScrollGesture);
      rail.removeEventListener("pointerdown", onPointerDown);
      rail.removeEventListener("pointermove", onPointerMove);
      rail.removeEventListener("pointerup", onPointerUp);
      rail.removeEventListener("pointercancel", onPointerUp);
    };
  }, [enhanced, notifyRailScroll]);

  const refs = useMemo(
    () => ({
      nav,
      wasCentred: () => centred.current,
      markCentred: () => {
        centred.current = true;
      },
    }),
    [],
  );

  return (
    <RailContext value={refs}>
      <div className={className}>
        {enhanced ? (
          <StepButton
            step={-1}
            label={t("previous")}
            className={styles.railArrow}
          >
            ↑
          </StepButton>
        ) : null}
        <nav ref={nav} aria-label={t("rail")} className={styles.rail}>
          {order.map((id, index) => {
            const thumb = byId.get(id);
            return thumb ? (
              <RailLink
                key={id}
                id={id}
                label={t("thumb", { n: index + 1, title: thumb.title })}
              >
                {thumb.image}
              </RailLink>
            ) : null;
          })}
        </nav>
        {enhanced ? (
          <StepButton step={1} label={t("next")} className={styles.railArrow}>
            ↓
          </StepButton>
        ) : null}
      </div>
    </RailContext>
  );
}

/** A thumbnail: an anchor, which shows its photo once enhanced. */
function RailLink({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  const { enhanced, currentId, choose, recentlyScrolled, lastSource } =
    usePhotoSelection();
  const railRefs = useContext(RailContext);
  const selected = enhanced && id === currentId;
  const link = useRef<HTMLAnchorElement>(null);

  // Keep the selected thumbnail at the centre of the rail (as near as the
  // rail's ends allow); the page itself does not move. The first centring is
  // instant.
  useEffect(() => {
    const item = link.current;
    const rail = railRefs?.nav.current;
    if (!selected || !item || !rail || !railRefs) return;
    // A keyboard user on the old thumbnail follows their own choice; the
    // slideshow never moves the focus.
    const focused = document.activeElement;
    if (
      lastSource === "visitor" &&
      focused !== item &&
      focused?.parentElement === rail
    ) {
      item.focus({ preventScroll: true });
    }
    // The visitor just scrolled the rail: leave it where they put it.
    if (railRefs.wasCentred() && recentlyScrolled()) return;
    centreInRail(item, rail, railRefs.wasCentred() && !reducedMotion());
    railRefs.markCentred();
  }, [selected, railRefs, recentlyScrolled, lastSource]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!enhanced || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    choose(id);
  };
  return (
    <a
      href={`#${id}`}
      ref={link}
      aria-label={label}
      aria-current={selected ? "true" : undefined}
      tabIndex={enhanced && !selected ? -1 : undefined}
      onClick={onClick}
    >
      {children}
    </a>
  );
}

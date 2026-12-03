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
import { nearestIndex } from "@/lib/photo-rail";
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

/** Scrolls `rail` so that `item` sits at its centre. */
function centreInRail(item: HTMLElement, rail: HTMLElement, smooth: boolean) {
  const top = item.offsetTop + item.offsetHeight / 2 - rail.clientHeight / 2;
  rail.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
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
 * shuffled order. On desktop, ↑ and ↓ buttons frame it, the selected
 * thumbnail is kept at its centre and a mouse drag picks the thumbnail left
 * at the centre.
 */
export function PhotoRail({
  thumbnails,
  className,
}: {
  thumbnails: Thumbnail[];
  className?: string;
}) {
  const t = useTranslations("PhotoPage");
  const { order, enhanced, currentId, choose } = usePhotoSelection();
  const nav = useRef<HTMLElement>(null);
  const centred = useRef(false);
  const byId = useMemo(
    () => new Map(thumbnails.map((thumb) => [thumb.id, thumb])),
    [thumbnails],
  );

  // When the rail's height changes (late web font, window resize), put the
  // selected thumbnail back at its centre, instantly. The observer's first
  // call (same height) does nothing: it would cut a smooth scroll short.
  useEffect(() => {
    const rail = nav.current;
    if (!enhanced || !rail) return undefined;
    let height = rail.clientHeight;
    const observer = new ResizeObserver(() => {
      if (rail.clientHeight === height) return;
      height = rail.clientHeight;
      const item = rail.querySelector<HTMLElement>('a[aria-current="true"]');
      if (item) centreInRail(item, rail, false);
    });
    observer.observe(rail);
    return () => observer.disconnect();
  }, [enhanced]);

  useEffect(() => {
    const rail = nav.current;
    if (!enhanced || !rail) return undefined;
    const links = () => [...rail.querySelectorAll<HTMLElement>("a")];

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
      const items = links();
      const index = nearestIndex(
        items.map((item) => item.offsetTop + item.offsetHeight / 2),
        rail.scrollTop + rail.clientHeight / 2,
      );
      const item = items[index];
      const id = order[index];
      // Same photo: its thumbnail does not re-centre on its own.
      if (id === currentId && item) {
        centreInRail(item, rail, !reducedMotion());
      } else if (id !== undefined) choose(id);
    };

    // A link is draggable: its native drag would cancel the pointer events.
    const onDragStart = (event: Event) => event.preventDefault();

    rail.addEventListener("dragstart", onDragStart);
    rail.addEventListener("pointerdown", onPointerDown);
    rail.addEventListener("pointermove", onPointerMove);
    rail.addEventListener("pointerup", onPointerUp);
    rail.addEventListener("pointercancel", onPointerUp);
    return () => {
      rail.removeEventListener("dragstart", onDragStart);
      rail.removeEventListener("pointerdown", onPointerDown);
      rail.removeEventListener("pointermove", onPointerMove);
      rail.removeEventListener("pointerup", onPointerUp);
      rail.removeEventListener("pointercancel", onPointerUp);
    };
  }, [enhanced, order, currentId, choose]);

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
  const { enhanced, currentId, choose } = usePhotoSelection();
  const railRefs = useContext(RailContext);
  const selected = enhanced && id === currentId;
  const link = useRef<HTMLAnchorElement>(null);

  // Keep the selected thumbnail at the centre of the rail; the page itself
  // does not move. The first centring is instant.
  useEffect(() => {
    const item = link.current;
    const rail = railRefs?.nav.current;
    if (!selected || !item || !rail || !railRefs) return;
    centreInRail(item, rail, railRefs.wasCentred() && !reducedMotion());
    railRefs.markCentred();
    // A keyboard user on the old thumbnail follows the selection.
    const focused = document.activeElement;
    if (focused !== item && focused?.parentElement === rail) {
      item.focus({ preventScroll: true });
    }
  }, [selected, railRefs]);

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

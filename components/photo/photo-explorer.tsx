"use client";

import {
  createContext,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  replaceAnchor,
  useDesktop,
  usePanelHash,
} from "@/components/ui/use-anchor-panel";
import { clampIndex, formatCounter, indexFromHash } from "@/lib/panel-nav";
import {
  arrowStep,
  isPhotoKeyTarget,
  isRailWheel,
  nearestIndex,
  wheelStep,
} from "@/lib/photo-rail";
import styles from "./photo-explorer.module.css";

type Explorer = {
  slugs: readonly string[];
  /** True once hydrated on a desktop viewport. */
  enhanced: boolean;
  current: number;
  select: (index: number) => void;
};

const ExplorerContext = createContext<Explorer | null>(null);

function useExplorer(): Explorer {
  const explorer = useContext(ExplorerContext);
  if (!explorer) throw new Error("Used outside <PhotoExplorer>");
  return explorer;
}

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Scrolls `rail` so that `item` sits at its centre. */
function centreInRail(item: HTMLElement, rail: HTMLElement, smooth: boolean) {
  const top = item.offsetTop + item.offsetHeight / 2 - rail.clientHeight / 2;
  rail.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
}

/** Past this distance (px), a press on the rail is a drag, not a click. */
const DRAG_THRESHOLD = 6;

/**
 * Turns the server-rendered photo list into the mockup's single photo +
 * thumbnail rail on desktop. Before hydration, without JavaScript or on a
 * phone, every photo stays stacked.
 */
export function PhotoExplorer({
  slugs,
  className,
  children,
}: {
  /** Photo anchors, in display order. */
  slugs: string[];
  className?: string;
  children: ReactNode;
}) {
  const enhanced = useDesktop();
  const hash = usePanelHash(slugs);
  const current = indexFromHash(hash, slugs);
  const root = useRef<HTMLDivElement>(null);

  // The browser jumped to the anchored photo of the full list; once that
  // photo is the panel, bring the panel back to the top of the page.
  useEffect(() => {
    if (enhanced && window.location.hash !== "") {
      root.current?.scrollIntoView({ block: "start" });
    }
  }, [enhanced]);

  const select = useCallback(
    (index: number) => {
      const slug = slugs[clampIndex(index, slugs.length)];
      if (slug !== undefined) replaceAnchor(slug);
    },
    [slugs],
  );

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
      select(current + step);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enhanced, current, select]);

  const value = useMemo(
    () => ({ slugs, enhanced, current, select }),
    [slugs, enhanced, current, select],
  );

  return (
    <ExplorerContext value={value}>
      <div
        ref={root}
        className={className}
        data-enhanced={enhanced ? "" : undefined}
      >
        {children}
      </div>
    </ExplorerContext>
  );
}

/** A photo of the list, hidden when another photo is selected. */
export function PhotoItem({
  slug,
  className,
  children,
}: {
  slug: string;
  className?: string;
  children: ReactNode;
}) {
  const { slugs, enhanced, current } = useExplorer();
  return (
    <li
      className={className}
      hidden={enhanced && slugs.indexOf(slug) !== current}
    >
      {children}
    </li>
  );
}

/**
 * ← → or ↑ ↓: the previous or next photo. aria-disabled (not disabled) at
 * the ends of the list: the focused arrow keeps the focus.
 */
function StepButton({
  step,
  label,
  className,
  children,
}: {
  step: -1 | 1;
  label: string;
  className: string;
  children: ReactNode;
}) {
  const { slugs, current, select } = useExplorer();
  const end = step < 0 ? current === 0 : current === slugs.length - 1;
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      aria-disabled={end}
      onClick={() => {
        if (!end) select(current + step);
      }}
    >
      {children}
    </button>
  );
}

/**
 * The thumbnail rail: a scrolling nav of anchor links. On desktop, ↑ and ↓
 * buttons frame it, the selected thumbnail is kept at its centre, the wheel
 * steps one photo per gesture and a mouse drag picks the thumbnail left at
 * the centre.
 */
export function PhotoRail({
  label,
  previousLabel,
  nextLabel,
  className,
  children,
}: {
  label: string;
  previousLabel: string;
  nextLabel: string;
  className?: string;
  children: ReactNode;
}) {
  const { enhanced, current, select } = useExplorer();
  const nav = useRef<HTMLElement>(null);
  const centred = useRef(false);
  const lastWheel = useRef(0);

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

    // Not passive: the wheel moves the photos, never the page.
    const onWheel = (event: WheelEvent) => {
      if (!isRailWheel(event)) return;
      event.preventDefault();
      const now = performance.now();
      const step = wheelStep(event.deltaY, now, lastWheel.current);
      lastWheel.current = now;
      if (step !== 0) select(current + step);
    };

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
      // Same photo: its thumbnail does not re-centre on its own.
      if (index === current && item) {
        centreInRail(item, rail, !reducedMotion());
      } else select(index);
    };

    // A link is draggable: its native drag would cancel the pointer events.
    const onDragStart = (event: Event) => event.preventDefault();

    rail.addEventListener("wheel", onWheel, { passive: false });
    rail.addEventListener("dragstart", onDragStart);
    rail.addEventListener("pointerdown", onPointerDown);
    rail.addEventListener("pointermove", onPointerMove);
    rail.addEventListener("pointerup", onPointerUp);
    rail.addEventListener("pointercancel", onPointerUp);
    return () => {
      rail.removeEventListener("wheel", onWheel);
      rail.removeEventListener("dragstart", onDragStart);
      rail.removeEventListener("pointerdown", onPointerDown);
      rail.removeEventListener("pointermove", onPointerMove);
      rail.removeEventListener("pointerup", onPointerUp);
      rail.removeEventListener("pointercancel", onPointerUp);
    };
  }, [enhanced, current, select]);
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
            label={previousLabel}
            className={styles.railArrow}
          >
            ↑
          </StepButton>
        ) : null}
        <nav ref={nav} aria-label={label} className={styles.rail}>
          {children}
        </nav>
        {enhanced ? (
          <StepButton step={1} label={nextLabel} className={styles.railArrow}>
            ↓
          </StepButton>
        ) : null}
      </div>
    </RailContext>
  );
}

type RailRefs = {
  nav: RefObject<HTMLElement | null>;
  /** True once the rail has centred a thumbnail: later moves are smooth. */
  wasCentred: () => boolean;
  markCentred: () => void;
};

const RailContext = createContext<RailRefs | null>(null);

/** A thumbnail: an anchor, which selects its photo on desktop. */
export function PhotoRailLink({
  slug,
  label,
  className,
  children,
}: {
  slug: string;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const { slugs, enhanced, current, select } = useExplorer();
  const railRefs = useContext(RailContext);
  const index = slugs.indexOf(slug);
  const selected = enhanced && index === current;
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
    select(index);
  };
  return (
    <a
      href={`#${slug}`}
      ref={link}
      className={className}
      aria-label={label}
      aria-current={selected ? "true" : undefined}
      tabIndex={enhanced && !selected ? -1 : undefined}
      onClick={onClick}
    >
      {children}
    </a>
  );
}

/**
 * The bar beside the caption on desktop: `children` (Instagram, ©), the
 * counter, ← and →.
 */
export function PhotoControls({
  previousLabel,
  nextLabel,
  className,
  children,
}: {
  previousLabel: string;
  nextLabel: string;
  className?: string;
  children: ReactNode;
}) {
  const { slugs, enhanced, current } = useExplorer();
  if (!enhanced) return null;
  return (
    <div className={className}>
      {children}
      <span className={styles.counter}>
        {formatCounter(current, slugs.length)}
      </span>
      <StepButton step={-1} label={previousLabel} className={styles.arrow}>
        ←
      </StepButton>
      <StepButton step={1} label={nextLabel} className={styles.arrow}>
        →
      </StepButton>
    </div>
  );
}

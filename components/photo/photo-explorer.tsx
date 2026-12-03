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
import { arrowStep, isPhotoKeyTarget } from "@/lib/photo-rail";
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
 * buttons frame it and the selected thumbnail is kept at its centre.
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
  const { enhanced } = useExplorer();
  const nav = useRef<HTMLElement>(null);
  const centred = useRef(false);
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
  // does not move. The first centring is instant, and so is a re-centring
  // after the rail resizes (late web font, window resize).
  useEffect(() => {
    const item = link.current;
    const rail = railRefs?.nav.current;
    if (!selected || !item || !rail || !railRefs) return undefined;
    const centre = (smooth: boolean) => {
      const top =
        item.offsetTop + item.offsetHeight / 2 - rail.clientHeight / 2;
      rail.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
    };
    centre(railRefs.wasCentred() && !reducedMotion());
    railRefs.markCentred();
    const observer = new ResizeObserver(() => centre(false));
    observer.observe(rail);
    return () => observer.disconnect();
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

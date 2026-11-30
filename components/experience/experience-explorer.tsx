"use client";

import {
  createContext,
  type MouseEvent,
  type ReactNode,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { useTranslations } from "next-intl";
import {
  clampIndex,
  formatCounter,
  indexFromHash,
  keepEntryHash,
} from "@/lib/experience-nav";
import styles from "./experience-explorer.module.css";

/** Wider than the mockup's phone breakpoint: the rail + panel layout. */
const DESKTOP = "(min-width: 761px)";
/** Fired after the anchor is changed with history.replaceState. */
const ANCHOR_EVENT = "experience-anchor";

function subscribeDesktop(onChange: () => void) {
  const query = window.matchMedia(DESKTOP);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener(ANCHOR_EVENT, onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener(ANCHOR_EVENT, onChange);
  };
}

/**
 * Reads the last anchor that named an entry: other anchors of the page
 * (the skip link's `#main`) keep the selection.
 */
function entryHashReader(slugs: readonly string[]): () => string {
  let last = "";
  return () => {
    last = keepEntryHash(window.location.hash, last, slugs);
    return last;
  };
}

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
  if (!explorer) throw new Error("Used outside <ExperienceExplorer>");
  return explorer;
}

/**
 * Turns the server-rendered timeline into the mockup's rail + single panel
 * on desktop. Before hydration, without JavaScript or on a phone, every
 * entry stays visible.
 */
export function ExperienceExplorer({
  slugs,
  className,
  children,
}: {
  /** Entry anchors, in rail order. */
  slugs: string[];
  className?: string;
  children: ReactNode;
}) {
  const enhanced = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
  const readEntryHash = useMemo(() => entryHashReader(slugs), [slugs]);
  const hash = useSyncExternalStore(subscribeHash, readEntryHash, () => "");
  const current = indexFromHash(hash, slugs);
  const root = useRef<HTMLDivElement>(null);

  // The browser jumped to the anchored entry of the full list; once that
  // entry is the panel, bring the panel back to the top of the page.
  useEffect(() => {
    if (enhanced && window.location.hash !== "") {
      root.current?.scrollIntoView({ block: "start" });
    }
  }, [enhanced]);

  const select = useCallback(
    (index: number) => {
      const slug = slugs[clampIndex(index, slugs.length)];
      if (slug === undefined) return;
      window.history.replaceState(window.history.state, "", `#${slug}`);
      window.dispatchEvent(new Event(ANCHOR_EVENT));
    },
    [slugs],
  );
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

/** A list item of the timeline, hidden when another entry is selected. */
export function ExperienceItem({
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

/** A rail link: an anchor, which selects its entry on desktop. */
export function ExperienceRailLink({
  slug,
  className,
  children,
}: {
  slug: string;
  className?: string;
  children: ReactNode;
}) {
  const { slugs, enhanced, current, select } = useExplorer();
  const index = slugs.indexOf(slug);
  const selected = enhanced && index === current;
  const link = useRef<HTMLAnchorElement>(null);

  // Keep the selected entry visible inside the rail, which scrolls on its
  // own; the page itself does not move.
  useEffect(() => {
    const item = link.current;
    const rail = item?.closest("nav");
    if (!selected || !item || !rail) return;
    const box = item.getBoundingClientRect();
    const top = box.top - rail.getBoundingClientRect().top + rail.scrollTop;
    const bottom = top + box.height;
    if (top < rail.scrollTop) rail.scrollTop = top;
    else if (bottom > rail.scrollTop + rail.clientHeight) {
      rail.scrollTop = bottom - rail.clientHeight;
    }
  }, [selected]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!enhanced || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    select(index);
  };
  return (
    <a
      href={`#${slug}`}
      className={className}
      ref={link}
      aria-current={selected ? "true" : undefined}
      onClick={onClick}
    >
      {children}
    </a>
  );
}

/** Counter and arrows of the panel; only in the enhanced layout. */
export function ExperienceControls() {
  const t = useTranslations("ExperiencePage");
  const { slugs, enhanced, current, select } = useExplorer();
  if (!enhanced) return null;
  const first = current === 0;
  const last = current === slugs.length - 1;
  // aria-disabled rather than disabled: the focused arrow keeps the focus
  // when it reaches the end of the timeline.
  return (
    <div className={styles.controls}>
      <span className={styles.counter}>
        {formatCounter(current, slugs.length)}
      </span>
      <button
        type="button"
        className={styles.arrow}
        aria-label={t("previous")}
        aria-disabled={first}
        onClick={() => {
          if (!first) select(current - 1);
        }}
      >
        ←
      </button>
      <button
        type="button"
        className={styles.arrow}
        aria-label={t("next")}
        aria-disabled={last}
        onClick={() => {
          if (!last) select(current + 1);
        }}
      >
        →
      </button>
    </div>
  );
}

"use client";

import {
  createContext,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  keepInView,
  replaceAnchor,
  type Layout,
  useLayout,
  usePanelHash,
} from "./use-anchor-panel";
import { EntryArea } from "./entry-area";
import type { EntryScroller } from "./entry-scroller";
import { PhoneStripLink } from "./phone-cards";
import { RailPill } from "./rail-pill";
import { clampIndex, indexFromHash } from "@/lib/panel-nav";

/** Read aloud: the name of the cards. */
export type ExplorerLabels = { cards: string };

type Explorer = {
  labels: ExplorerLabels;
  slugs: readonly string[];
  layout: Layout;
  /** True once hydrated on a desktop viewport. */
  enhanced: boolean;
  current: number;
  /** Picks the entry a scroll or a swipe reached. */
  pick: (index: number) => void;
  /** Picks an entry and goes to its top. */
  select: (index: number) => void;
  /** The block of a desktop. */
  scroller: RefObject<EntryScroller | null>;
};

const ExplorerContext = createContext<Explorer | null>(null);

function useExplorer(): Explorer {
  const explorer = useContext(ExplorerContext);
  if (!explorer) throw new Error("Used outside <ExplorerRoot>");
  return explorer;
}

const NO_ALIASES = {};

/**
 * Experience and Talks: links the server-rendered list to its menu, a rail
 * beside a block to scroll on a desktop, a strip above cards to swipe on a
 * phone. The URL's anchor is the selection.
 */
export function ExplorerRoot({
  slugs,
  aliases = NO_ALIASES,
  labels,
  className,
  children,
}: {
  /** Entry anchors, in rail order. */
  slugs: string[];
  /** Other anchors, and the entry each one opens. */
  aliases?: Readonly<Record<string, string>>;
  labels: ExplorerLabels;
  className?: string;
  children: ReactNode;
}) {
  const layout = useLayout();
  const enhanced = layout === "desktop";
  const anchors = useMemo(
    () => [...slugs, ...Object.keys(aliases)],
    [slugs, aliases],
  );
  const hash = usePanelHash(anchors);
  const current = indexFromHash(hash, slugs, aliases);
  const root = useRef<HTMLDivElement>(null);

  // The browser jumped to the anchored entry, and may have moved the page;
  // the entry shows in its own scroll area, with the page at its top.
  useEffect(() => {
    if (layout !== "static" && window.location.hash !== "") {
      root.current?.scrollIntoView({ block: "start" });
    }
  }, [layout]);

  const scroller = useRef<EntryScroller>(null);
  const pick = useCallback(
    (index: number) => {
      const slug = slugs[clampIndex(index, slugs.length)];
      if (slug === undefined) return;
      replaceAnchor(slug);
    },
    [slugs],
  );
  const select = useCallback(
    (index: number) => {
      pick(index);
      scroller.current?.bring(clampIndex(index, slugs.length));
    },
    [pick, slugs],
  );
  const value = useMemo(
    () => ({
      labels,
      slugs,
      layout,
      enhanced,
      current,
      pick,
      select,
      scroller,
    }),
    [labels, slugs, layout, enhanced, current, pick, select],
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

/** An entry of the list, marked when selected on a desktop. */
export function ExplorerItem({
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
      data-current={
        enhanced && slugs.indexOf(slug) === current ? "" : undefined
      }
    >
      {children}
    </li>
  );
}

/** The rail's links and the pill under the selected one. */
export function ExplorerRailPill({ children }: { children: ReactNode }) {
  const { enhanced, current } = useExplorer();
  return <RailPill current={enhanced ? current : null}>{children}</RailPill>;
}

/** A rail link: an anchor, which selects its entry on desktop. */
export function ExplorerRailLink({
  slug,
  className,
  children,
}: {
  slug: string;
  className?: string;
  children: ReactNode;
}) {
  const { slugs, enhanced, current, select, scroller } = useExplorer();
  const index = slugs.indexOf(slug);
  const selected = enhanced && index === current;
  const link = useRef<HTMLAnchorElement>(null);
  const isPlaced = useRef(false);

  // Open the group of the selected entry if it is folded, and keep the entry
  // visible inside the rail, which scrolls on its own; the page does not move.
  useEffect(() => {
    const item = link.current;
    const rail = item?.closest("nav");
    if (!enhanced || !item || !rail) return;
    const isArrival = !isPlaced.current;
    isPlaced.current = true;
    if (!selected) return;
    const group = item.closest("details");
    if (group) group.open = true;
    // The entry of the URL is there from the start; the next ones glide.
    keepInView(item, rail, isArrival ? "instant" : "smooth");
  }, [enhanced, selected]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!enhanced || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    select(index);
    // Enter on the link, not a mouse nor the pill (which clicks by script):
    // as with any anchor, the keyboard goes on from the entry.
    if (event.detail === 0 && event.isTrusted) scroller.current?.focus(index);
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

/** The logos of a phone's strip and the ring around the current one. */
export function ExplorerStripPill({ children }: { children: ReactNode }) {
  const { layout, current } = useExplorer();
  return (
    <RailPill axis="x" current={layout === "phone" ? current : null}>
      {children}
    </RailPill>
  );
}

/** A logo of the strip: an anchor, which brings its card on a phone. */
export function ExplorerStripLink({
  slug,
  children,
}: {
  slug: string;
  children: ReactNode;
}) {
  const { slugs, layout, current, select } = useExplorer();
  const index = slugs.indexOf(slug);
  return (
    <PhoneStripLink
      slug={slug}
      phone={layout === "phone"}
      selected={index === current}
      onSelect={() => select(index)}
    >
      {children}
    </PhoneStripLink>
  );
}

/** The entries: the block a desktop scrolls, or the cards a phone swipes. */
export function ExplorerCards({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { labels, layout, current, pick, scroller } = useExplorer();
  return (
    <EntryArea
      layout={layout}
      current={current}
      label={labels.cards}
      onPick={pick}
      scrollerRef={scroller}
      className={className}
    >
      {children}
    </EntryArea>
  );
}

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
} from "react";
import {
  keepInView,
  replaceAnchor,
  type Layout,
  useLayout,
  usePanelHash,
} from "./use-anchor-panel";
import { PanelControls } from "./panel-controls";
import { PhoneCards, PhoneStripLink } from "./phone-cards";
import { RailPill } from "./rail-pill";
import { clampIndex, indexFromHash } from "@/lib/panel-nav";

/** Read aloud: the names of the cards and of the arrows. */
export type ExplorerLabels = { cards: string; previous: string; next: string };

type Explorer = {
  labels: ExplorerLabels;
  slugs: readonly string[];
  layout: Layout;
  /** True once hydrated on a desktop viewport. */
  enhanced: boolean;
  current: number;
  select: (index: number) => void;
};

const ExplorerContext = createContext<Explorer | null>(null);

function useExplorer(): Explorer {
  const explorer = useContext(ExplorerContext);
  if (!explorer) throw new Error("Used outside <ExplorerRoot>");
  return explorer;
}

const NO_ALIASES = {};

/**
 * Experience and Talks: turns the server-rendered list into the mockup's rail
 * + single panel on desktop, or into cards to swipe on a phone. Before hydration and without
 * JavaScript, every entry stays visible. The URL's anchor is the selection.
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

  // The browser jumped to the anchored entry of the full list; once that
  // entry is the panel or the card, bring it back to the top of the page.
  useEffect(() => {
    if (layout !== "static" && window.location.hash !== "") {
      root.current?.scrollIntoView({ block: "start" });
    }
  }, [layout]);

  const select = useCallback(
    (index: number) => {
      const slug = slugs[clampIndex(index, slugs.length)];
      if (slug === undefined) return;
      replaceAnchor(slug);
    },
    [slugs],
  );
  const value = useMemo(
    () => ({ labels, slugs, layout, enhanced, current, select }),
    [labels, slugs, layout, enhanced, current, select],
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

/** An entry of the list, hidden when another entry is selected. */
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
      hidden={enhanced && slugs.indexOf(slug) !== current}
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
  const { slugs, enhanced, current, select } = useExplorer();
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

/** The entries: the panel of a desktop, or the cards a phone swipes. */
export function ExplorerCards({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { labels, layout, current, select } = useExplorer();
  return (
    <PhoneCards
      phone={layout === "phone"}
      current={current}
      label={labels.cards}
      onPick={select}
      className={className}
    >
      {children}
    </PhoneCards>
  );
}

/** Counter and arrows on the band of a computer; the page hides them on a tablet. */
export function ExplorerControls() {
  const { labels, slugs, layout, current, select } = useExplorer();
  if (layout !== "desktop") return null;
  return (
    <PanelControls
      index={current}
      length={slugs.length}
      previousLabel={labels.previous}
      nextLabel={labels.next}
      onStep={(step) => select(current + step)}
    />
  );
}

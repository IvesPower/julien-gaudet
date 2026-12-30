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
import { useTranslations } from "next-intl";
import {
  keepInView,
  replaceAnchor,
  type Layout,
  useLayout,
  usePanelHash,
} from "@/components/ui/use-anchor-panel";
import { PanelControls } from "@/components/ui/panel-controls";
import { PhoneCards, PhoneStripLink } from "@/components/ui/phone-cards";
import { RailPill } from "@/components/ui/rail-pill";
import { clampIndex, indexFromHash } from "@/lib/panel-nav";

type Explorer = {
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
  if (!explorer) throw new Error("Used outside <ExperienceExplorer>");
  return explorer;
}

/**
 * Turns the server-rendered timeline into the mockup's rail + single panel
 * on desktop, or into cards to swipe on a phone. Before hydration and without
 * JavaScript, every entry stays visible. The URL's anchor is the selection.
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
  const layout = useLayout();
  const enhanced = layout === "desktop";
  const hash = usePanelHash(slugs);
  const current = indexFromHash(hash, slugs);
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
    () => ({ slugs, layout, enhanced, current, select }),
    [slugs, layout, enhanced, current, select],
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

/** The rail's links and the pill under the selected one. */
export function ExperienceRailPill({ children }: { children: ReactNode }) {
  const { enhanced, current } = useExplorer();
  return <RailPill current={enhanced ? current : null}>{children}</RailPill>;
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

  // Open the group of the selected entry if it is folded, and keep the entry
  // visible inside the rail, which scrolls on its own; the page does not move.
  useEffect(() => {
    const item = link.current;
    const rail = item?.closest("nav");
    if (!selected || !item || !rail) return;
    const group = item.closest("details");
    if (group) group.open = true;
    keepInView(item, rail);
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

/** The logos of a phone's strip and the ring around the current one. */
export function ExperienceStripPill({ children }: { children: ReactNode }) {
  const { layout, current } = useExplorer();
  return (
    <RailPill axis="x" current={layout === "phone" ? current : null}>
      {children}
    </RailPill>
  );
}

/** A logo of the strip: an anchor, which brings its card on a phone. */
export function ExperienceStripLink({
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
export function ExperienceCards({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslations("ExperiencePage");
  const { layout, current, select } = useExplorer();
  return (
    <PhoneCards
      phone={layout === "phone"}
      current={current}
      label={t("cards")}
      onPick={select}
      className={className}
    >
      {children}
    </PhoneCards>
  );
}

/** Counter and arrows: on the band of a desktop, above a phone's cards. */
export function ExperienceControls({ tone }: { tone: "band" | "page" }) {
  const t = useTranslations("ExperiencePage");
  const { slugs, layout, current, select } = useExplorer();
  if (layout !== (tone === "band" ? "desktop" : "phone")) return null;
  return (
    <PanelControls
      index={current}
      length={slugs.length}
      previousLabel={t("previous")}
      nextLabel={t("next")}
      onStep={(step) => select(current + step)}
      tone={tone}
    />
  );
}

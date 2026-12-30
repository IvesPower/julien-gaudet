"use client";

import {
  createContext,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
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
import { clampIndex } from "@/lib/panel-nav";
import { allSlugs, selectionFromHash, type TalkAnchors } from "@/lib/talks-nav";

type Explorer = {
  talks: readonly TalkAnchors[];
  layout: Layout;
  /** True once hydrated on a desktop viewport. */
  enhanced: boolean;
  talk: number;
  session: number;
  selectTalk: (talk: number) => void;
  selectSession: (talk: number, session: number) => void;
};

const ExplorerContext = createContext<Explorer | null>(null);

function useExplorer(): Explorer {
  const explorer = useContext(ExplorerContext);
  if (!explorer) throw new Error("Used outside <TalksExplorer>");
  return explorer;
}

/** True once hydrated: a talk then shows one session, and one photo. */
export function useSingleSession(): boolean {
  return useExplorer().layout !== "static";
}

/** The session a talk shows: the one chosen, else its featured one. */
function useShownSession(talkIndex: number): number {
  const { talks, talk, session } = useExplorer();
  return talkIndex === talk ? session : (talks[talkIndex]?.featured ?? 0);
}

/** A plain click: a modified one keeps the browser's own behaviour. */
const plainClick = (event: MouseEvent) =>
  !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * Turns the server-rendered talks into the mockup's rail + single panel on
 * desktop, or into cards to swipe on a phone. Before hydration and without
 * JavaScript, every talk and every session stays visible.
 */
export function TalksExplorer({
  talks,
  className,
  children,
}: {
  /** Talks in rail order, with their session anchors. */
  talks: TalkAnchors[];
  className?: string;
  children: ReactNode;
}) {
  const layout = useLayout();
  const enhanced = layout === "desktop";
  const slugs = useMemo(() => allSlugs(talks), [talks]);
  const hash = usePanelHash(slugs);
  const { talk, session } = selectionFromHash(hash, talks);
  const root = useRef<HTMLDivElement>(null);

  // The browser jumped to the anchored session of the full list; once that
  // session is the panel or the card, bring it back to the top of the page.
  useEffect(() => {
    if (layout !== "static" && window.location.hash !== "") {
      root.current?.scrollIntoView({ block: "start" });
    }
  }, [layout]);

  const selectTalk = useCallback(
    (index: number) => {
      const anchors = talks[clampIndex(index, talks.length)];
      if (anchors) replaceAnchor(anchors.slug);
    },
    [talks],
  );
  const selectSession = useCallback(
    (talkIndex: number, sessionIndex: number) => {
      const slug = talks[talkIndex]?.sessions[sessionIndex];
      if (slug !== undefined) replaceAnchor(slug);
    },
    [talks],
  );
  const value = useMemo(
    () => ({
      talks,
      layout,
      enhanced,
      talk,
      session,
      selectTalk,
      selectSession,
    }),
    [talks, layout, enhanced, talk, session, selectTalk, selectSession],
  );

  return (
    <ExplorerContext value={value}>
      <div
        ref={root}
        className={className}
        data-enhanced={enhanced ? "" : undefined}
        data-single={layout === "static" ? undefined : ""}
      >
        {children}
      </div>
    </ExplorerContext>
  );
}

/** A talk of the list, hidden when another talk is selected. */
export function TalkItem({
  index,
  className,
  children,
}: {
  index: number;
  className?: string;
  children: ReactNode;
}) {
  const { enhanced, talk } = useExplorer();
  return (
    <li className={className} hidden={enhanced && index !== talk}>
      {children}
    </li>
  );
}

/** The rail's links and the pill under the selected one. */
export function TalkRailPill({ children }: { children: ReactNode }) {
  const { enhanced, talk } = useExplorer();
  return <RailPill current={enhanced ? talk : null}>{children}</RailPill>;
}

/** A rail link: the talk anchor, which selects the talk on desktop. */
export function TalkRailLink({
  index,
  className,
  children,
}: {
  index: number;
  className?: string;
  children: ReactNode;
}) {
  const { talks, enhanced, talk, selectTalk } = useExplorer();
  const selected = enhanced && index === talk;
  const link = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const item = link.current;
    const rail = item?.closest("nav");
    if (selected && item && rail) keepInView(item, rail);
  }, [selected]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!enhanced || !plainClick(event)) return;
    event.preventDefault();
    selectTalk(index);
  };
  return (
    <a
      href={`#${talks[index]?.slug ?? ""}`}
      className={className}
      ref={link}
      aria-current={selected ? "true" : undefined}
      onClick={onClick}
    >
      {children}
    </a>
  );
}

/** A session of a talk, hidden when another session is shown. */
export function SessionItem({
  talk: talkIndex,
  session: sessionIndex,
  className,
  children,
}: {
  talk: number;
  session: number;
  className?: string;
  children: ReactNode;
}) {
  const { talks } = useExplorer();
  const single = useSingleSession();
  const shown = useShownSession(talkIndex) === sessionIndex;
  return (
    <li
      id={talks[talkIndex]?.sessions[sessionIndex]}
      className={className}
      hidden={single && !shown}
    >
      {children}
    </li>
  );
}

/** A session chip of the panel: the session anchor, which selects it. */
export function SessionChip({
  talk: talkIndex,
  session: sessionIndex,
  className,
  children,
}: {
  talk: number;
  session: number;
  className?: string;
  children: ReactNode;
}) {
  const { talks, selectSession } = useExplorer();
  const single = useSingleSession();
  const current = useShownSession(talkIndex) === sessionIndex;
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!single || !plainClick(event)) return;
    event.preventDefault();
    selectSession(talkIndex, sessionIndex);
  };
  return (
    <a
      href={`#${talks[talkIndex]?.sessions[sessionIndex] ?? ""}`}
      className={className}
      aria-current={current ? "true" : undefined}
      onClick={onClick}
    >
      {children}
    </a>
  );
}

/** The logos of a phone's strip and the ring around the current one. */
export function TalkStripPill({ children }: { children: ReactNode }) {
  const { layout, talk } = useExplorer();
  return (
    <RailPill axis="x" current={layout === "phone" ? talk : null}>
      {children}
    </RailPill>
  );
}

/** A logo of the strip: the talk anchor, which brings its card on a phone. */
export function TalkStripLink({
  slug,
  children,
}: {
  slug: string;
  children: ReactNode;
}) {
  const { talks, layout, talk, selectTalk } = useExplorer();
  const index = talks.findIndex((anchors) => anchors.slug === slug);
  return (
    <PhoneStripLink
      slug={slug}
      phone={layout === "phone"}
      selected={index === talk}
      onSelect={() => selectTalk(index)}
    >
      {children}
    </PhoneStripLink>
  );
}

/** The talks: the panel of a desktop, or the cards a phone swipes. */
export function TalkCards({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslations("TalksPage");
  const { layout, talk, selectTalk } = useExplorer();
  return (
    <PhoneCards
      phone={layout === "phone"}
      current={talk}
      label={t("cards")}
      onPick={selectTalk}
      className={className}
    >
      {children}
    </PhoneCards>
  );
}

/** Counter and arrows: on the band of a desktop, above a phone's cards. */
export function TalkControls({ tone }: { tone: "band" | "page" }) {
  const t = useTranslations("TalksPage");
  const { talks, layout, talk, selectTalk } = useExplorer();
  if (layout !== (tone === "band" ? "desktop" : "phone")) return null;
  return (
    <PanelControls
      index={talk}
      length={talks.length}
      previousLabel={t("previous")}
      nextLabel={t("next")}
      onStep={(step) => selectTalk(talk + step)}
      tone={tone}
    />
  );
}

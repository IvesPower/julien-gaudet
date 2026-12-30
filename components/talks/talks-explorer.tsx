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
  useDesktop,
  usePanelHash,
} from "@/components/ui/use-anchor-panel";
import { RailPill } from "@/components/ui/rail-pill";
import { clampIndex, formatCounter } from "@/lib/panel-nav";
import { allSlugs, selectionFromHash, type TalkAnchors } from "@/lib/talks-nav";
import styles from "./talks-explorer.module.css";

type Explorer = {
  talks: readonly TalkAnchors[];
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

/** True in the rail + single panel layout (desktop, hydrated). */
export function useTalksEnhanced(): boolean {
  return useExplorer().enhanced;
}

/** A plain click: a modified one keeps the browser's own behaviour. */
const plainClick = (event: MouseEvent) =>
  !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * Turns the server-rendered talks into the mockup's rail + single panel on
 * desktop. Before hydration, without JavaScript or on a phone, every talk
 * and every session stays visible.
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
  const enhanced = useDesktop();
  const slugs = useMemo(() => allSlugs(talks), [talks]);
  const hash = usePanelHash(slugs);
  const { talk, session } = selectionFromHash(hash, talks);
  const root = useRef<HTMLDivElement>(null);

  // The browser jumped to the anchored session of the full list; once that
  // session is the panel, bring the panel back to the top of the page.
  useEffect(() => {
    if (enhanced && window.location.hash !== "") {
      root.current?.scrollIntoView({ block: "start" });
    }
  }, [enhanced]);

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
    () => ({ talks, enhanced, talk, session, selectTalk, selectSession }),
    [talks, enhanced, talk, session, selectTalk, selectSession],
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
  const { talks, enhanced, talk, session } = useExplorer();
  const shown = talkIndex === talk && sessionIndex === session;
  return (
    <li
      id={talks[talkIndex]?.sessions[sessionIndex]}
      className={className}
      hidden={enhanced && !shown}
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
  const { talks, enhanced, talk, session, selectSession } = useExplorer();
  const current = talkIndex === talk && sessionIndex === session;
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!enhanced || !plainClick(event)) return;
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

/** Counter and arrows of the panel; only in the enhanced layout. */
export function TalkControls() {
  const t = useTranslations("TalksPage");
  const { talks, enhanced, talk, selectTalk } = useExplorer();
  if (!enhanced) return null;
  const first = talk === 0;
  const last = talk === talks.length - 1;
  // aria-disabled rather than disabled: the focused arrow keeps the focus
  // when it reaches the end of the list.
  return (
    <div className={styles.controls}>
      <span className={styles.counter}>
        {formatCounter(talk, talks.length)}
      </span>
      <button
        type="button"
        className={styles.arrow}
        aria-label={t("previous")}
        aria-disabled={first}
        onClick={() => {
          if (!first) selectTalk(talk - 1);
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
          if (!last) selectTalk(talk + 1);
        }}
      >
        →
      </button>
    </div>
  );
}

"use client";

import Image from "next/image";
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useMemo,
  useRef,
} from "react";
import { flushSync } from "react-dom";
import { replaceAnchor, usePanelHash } from "@/components/ui/use-anchor-panel";
import { useHydrated } from "@/components/ui/use-hydrated";
import { indexFromHash } from "@/lib/panel-nav";
import { tabFromHash, tabTarget, yearOfAnchor } from "@/lib/reco-tabs";
import styles from "./fan-tabs.module.css";
import { comeIn } from "./panel-motion";
import { OpenedByTab } from "./period-explorer";

/** A poster of a fan; without a cover, its title on a dark card. */
export type FanPoster = { title: string; src?: string };

/** A month or a year of a tab: its anchor, its name and its first posters. */
export type FanPeriod = { id: string; label: string; posters: FanPoster[] };

export type FanTab = {
  name: string;
  /** Newest first, never empty. */
  periods: FanPeriod[];
  content: ReactNode;
};

/** The first poster stands in front, in the middle; the others at its sides. */
const PLACES = [
  { id: "front", tilt: 0 },
  { id: "left", tilt: -1 },
  { id: "right", tilt: 1 },
];

const idsOf = ({ periods }: FanTab) => periods.map(({ id }) => id);

function Fan({ posters }: { posters: FanPoster[] }) {
  return (
    <span className={styles.fan} aria-hidden="true">
      {PLACES.flatMap(({ id, tilt }, index) => {
        const poster = posters[index];
        if (!poster) return [];
        const style: CSSProperties & Record<"--tilt", number> = {
          "--tilt": tilt,
        };
        return [
          <span key={id} className={styles.poster} style={style}>
            {poster.src ? (
              <Image src={poster.src} alt="" fill sizes="120px" quality={90} />
            ) : (
              <span className={styles.title}>{poster.title}</span>
            )}
          </span>,
        ];
      }).toReversed()}
    </span>
  );
}

/**
 * The parts of Recommendations, one at a time, each opened by a fan of its
 * first three posters: in a column on the left of a wide screen, in a row above
 * the part otherwise. The URL anchor holds the choice, as for the wheels.
 * Before hydration or without JavaScript, the fans are links to parts that all
 * stay on the page.
 */
export function FanTabs({
  label,
  tabs,
  children,
}: {
  label: string;
  tabs: FanTab[];
  /** What closes every part. */
  children?: ReactNode;
}) {
  const enhanced = useHydrated();
  const anchors = useMemo(() => tabs.map(idsOf), [tabs]);
  const every = useMemo(() => anchors.flat(), [anchors]);
  const yearly = useMemo(
    () => every.filter((id) => yearOfAnchor(id) !== undefined),
    [every],
  );
  const monthly = useMemo(
    () => every.filter((id) => yearOfAnchor(id) === undefined),
    [every],
  );
  const current = tabFromHash(usePanelHash(every), anchors);
  // Each kind of tab reopens where it was left; the two yearly ones share it.
  const year = yearOfAnchor(usePanelHash(yearly));
  const month = monthly[indexFromHash(usePanelHash(monthly), monthly)];

  const panels = useRef<HTMLDivElement>(null);
  const openedByTab = useRef(false);

  const open = (event: MouseEvent, index: number, target: string) => {
    // A new tab or window of the browser follows the link as usual.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    if (index === current) return;
    // The new part has to be on the page before it comes in.
    openedByTab.current = true;
    flushSync(() => replaceAnchor(target));
    openedByTab.current = false;
    const part = panels.current;
    if (!part) return;
    // Beside the list, the fans follow the scroll: a new part still opens at its
    // top. Above it, on a phone, the page does not move.
    if (part.getBoundingClientRect().top < 0) part.scrollIntoView();
    comeIn(part, 1);
  };

  return (
    <div className={tabs.length > 1 ? styles.layout : undefined}>
      {tabs.length > 1 && (
        <nav aria-label={label} className={styles.nav}>
          <ul className={styles.tabs}>
            {tabs.map(({ name, periods }, index) => {
              const ids = anchors[index] ?? [];
              const target =
                month !== undefined && ids.includes(month)
                  ? month
                  : tabTarget(ids, year);
              const period = periods.find(({ id }) => id === target);
              if (!period) return null;
              return (
                <li key={name}>
                  <a
                    href={`#${period.id}`}
                    className={styles.tab}
                    data-open={index === current ? "" : undefined}
                    aria-current={
                      enhanced && index === current ? "true" : undefined
                    }
                    onClick={(event) => open(event, index, period.id)}
                  >
                    <Fan posters={period.posters} />
                    <span className={styles.name}>{name}</span>{" "}
                    <span className={styles.period}>{period.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      <div ref={panels} className={styles.panels}>
        {tabs.map(
          ({ name, content }, index) =>
            // Out of the page rather than hidden: a wheel has to be on screen
            // to be measured when its tab opens.
            (!enhanced || index === current) && (
              <div key={name} className={styles.panel}>
                <OpenedByTab value={openedByTab}>{content}</OpenedByTab>
              </div>
            ),
        )}
        {children}
      </div>
    </div>
  );
}

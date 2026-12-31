"use client";

import {
  type ReactNode,
  type RefObject,
  useEffectEvent,
  useLayoutEffect,
  useRef,
} from "react";
import { type CardScroller, createCardScroller } from "./card-scroller";
import { createEntryScroller, type EntryScroller } from "./entry-scroller";
import type { Layout } from "./use-anchor-panel";
import styles from "./phone-cards.module.css";

/**
 * The entries of a page: a block to scroll on a desktop, cards to swipe one
 * at a time on a phone.
 */
export function EntryArea({
  layout,
  current,
  label,
  onPick,
  scrollerRef,
  className,
  children,
}: {
  layout: Layout;
  current: number;
  /** Name of the scroll area. */
  label: string;
  /** The entry a scroll or a swipe reached. */
  onPick: (index: number) => void;
  /** Filled on a desktop, for the links of the rail. */
  scrollerRef: RefObject<EntryScroller | null>;
  className?: string;
  children: ReactNode;
}) {
  const area = useRef<HTMLDivElement>(null);
  const shown = useRef<CardScroller | EntryScroller>(undefined);
  const pick = useEffectEvent(onPick);

  // Layout effects: the entry is in place before the first paint.
  useLayoutEffect(() => {
    if (layout === "static" || !area.current) return undefined;
    const onReach = (index: number) => pick(index);
    if (layout === "phone") {
      shown.current = createCardScroller(area.current, onReach);
    } else {
      scrollerRef.current = createEntryScroller(area.current, onReach);
      shown.current = scrollerRef.current;
    }
    return () => {
      shown.current?.destroy();
      shown.current = undefined;
      scrollerRef.current = null;
    };
  }, [layout, scrollerRef]);
  useLayoutEffect(() => {
    if (layout !== "static") shown.current?.show(current);
  }, [layout, current]);

  // Focusable, so a keyboard can scroll the entries.
  return (
    <div
      ref={area}
      className={`${styles.cards} ${className ?? ""}`}
      {...(layout !== "static" && {
        role: "group",
        tabIndex: 0,
        "aria-label": label,
      })}
    >
      {children}
    </div>
  );
}

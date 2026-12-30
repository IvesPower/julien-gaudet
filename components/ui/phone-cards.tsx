"use client";

import {
  type MouseEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
} from "react";
import { type CardScroller, createCardScroller } from "./card-scroller";
import styles from "./phone-cards.module.css";

/** The entries of a page: on a phone, cards to swipe one at a time. */
export function PhoneCards({
  phone,
  current,
  label,
  onPick,
  className,
  children,
}: {
  /** True once hydrated on a phone. */
  phone: boolean;
  current: number;
  /** Name of the scroll area. */
  label: string;
  onPick: (index: number) => void;
  className?: string;
  children: ReactNode;
}) {
  const area = useRef<HTMLDivElement>(null);
  const scroller = useRef<CardScroller>(undefined);
  const pick = useEffectEvent(onPick);

  // Layout effects: the card is in place before the first paint.
  useLayoutEffect(() => {
    if (!phone || !area.current) return undefined;
    const created = createCardScroller(area.current, (index) => pick(index));
    scroller.current = created;
    return () => {
      created.destroy();
      scroller.current = undefined;
    };
  }, [phone]);
  useLayoutEffect(() => {
    if (phone) scroller.current?.show(current);
  }, [phone, current]);

  // Focusable on a phone, so a keyboard can scroll the cards.
  return (
    <div
      ref={area}
      className={`${styles.cards} ${className ?? ""}`}
      {...(phone && { role: "group", tabIndex: 0, "aria-label": label })}
    >
      {children}
    </div>
  );
}

/** A logo of the strip: an anchor, which brings its card on a phone. */
export function PhoneStripLink({
  slug,
  phone,
  selected,
  onSelect,
  children,
}: {
  slug: string;
  phone: boolean;
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  const link = useRef<HTMLAnchorElement>(null);
  const isCurrent = phone && selected;

  // Center the current logo in the strip; the page itself does not move.
  useEffect(() => {
    const item = link.current;
    const strip = item?.closest("nav");
    if (!isCurrent || !item || !strip) return;
    const box = item.getBoundingClientRect();
    const area = strip.getBoundingClientRect();
    const center = box.left + box.width / 2 - (area.left + area.width / 2);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.scrollBy({ left: center, behavior: still ? "instant" : "smooth" });
  }, [isCurrent]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!phone) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onSelect();
  };
  return (
    <a
      href={`#${slug}`}
      className={styles.link}
      ref={link}
      aria-current={isCurrent ? "true" : undefined}
      onClick={onClick}
    >
      {children}
    </a>
  );
}

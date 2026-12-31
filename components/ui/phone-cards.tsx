"use client";

import { type MouseEvent, type ReactNode, useEffect, useRef } from "react";
import styles from "./phone-cards.module.css";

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

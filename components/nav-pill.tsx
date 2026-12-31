"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";
import { createSlidePill, type SlidePill } from "@/components/ui/slide-pill";
import { usePathname } from "@/i18n/navigation";
import styles from "./site-header.module.css";

/**
 * The sections of the bar, with a pill under the current one. The pill slides
 * to the section chosen and can be dragged to another; releasing it opens the
 * page. Without JavaScript the current link has the pill's rust itself.
 */
export function NavPill({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const track = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const controller = useRef<SlidePill>(undefined);

  // Layout effects: the pill replaces the link's rust before the first paint.
  useLayoutEffect(() => {
    if (!track.current || !pill.current) return undefined;
    const created = createSlidePill(track.current, pill.current, {
      axis: "x",
    });
    controller.current = created;
    return () => created.destroy();
  }, []);
  useLayoutEffect(() => {
    controller.current?.sync(pathname);
  }, [pathname]);

  return (
    <div ref={track} className={styles.track} data-nav-track="">
      <div
        ref={pill}
        className={styles.pill}
        data-nav-pill=""
        aria-hidden="true"
      >
        <div className={styles.fill} />
      </div>
      {children}
    </div>
  );
}

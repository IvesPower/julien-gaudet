"use client";

import { useMemo, useSyncExternalStore } from "react";
import { keepEntryHash } from "@/lib/panel-nav";

/** Wider than the mockup's phone breakpoint: the rail + panel layout. */
const DESKTOP = "(min-width: 761px)";
/** Fired after the anchor is changed with history.replaceState. */
const ANCHOR_EVENT = "panel-anchor";

function subscribeDesktop(onChange: () => void) {
  const query = window.matchMedia(DESKTOP);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener(ANCHOR_EVENT, onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener(ANCHOR_EVENT, onChange);
  };
}

/**
 * Reads the last anchor that named an entry: other anchors of the page
 * (the skip link's `#main`) keep the selection.
 */
function entryHashReader(slugs: readonly string[]): () => string {
  let last = "";
  return () => {
    last = keepEntryHash(window.location.hash, last, slugs);
    return last;
  };
}

/** True once hydrated on a desktop viewport; false on the server. */
export function useDesktop(): boolean {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
}

/** The last URL anchor that named one of `slugs` ("" on the server). */
export function usePanelHash(slugs: readonly string[]): string {
  const read = useMemo(() => entryHashReader(slugs), [slugs]);
  return useSyncExternalStore(subscribeHash, read, () => "");
}

/** Points the URL at `slug` without scrolling nor adding a history entry. */
export function replaceAnchor(slug: string): void {
  window.history.replaceState(window.history.state, "", `#${slug}`);
  window.dispatchEvent(new Event(ANCHOR_EVENT));
}

/**
 * Scrolls `container` (a rail with its own scroll area) just enough to show
 * `item`; the page itself does not move.
 */
export function keepInView(item: HTMLElement, container: HTMLElement): void {
  const box = item.getBoundingClientRect();
  const top =
    box.top - container.getBoundingClientRect().top + container.scrollTop;
  const bottom = top + box.height;
  if (top < container.scrollTop) container.scrollTop = top;
  else if (bottom > container.scrollTop + container.clientHeight) {
    container.scrollTop = bottom - container.clientHeight;
  }
}

import { clampIndex } from "./panel-nav";

/** The row in the middle of a wheel scrolled by `scrollTop` pixels. */
export function wheelIndex(
  scrollTop: number,
  rowHeight: number,
  length: number,
): number {
  if (rowHeight <= 0) return 0;
  return clampIndex(Math.round(scrollTop / rowHeight), length);
}

/** The row a key leads to; undefined when the wheel ignores the key. */
export function wheelKeyTarget(
  key: string,
  index: number,
  length: number,
): number | undefined {
  switch (key) {
    case "ArrowDown":
      return clampIndex(index + 1, length);
    case "ArrowUp":
      return clampIndex(index - 1, length);
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return undefined;
  }
}

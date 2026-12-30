/** The geometry of the home page's poster stack, for any place between two posters. */

// Scale of a poster by its distance to the centre, and the resulting offsets
// (in poster widths) so that neighbours touch and overlap: from the mockup.
const SCALES = [1, 0.8, 0.66, 0.56, 0.5, 0.45];
const OFFSETS = SCALES.map((_, distance) => {
  let offset = 0;
  for (let k = 1; k <= distance; k++) {
    offset += ((SCALES[k - 1] ?? 0) + (SCALES[k] ?? 0)) / 2;
  }
  return offset;
});
/** Posters further than this from the centre are hidden at rest. */
export const VISIBLE = 2;
/** Poster widths between the centre and the next poster. */
export const STEP = OFFSETS[1] ?? 1;

/** Signed distance of `slot` to the place `current` on a ring. */
export function ringDistance(
  slot: number,
  current: number,
  size: number,
): number {
  const d = (((slot - current) % size) + size) % size;
  return d > size / 2 ? d - size : d;
}

/** Value of `list` at a fractional index; the last one past the end. */
function between(list: readonly number[], index: number): number {
  const last = list.at(-1) ?? 0;
  const low = Math.floor(index);
  const from = list[low] ?? last;
  return from + ((list[low + 1] ?? last) - from) * (index - low);
}

export type Placement = {
  /** From the centre, in poster widths. */
  offset: number;
  scale: number;
  opacity: number;
  /** 0 for the centre poster, 1 for a neighbour: how dimmed it is. */
  shade: number;
  zIndex: number;
};

/** How a poster looks at `distance` posters from the centre, whole or not. */
export function placePoster(distance: number): Placement {
  const far = Math.abs(distance);
  return {
    offset: Math.sign(distance) * between(OFFSETS, far),
    scale: between(SCALES, far),
    opacity: Math.min(1, Math.max(0, VISIBLE + 1 - far)),
    shade: Math.min(1, far),
    zIndex: Math.round(100 - far * 10),
  };
}

/** How much dot `index` of `count` is the current one, from 0 to 1. */
export function dotShare(
  index: number,
  position: number,
  count: number,
): number {
  return Math.max(0, 1 - Math.abs(ringDistance(index, position, count)));
}

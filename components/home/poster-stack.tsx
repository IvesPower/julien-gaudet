"use client";

import {
  type PointerEvent,
  type ReactNode,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useTranslations } from "next-intl";
import styles from "./poster-carousel.module.css";

const noop = () => () => {};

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
/** Posters further than this from the centre are hidden. */
const VISIBLE = 2;
/** Pixels of pointer travel before a press counts as a drag. */
const DRAG_THRESHOLD = 6;

/** Signed distance of slot `slot` to the centre `current` on a ring. */
function ringDistance(slot: number, current: number, size: number): number {
  let d = (((slot - current) % size) + size) % size;
  if (d > size / 2) d -= size;
  return d;
}

/**
 * The mockup's infinite poster stack. Before hydration (and without
 * JavaScript) it renders the plain list it receives; once hydrated, each
 * poster appears twice on a ring of 2 × N slots, so the one wrapping around
 * travels hidden behind the others.
 */
export function PosterStack({
  ids,
  posters,
  list,
}: {
  /** A stable id per poster (its section), in order. */
  ids: string[];
  /** One rendered poster link per section, in the same order. */
  posters: ReactNode[];
  /** The server-rendered list shown before hydration. */
  list: ReactNode;
}) {
  const t = useTranslations("HomePage");
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [current, setCurrent] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ startX: 0, moved: false, step: 280 });

  if (!hydrated) return list;

  const count = posters.length;
  const slots = count * 2;
  const active = ((current % count) + count) % count;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const poster = event.currentTarget.querySelector("[data-current]");
    drag.current = {
      startX: event.clientX,
      moved: false,
      step: poster ? poster.getBoundingClientRect().width * 0.9 : 280,
    };
    setDragging(true);
    setDragX(0);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = event.clientX - drag.current.startX;
    if (!drag.current.moved && Math.abs(dx) > DRAG_THRESHOLD) {
      drag.current.moved = true;
      // Keep receiving moves outside the stage once it is a real drag.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setDragX(dx);
  };
  const onPointerEnd = () => {
    if (!dragging) return;
    setDragging(false);
    setDragX(0);
    setCurrent((value) => value + Math.round(-dragX / drag.current.step));
  };

  return (
    <>
      <div
        className={styles.stage}
        data-carousel-stage=""
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={(event) => {
          // A drag ends with a click on a poster link: do not follow it.
          if (drag.current.moved) {
            event.preventDefault();
            drag.current.moved = false;
          }
        }}
      >
        {Array.from({ length: slots }, (_, slot) => {
          const d = ringDistance(slot, current, slots);
          const distance = Math.abs(d);
          const visible = distance <= VISIBLE;
          const index = Math.min(distance, SCALES.length - 1);
          return (
            <div
              key={slot}
              className={styles.slot}
              data-current={d === 0 ? "" : undefined}
              aria-hidden={!visible}
              inert={!visible}
              style={{
                transform: `translateX(calc(var(--poster-width) * ${Math.sign(d) * (OFFSETS[index] ?? 0)} + ${dragX}px)) scale(${SCALES[index]})`,
                zIndex: 10 - distance,
                opacity: visible ? 1 : 0,
                transition: dragging ? "none" : undefined,
              }}
            >
              {posters[slot % count]}
            </div>
          );
        })}
      </div>
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.arrow}
          aria-label={t("previousPoster")}
          onClick={() => setCurrent((value) => value - 1)}
        >
          <span aria-hidden="true">←</span>
        </button>
        <div className={styles.dots} aria-hidden="true">
          {ids.map((id, index) => (
            <span
              key={id}
              className={index === active ? styles.dotActive : styles.dot}
            />
          ))}
        </div>
        <button
          type="button"
          className={styles.arrow}
          aria-label={t("nextPoster")}
          onClick={() => setCurrent((value) => value + 1)}
        >
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </>
  );
}

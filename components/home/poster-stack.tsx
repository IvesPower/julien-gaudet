"use client";

import {
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useTranslations } from "next-intl";
import {
  dotShare,
  placePoster,
  ringDistance,
  STEP,
  VISIBLE,
} from "@/lib/poster-stack";
import {
  releaseVelocity,
  type SpringState,
  stepSpring,
} from "@/lib/slide-pill";
import styles from "./poster-carousel.module.css";

const noop = () => () => {};

/** Pixels of pointer travel before a press counts as a drag. */
const DRAG_THRESHOLD = 6;
/** The spring counts in pixels: one poster is worth this many. */
const UNIT = 180;
/** Moves kept to read the speed of a release. */
const HISTORY = 6;
/** Seconds a thrown stack keeps going at its speed, to choose where it stops. */
const THROW = 0.12;
/** A release faster than this is a throw: the stack bounces a little. */
const THROW_SPEED = 150;

type Drag = {
  pointer: number;
  startX: number;
  /** Position of the stack when it was grabbed. */
  from: number;
  /** Pixels of pointer travel per poster. */
  step: number;
  moved: boolean;
  history: { time: number; x: number }[];
};

/**
 * Moves the stack. Its position is a number of posters, whole at rest and
 * fractional on the way. It writes to the DOM directly on every frame; React
 * only hears of a new centre poster.
 */
function createStack(
  stage: HTMLElement,
  dots: HTMLElement,
  onCenter: (current: number) => void,
) {
  const slots = [...stage.querySelectorAll<HTMLElement>("[data-slot]")];
  const marks = [...dots.children].filter((dot) => dot instanceof HTMLElement);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let state: SpringState = { x: 0, v: 0 };
  let goal = 0;
  let center = 0;
  let frame = 0;
  let drag: Drag | undefined;
  let ignoreClick = false;

  const draw = () => {
    const position = state.x / UNIT;
    slots.forEach((slot, index) => {
      const { offset, scale, opacity, shade, zIndex } = placePoster(
        ringDistance(index, position, slots.length),
      );
      slot.style.transform = `translateX(calc(var(--poster-width) * ${offset})) scale(${scale})`;
      slot.style.opacity = String(opacity);
      slot.style.zIndex = String(zIndex);
      slot.style.setProperty("--shade", String(shade));
    });
    marks.forEach((dot, index) =>
      dot.style.setProperty(
        "--share",
        String(dotShare(index, position, marks.length)),
      ),
    );
    const nearest = Math.round(position);
    if (nearest !== center) {
      center = nearest;
      onCenter(nearest);
    }
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const glide = (target: number, damping = 1) => {
    stop();
    goal = target;
    if (reducedMotion.matches) {
      state = { x: goal * UNIT, v: 0 };
      draw();
      return;
    }
    let last = performance.now();
    const tick = (now: number) => {
      state = stepSpring(state, goal * UNIT, (now - last) / 1000, damping);
      last = now;
      draw();
      frame =
        state.x === goal * UNIT && state.v === 0
          ? 0
          : requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };

  const onPointerDown = (event: PointerEvent) => {
    ignoreClick = false;
    if (drag || event.button !== 0) return;
    // Caught on its way, the stack stops under the pointer: not a click.
    if (frame !== 0) ignoreClick = true;
    stop();
    state = { x: state.x, v: 0 };
    drag = {
      pointer: event.pointerId,
      startX: event.clientX,
      from: state.x,
      step: (slots[0]?.offsetWidth ?? UNIT) * STEP,
      moved: false,
      history: [{ time: event.timeStamp, x: state.x }],
    };
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > DRAG_THRESHOLD) {
      drag.moved = true;
      ignoreClick = true;
      // Keep receiving moves outside the stage once it is a real drag.
      stage.setPointerCapture(event.pointerId);
    }
    state = { x: drag.from - (dx / drag.step) * UNIT, v: 0 };
    drag.history = [
      ...drag.history.slice(1 - HISTORY),
      { time: event.timeStamp, x: state.x },
    ];
    draw();
  };
  const onPointerEnd = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { moved, history } = drag;
    drag = undefined;
    const thrown = moved && event.type !== "pointercancel";
    const v = thrown ? releaseVelocity(history, event.timeStamp) : 0;
    state = { x: state.x, v };
    glide(
      Math.round((state.x + v * THROW) / UNIT),
      Math.abs(v) > THROW_SPEED ? 0.8 : 1,
    );
  };
  const onClick = (event: MouseEvent) => {
    // A drag ends with a click on a poster link: do not follow it. `detail`
    // is 0 for the keyboard.
    if (ignoreClick && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
    }
    ignoreClick = false;
  };
  stage.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);
  stage.addEventListener("click", onClick, true);
  draw();

  return {
    /** Goes to the next poster (1) or the previous one (-1). */
    move(by: 1 | -1) {
      glide(goal + by);
    },
    destroy() {
      stop();
      stage.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      stage.removeEventListener("click", onClick, true);
    },
  };
}

/**
 * The mockup's infinite poster stack, which follows the pointer. Before
 * hydration (and without JavaScript) it renders the plain list it receives;
 * once hydrated, each poster appears twice on a ring of 2 × N slots, so the
 * one wrapping around travels hidden behind the others.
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
  const stage = useRef<HTMLDivElement>(null);
  const dots = useRef<HTMLDivElement>(null);
  const stack = useRef<ReturnType<typeof createStack>>(undefined);

  // Layout effect: the posters are in place before the first paint.
  useLayoutEffect(() => {
    if (!hydrated || !stage.current || !dots.current) return undefined;
    const created = createStack(stage.current, dots.current, setCurrent);
    stack.current = created;
    return () => created.destroy();
  }, [hydrated]);

  if (!hydrated) return list;

  const count = posters.length;
  const slots = count * 2;

  return (
    <>
      <div ref={stage} className={styles.stage} data-carousel-stage="">
        {Array.from({ length: slots }, (_, slot) => {
          const distance = Math.abs(ringDistance(slot, current, slots));
          const visible = distance <= VISIBLE;
          return (
            <div
              key={slot}
              className={styles.slot}
              data-slot=""
              data-current={distance === 0 ? "" : undefined}
              aria-hidden={!visible}
              inert={!visible}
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
          onClick={() => stack.current?.move(-1)}
        >
          <span aria-hidden="true">←</span>
        </button>
        <div
          ref={dots}
          className={styles.dots}
          data-carousel-dots=""
          aria-hidden="true"
        >
          {ids.map((id) => (
            <span key={id} className={styles.dot} />
          ))}
        </div>
        <button
          type="button"
          className={styles.arrow}
          aria-label={t("nextPoster")}
          onClick={() => stack.current?.move(1)}
        >
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </>
  );
}

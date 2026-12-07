export type Countdown = {
  /** Starts the full duration again; stays paused if it was paused. */
  restart(): void;
  /** Holds the time left. */
  pause(): void;
  /** Continues from the time left. */
  resume(): void;
  /** Clears it for good (until the next restart). */
  stop(): void;
  /** Milliseconds left before `onDone`. */
  remaining(): number;
};

/** Calls `onDone` once `durationMs` of running time have passed. */
export function createCountdown(
  durationMs: number,
  onDone: () => void,
): Countdown {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let left = durationMs;
  let startedAt = 0;
  let paused = false;

  const clear = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  const run = () => {
    clear();
    startedAt = Date.now();
    timer = setTimeout(() => {
      timer = undefined;
      left = 0;
      onDone();
    }, left);
  };

  return {
    restart() {
      left = durationMs;
      if (paused) clear();
      else run();
    },
    pause() {
      if (paused) return;
      paused = true;
      if (timer !== undefined) left -= Date.now() - startedAt;
      clear();
    },
    resume() {
      if (!paused) return;
      paused = false;
      if (left > 0) run();
    },
    stop() {
      clear();
      left = 0;
    },
    remaining() {
      return timer !== undefined && !paused
        ? left - (Date.now() - startedAt)
        : left;
    },
  };
}

import { formatCounter } from "@/lib/panel-nav";
import styles from "./panel-controls.module.css";

/** Counter and arrows on the rust band of a panel, bounded: they do not loop. */
export function PanelControls({
  index,
  length,
  previousLabel,
  nextLabel,
  onStep,
}: {
  index: number;
  length: number;
  previousLabel: string;
  nextLabel: string;
  onStep: (step: -1 | 1) => void;
}) {
  const first = index === 0;
  const last = index === length - 1;
  // aria-disabled rather than disabled: the focused arrow keeps the focus
  // when it reaches an end.
  return (
    <div className={styles.controls}>
      <span className={styles.counter}>{formatCounter(index, length)}</span>
      <button
        type="button"
        className={styles.arrow}
        aria-label={previousLabel}
        aria-disabled={first}
        onClick={() => {
          if (!first) onStep(-1);
        }}
      >
        ←
      </button>
      <button
        type="button"
        className={styles.arrow}
        aria-label={nextLabel}
        aria-disabled={last}
        onClick={() => {
          if (!last) onStep(1);
        }}
      >
        →
      </button>
    </div>
  );
}

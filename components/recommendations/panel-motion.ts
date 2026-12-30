export const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Strong ease-out: everything here enters or leaves. */
export const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

/** A new list comes in, one [data-enter] element after another. */
export function comeIn(panel: Element, direction: number): void {
  const moves = !reducedMotion() && {
    transform: [`translateY(${22 * direction}px) scale(0.97)`, "none"],
  };
  // The folded films are out of sight.
  panel
    .querySelectorAll("[data-enter]:not(details *)")
    .forEach((element, index) => {
      element.animate(
        { opacity: [0, 1], ...moves },
        {
          duration: 380,
          delay: Math.min(index, 10) * 35,
          easing: EASE,
          fill: "backwards",
        },
      );
    });
}

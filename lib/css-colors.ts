// Every color of the site lives in app/tokens.css. This finds the color
// literals of a style sheet so a test can reject them everywhere else.

const functionColor = /\b(?:rgba?|hsla?)\([^)]*\)/g;
const hexColor = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi;
const namedColor =
  /\b(?:white|black|red|blue|green|gray|grey|pink|orange|purple|yellow)\b/gi;

/** Color literals found in the declaration values of `css`, in order. */
export function findColorLiterals(css: string): string[] {
  const found: { index: number; literal: string }[] = [];
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    " ".repeat(comment.length),
  );
  // Declaration values: from a colon to the next `;` or `}`. Selectors
  // (`.white`) and custom property names never match.
  for (const declaration of withoutComments.matchAll(/:([^;{}]*)/g)) {
    // Custom property names (`--color-white`) are blanked, keeping offsets.
    const value = (declaration[1] ?? "").replace(/--[\w-]+/g, (name) =>
      " ".repeat(name.length),
    );
    const offset = declaration.index + 1;
    for (const pattern of [functionColor, hexColor, namedColor]) {
      for (const match of value.matchAll(pattern)) {
        found.push({ index: offset + match.index, literal: match[0] });
      }
    }
  }
  return found
    .toSorted((a, b) => a.index - b.index)
    .map(({ literal }) => literal);
}

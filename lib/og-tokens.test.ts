import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { OG_COLORS } from "./og-tokens";

const tokens = readFileSync(
  new URL("../app/tokens.css", import.meta.url),
  "utf8",
);
const token = (name: string) =>
  tokens.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1]?.trim();

describe("OG_COLORS", () => {
  it("mirrors the charter tokens", () => {
    expect(OG_COLORS).toEqual({
      bg: token("color-bg"),
      surface: token("color-surface"),
      line: token("color-line"),
      accent: token("color-accent"),
      text: token("color-text"),
      textMuted: token("color-text-muted"),
      white: token("color-white"),
    });
  });
});

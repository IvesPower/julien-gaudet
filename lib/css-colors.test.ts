import { glob, readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { findColorLiterals } from "./css-colors";

describe("findColorLiterals", () => {
  it("finds hex, rgb and hsl colors", () => {
    expect(
      findColorLiterals("a{color:#94380C;background:rgba(0,0,0,.2)}"),
    ).toEqual(["#94380C", "rgba(0,0,0,.2)"]);
    expect(findColorLiterals("a{color:hsl(10 50% 50%)}")).toEqual([
      "hsl(10 50% 50%)",
    ]);
  });

  it("finds named colors but allows transparent and currentColor", () => {
    expect(
      findColorLiterals(
        "a{color:white;border-color:currentColor;background:transparent}",
      ),
    ).toEqual(["white"]);
  });

  it("ignores tokens, selectors and comments", () => {
    expect(
      findColorLiterals("/* #fff */ .white{color:var(--color-accent)}"),
    ).toEqual([]);
    expect(findColorLiterals("a{color:var(--color-white)}")).toEqual([]);
  });
});

describe("style sheets", () => {
  it("use no color outside app/tokens.css", async () => {
    const offenders: string[] = [];
    for await (const file of glob("{app,components}/**/*.css")) {
      if (file === "app/tokens.css") continue;
      const css = await readFile(file, "utf8");
      for (const literal of findColorLiterals(css)) {
        offenders.push(`${file}: ${literal}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

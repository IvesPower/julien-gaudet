import { homedir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { expandHome, parsePosterFlags } from "./export-options";

describe("parsePosterFlags", () => {
  it("reads one image per rank, URL or file", () => {
    expect([
      ...parsePosterFlags(["1=https://a.com/x.jpg?w=2", "3=/tmp/b.png"]),
    ]).toEqual([
      [1, "https://a.com/x.jpg?w=2"],
      [3, "/tmp/b.png"],
    ]);
  });

  it.each(["x=1", "1=", "https://a.com"])("rejects %j", (value) => {
    expect(() => parsePosterFlags([value])).toThrow(value);
  });
});

describe("expandHome", () => {
  it("expands a leading ~ only", () => {
    expect(expandHome("~/export")).toBe(join(homedir(), "export"));
    expect(expandHome("/a/~b")).toBe("/a/~b");
  });
});

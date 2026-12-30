import { homedir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { listTarget } from "../list-target";
import { expandHome, parsePosterFlags, parseTmdbFlags } from "./export-options";

describe("parsePosterFlags", () => {
  it("reads one image per list and rank, URL or file", () => {
    expect([
      ...parsePosterFlags([
        "mon-top-2026:1=https://a.com/x.jpg?w=2",
        "pizza-ananar-saison-2:3=/tmp/b.png",
      ]),
    ]).toEqual([
      ["mon-top-2026:1", "https://a.com/x.jpg?w=2"],
      ["pizza-ananar-saison-2:3", "/tmp/b.png"],
    ]);
  });

  it.each(["1=x", "mon-top-2026:x=1", "mon-top-2026:1=", "https://a.com"])(
    "rejects %j",
    (value) => {
      expect(() => parsePosterFlags([value])).toThrow(value);
    },
  );
});

describe("parseTmdbFlags", () => {
  it("reads the TMDB id of a film, whatever its title holds", () => {
    expect([
      ...parseTmdbFlags(["Here (2024)=1", "E=mc² (A film) (2005)=22"]),
    ]).toEqual([
      ["Here (2024)", 1],
      ["E=mc² (A film) (2005)", 22],
    ]);
  });

  it.each(["Here=1", "Here (2024)=x", "Here (2024)"])("rejects %j", (value) => {
    expect(() => parseTmdbFlags([value])).toThrow(value);
  });
});

describe("listTarget", () => {
  it("tells where a list is shown", () => {
    expect(listTarget("mon-top-2026")).toEqual({ kind: "top", key: "2026" });
    expect(listTarget("mes-rattrapages-2025")).toEqual({
      kind: "catch-ups",
      key: "2025",
    });
    expect(listTarget("pizza-ananar-saison-12")).toEqual({
      kind: "season",
      key: "12",
    });
  });

  it.each(["mon-top", "mon-top-26", "a-mon-top-2026", "pizza-ananar-saison-0"])(
    "leaves %j aside",
    (slug) => expect(listTarget(slug)).toBeUndefined(),
  );
});

describe("expandHome", () => {
  it("expands a leading ~ only", () => {
    expect(expandHome("~/export")).toBe(join(homedir(), "export"));
    expect(expandHome("/a/~b")).toBe("/a/~b");
  });
});

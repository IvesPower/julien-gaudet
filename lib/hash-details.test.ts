import { describe, expect, it } from "vitest";
import { hashTarget } from "./hash-details";

describe("hashTarget", () => {
  it.each([
    ["#2026-11", "2026-11"],
    ["#2026", "2026"],
  ])("reads %s", (hash, id) => {
    expect(hashTarget(hash)).toBe(id);
  });

  it.each(["", "#", "#photo", "#2026-13", "#20261"])("ignores %j", (hash) => {
    expect(hashTarget(hash)).toBeUndefined();
  });
});

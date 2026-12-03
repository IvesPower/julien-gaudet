import { describe, expect, it } from "vitest";
import { photoMeta } from "./photo-meta";

describe("photoMeta", () => {
  it("formats the date in the page language", () => {
    expect(photoMeta({ takenAt: "2023-07-31" }, "fr").date).toEqual({
      iso: "2023-07-31",
      text: "31 juillet 2023",
    });
    expect(photoMeta({ takenAt: "2023-07-31" }, "en").date?.text).toBe(
      "July 31, 2023",
    );
  });

  it("has no date without takenAt", () => {
    expect(photoMeta({}, "fr").date).toBeUndefined();
  });

  it("keeps the language of a French-only place on an English page", () => {
    const place = { text: "Kirkjufell, Islande", lang: "fr" } as const;
    expect(photoMeta({ place }, "en").place).toEqual(place);
  });

  it("is empty without place nor date", () => {
    expect(photoMeta({}, "en")).toEqual({});
  });
});

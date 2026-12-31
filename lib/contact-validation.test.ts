import { describe, expect, it } from "vitest";

import type { ContactValues } from "./contact-fields";
import { validateContact } from "./contact-validation";

const valid: ContactValues = {
  topic: "question",
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello Julien, I have a question.",
};

describe("validateContact", () => {
  it("accepts valid values", () => {
    expect(validateContact(valid)).toEqual({});
  });

  it("requires a name", () => {
    expect(validateContact({ ...valid, name: "   " })).toEqual({
      name: "required",
    });
  });

  it("rejects a name over 100 characters", () => {
    expect(validateContact({ ...valid, name: "a".repeat(101) })).toEqual({
      name: "tooLong",
    });
  });

  it("rejects a malformed email", () => {
    expect(validateContact({ ...valid, email: "julien@" })).toEqual({
      email: "invalid",
    });
  });

  it("requires an email", () => {
    expect(validateContact({ ...valid, email: "" })).toEqual({
      email: "required",
    });
  });

  it("rejects a message shorter than 10 characters once trimmed", () => {
    expect(validateContact({ ...valid, message: "  court  " })).toEqual({
      message: "tooShort",
    });
  });

  it("rejects a message over 5,000 characters", () => {
    expect(validateContact({ ...valid, message: "a".repeat(5001) })).toEqual({
      message: "tooLong",
    });
  });

  it("requires a message", () => {
    expect(validateContact({ ...valid, message: "          " })).toEqual({
      message: "required",
    });
  });

  it("rejects an unknown topic", () => {
    expect(validateContact({ ...valid, topic: "photo" })).toEqual({
      topic: "invalid",
    });
  });
});

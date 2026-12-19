import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildEmail,
  handleContact,
  topicFromSearch,
  validateContact,
  type ContactValues,
  type SendEmail,
} from "./contact";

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

describe("topicFromSearch", () => {
  it.each([
    ["?sujet=conference", "fr", "talk"],
    ["?sujet=projet", "fr", "project"],
    ["?sujet=question", "fr", "question"],
    ["?topic=talk", "en", "talk"],
    ["?topic=project", "en", "project"],
  ] as const)("reads %s in %s as %s", (search, locale, expected) => {
    expect(topicFromSearch(search, locale)).toBe(expected);
  });

  it.each([
    ["?sujet=photo", "fr"],
    ["?sujet=", "fr"],
    ["?sujet=projet", "en"],
    ["", "fr"],
  ] as const)("reads %j in %s as null", (search, locale) => {
    expect(topicFromSearch(search, locale)).toBeNull();
  });
});

describe("buildEmail", () => {
  it("builds the subject, reply-to and plain-text body", () => {
    const email = buildEmail({
      topic: "talk",
      name: "Ada\n  Lovelace",
      email: "ada@example.com",
      message: "Hello <b>Julien</b>",
      locale: "fr",
    });
    expect(email.replyTo).toBe("ada@example.com");
    expect(email.subject).toBe("[Site] A talk — Ada Lovelace");
    expect(email.text).toBe(
      [
        "Topic: A talk",
        "Name: Ada Lovelace",
        "Email: ada@example.com",
        "Page language: fr",
        "",
        "Hello <b>Julien</b>",
      ].join("\n"),
    );
  });
});

function formWith(overrides: Record<string, string> = {}): FormData {
  const form = new FormData();
  const fields = { ...valid, locale: "fr", elapsed: "", ...overrides };
  for (const [key, value] of Object.entries(fields)) {
    form.set(key, value);
  }
  return form;
}

describe("handleContact", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("pretends success and sends nothing when the honeypot is filled", async () => {
    const send = vi.fn<SendEmail>();
    const state = await handleContact(formWith({ website: "x" }), send);
    expect(state).toEqual({ status: "sent" });
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects a submission faster than the minimum delay", async () => {
    const send = vi.fn<SendEmail>();
    const state = await handleContact(formWith({ elapsed: "1200" }), send);
    expect(state).toEqual({ status: "tooFast", values: valid });
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects a non-numeric delay", async () => {
    const send = vi.fn<SendEmail>();
    const state = await handleContact(formWith({ elapsed: "abc" }), send);
    expect(state.status).toBe("tooFast");
    expect(send).not.toHaveBeenCalled();
  });

  it("sends when the delay is missing (no JavaScript)", async () => {
    const send = vi.fn<SendEmail>().mockResolvedValue(undefined);
    const state = await handleContact(formWith({ elapsed: "" }), send);
    expect(state).toEqual({ status: "sent" });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("sends when the delay is long enough", async () => {
    const send = vi.fn<SendEmail>().mockResolvedValue(undefined);
    const state = await handleContact(formWith({ elapsed: "3000" }), send);
    expect(state).toEqual({ status: "sent" });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("returns the errors and echoes the values when invalid", async () => {
    const send = vi.fn<SendEmail>();
    const state = await handleContact(formWith({ email: "julien@" }), send);
    expect(state).toEqual({
      status: "invalid",
      values: { ...valid, email: "julien@" },
      errors: { email: "invalid" },
    });
    expect(send).not.toHaveBeenCalled();
  });

  it("requires a message made only of spaces", async () => {
    const send = vi.fn<SendEmail>();
    const state = await handleContact(formWith({ message: "     " }), send);
    expect(state.status).toBe("invalid");
    expect(state.status === "invalid" && state.errors.message).toBe("required");
    expect(send).not.toHaveBeenCalled();
  });

  it("reports unavailable without logging personal data when sending fails", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const send = vi.fn<SendEmail>().mockRejectedValue(new Error("boom"));
    const state = await handleContact(formWith(), send);
    expect(state).toEqual({ status: "unavailable", values: valid });
    expect(error).toHaveBeenCalledTimes(1);
    const logged = String(error.mock.calls[0]?.[0]);
    expect(logged).toBe("contact: email not sent (boom)");
    expect(logged).not.toContain(valid.name);
    expect(logged).not.toContain(valid.email);
    expect(logged).not.toContain(valid.message);
  });

  it("treats an unknown locale as French", async () => {
    const send = vi.fn<SendEmail>().mockResolvedValue(undefined);
    await handleContact(formWith({ locale: "de" }), send);
    expect(send.mock.calls[0]?.[0].text).toContain("Page language: fr");
  });

  it("passes the English locale through", async () => {
    const send = vi.fn<SendEmail>().mockResolvedValue(undefined);
    await handleContact(formWith({ locale: "en" }), send);
    expect(send.mock.calls[0]?.[0].text).toContain("Page language: en");
  });
});

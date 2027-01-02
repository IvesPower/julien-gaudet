import { afterEach, describe, expect, it, vi } from "vitest";

import { buildEmail, handleContact, type SendEmail } from "./contact";
import type { ContactValues } from "./contact-fields";

const valid: ContactValues = {
  topic: "question",
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello Julien, I have a question.",
};

describe("buildEmail", () => {
  const message = {
    topic: "talk",
    name: "Ada\n  Lovelace",
    email: "ada@example.com",
    message: "Hello <b>Julien</b>",
    locale: "fr",
  } as const;

  it("builds the reply-to and a plain-text body in French", () => {
    const email = buildEmail(message);
    expect(email.replyTo).toBe("ada@example.com");
    expect(email.text).toBe(
      [
        "Sujet : Une conférence",
        "Nom : Ada Lovelace",
        "E-mail : ada@example.com",
        "",
        "Hello <b>Julien</b>",
      ].join("\n"),
    );
  });

  it.each([
    ["talk", "Ada Lovelace te contacte pour une conférence"],
    ["project", "Ada Lovelace te contacte pour un projet"],
    ["question", "Ada Lovelace te contacte pour une question"],
  ] as const)(
    "says who writes and why in the subject (%s)",
    (topic, subject) => {
      expect(buildEmail({ ...message, topic }).subject).toBe(subject);
    },
  );

  it("mentions the English site in the plain text when it comes from it", () => {
    expect(buildEmail({ ...message, locale: "en" }).text).toContain(
      "E-mail : ada@example.com\nMessage envoyé depuis la version anglaise du site\n\n",
    );
  });

  it("adds an HTML body, with the name on one line", () => {
    const email = buildEmail(message);
    expect(email.html).toContain("Ada Lovelace t’a écrit");
    expect(email.html).toContain("Une conférence");
    expect(email.html).toContain("Hello &lt;b&gt;Julien&lt;/b&gt;");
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
    expect(send.mock.calls[0]?.[0].text).not.toContain("version anglaise");
  });

  it("passes the English locale through", async () => {
    const send = vi.fn<SendEmail>().mockResolvedValue(undefined);
    await handleContact(formWith({ locale: "en" }), send);
    expect(send.mock.calls[0]?.[0].text).toContain("version anglaise");
  });
});

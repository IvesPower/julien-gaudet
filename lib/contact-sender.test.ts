import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type SendFn = (message: unknown) => Promise<unknown>;

const mocks = vi.hoisted(() => {
  const sendMock = vi.fn<SendFn>();
  const resendMock = vi.fn<(key: string) => void>(function (this: {
    emails: { send: typeof sendMock };
  }) {
    this.emails = { send: sendMock };
  });
  return { send: sendMock, ResendMock: resendMock };
});
const { send, ResendMock } = mocks;

vi.mock("resend", () => ({ Resend: mocks.ResendMock }));

import { DRY_RUN_FAIL, DRY_RUN_SLOW, createSender } from "@/lib/contact-sender";

const email = {
  replyTo: "visitor@example.com",
  subject: "[Site] A question — Ada",
  text: "Hello there, this is a message.",
  html: "<p>Hello there, this is a message.</p>",
};

const configured = {
  RESEND_API_KEY: "re_test",
  CONTACT_FROM: "Site <site@example.com>",
  CONTACT_TO: "me@example.com",
};

beforeEach(() => {
  send.mockReset();
  ResendMock.mockClear();
  send.mockResolvedValue({ data: { id: "1" }, error: null });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("createSender", () => {
  it("sends through Resend when configured", async () => {
    await createSender(configured)(email);
    expect(ResendMock).toHaveBeenCalledWith("re_test");
    expect(send).toHaveBeenCalledWith({
      from: configured.CONTACT_FROM,
      to: configured.CONTACT_TO,
      replyTo: email.replyTo,
      subject: email.subject,
      text: email.text,
      html: email.html,
    });
  });

  it("rejects with the Resend error name", async () => {
    send.mockResolvedValue({
      data: null,
      error: { name: "rate_limit_exceeded", message: "visitor@example.com" },
    });
    const promise = createSender(configured)(email);
    await expect(promise).rejects.toThrow(/rate_limit_exceeded/);
    await expect(promise).rejects.not.toThrow(/visitor@example\.com/);
  });

  it("names every missing variable and does not call Resend", async () => {
    await expect(
      createSender({ RESEND_API_KEY: "re_test", CONTACT_FROM: "a@b.c" })(email),
    ).rejects.toThrow("Contact form is not configured: missing CONTACT_TO");
    await expect(createSender({})(email)).rejects.toThrow(
      "missing RESEND_API_KEY, CONTACT_FROM, CONTACT_TO",
    );
    expect(send).not.toHaveBeenCalled();
  });
});

describe("dry run", () => {
  const env = { CONTACT_DRY_RUN: "1" };

  it("resolves without calling Resend", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    await expect(createSender(env)(email)).resolves.toBeUndefined();
    expect(ResendMock).not.toHaveBeenCalled();
  });

  it("rejects when the text asks for a failure", async () => {
    await expect(
      createSender(env)({ ...email, text: `x ${DRY_RUN_FAIL}` }),
    ).rejects.toThrow("Dry run: failure requested");
  });

  it("resolves after about 2 s when the text asks for a slow send", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    let done = false;
    const promise = createSender(env)({
      ...email,
      text: `x ${DRY_RUN_SLOW}`,
    }).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(1900);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    await promise;
    expect(done).toBe(true);
  });

  it("is ignored in production", async () => {
    await expect(
      createSender({ ...env, VERCEL_ENV: "production" })(email),
    ).rejects.toThrow("Contact form is not configured");
  });
});

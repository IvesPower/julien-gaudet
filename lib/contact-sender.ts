import { Resend } from "resend";

import type { OutgoingEmail, SendEmail } from "@/lib/contact";

/** Test only: a dry-run email containing this text fails. */
export const DRY_RUN_FAIL = "[dry-run-fail]";
/** Test only: a dry-run email containing this text takes about 2 s. */
export const DRY_RUN_SLOW = "[dry-run-slow]";

const SLOW_DELAY_MS = 2000;
const REQUIRED = ["RESEND_API_KEY", "CONTACT_FROM", "CONTACT_TO"] as const;

type Env = Readonly<Record<string, string | undefined>>;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Error messages are logged: they must never contain visitor data.
async function dryRun(email: OutgoingEmail): Promise<void> {
  if (email.text.includes(DRY_RUN_SLOW)) await delay(SLOW_DELAY_MS);
  if (email.text.includes(DRY_RUN_FAIL)) {
    throw new Error("Dry run: failure requested");
  }
  console.info("contact: dry run, email not sent");
}

export function createSender(env: Env = process.env): SendEmail {
  const missing = REQUIRED.filter((name) => !env[name]);

  // The dry run is for tests only and never applies in production.
  if (env.CONTACT_DRY_RUN === "1" && env.VERCEL_ENV !== "production") {
    return dryRun;
  }

  return async (email) => {
    if (missing.length > 0) {
      throw new Error(
        `Contact form is not configured: missing ${missing.join(", ")}`,
      );
    }
    const resend = new Resend(env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: env.CONTACT_FROM ?? "",
      to: env.CONTACT_TO ?? "",
      replyTo: email.replyTo,
      subject: email.subject,
      text: email.text,
      html: email.html,
    });
    if (error) throw new Error(`Resend rejected the email: ${error.name}`);
  };
}

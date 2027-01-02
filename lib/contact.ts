import type { AppLocale } from "@/i18n/routing";
import { contactEmailHtml, ENGLISH_SITE_MENTION } from "./contact-email";
import {
  type ContactState,
  DEFAULT_TOPIC,
  type Topic,
  TOPICS,
  valuesFromForm,
} from "./contact-fields";
import { validateContact } from "./contact-validation";
import { getSiteUrl } from "./site-url";

export const MIN_ELAPSED_MS = 3000;

export type OutgoingEmail = {
  replyTo: string;
  subject: string;
  text: string;
  html: string;
};

/** Sends one email; rejects on failure. */
export type SendEmail = (email: OutgoingEmail) => Promise<void>;

// The email is in French: Julien is its only reader.
const TOPIC_LABELS: Record<Topic, string> = {
  talk: "Une conférence",
  project: "Un projet",
  question: "Une question",
};

export function buildEmail(message: {
  topic: Topic;
  name: string;
  email: string;
  message: string;
  locale: AppLocale;
}): OutgoingEmail {
  const topic = TOPIC_LABELS[message.topic];
  const name = message.name.replace(/\s+/g, " ").trim();
  return {
    replyTo: message.email,
    subject: `${name} te contacte pour ${topic.toLowerCase()}`,
    text: [
      `Sujet : ${topic}`,
      `Nom : ${name}`,
      `E-mail : ${message.email}`,
      ...(message.locale === "en" ? [ENGLISH_SITE_MENTION] : []),
      "",
      message.message,
    ].join("\n"),
    html: contactEmailHtml({ ...message, topic, name }, getSiteUrl()),
  };
}

function isTopic(value: string): value is Topic {
  return TOPICS.some((topic) => topic === value);
}

function localeFromForm(form: FormData): AppLocale {
  return form.get("locale") === "en" ? "en" : "fr";
}

function isTooFast(elapsed: string): boolean {
  if (elapsed === "") return false; // no JavaScript: the delay cannot be measured
  const ms = Number(elapsed);
  return !Number.isFinite(ms) || ms < MIN_ELAPSED_MS;
}

export async function handleContact(
  form: FormData,
  send: SendEmail,
): Promise<ContactState> {
  // Honeypot: bots fill it. Answer "sent" so they learn nothing.
  const honeypot = form.get("website");
  if (typeof honeypot === "string" && honeypot !== "") {
    return { status: "sent" };
  }

  const values = valuesFromForm(form);

  const elapsed = form.get("elapsed");
  if (typeof elapsed === "string" && isTooFast(elapsed.trim())) {
    return { status: "tooFast", values };
  }

  const errors = validateContact(values);
  if (Object.keys(errors).length > 0) {
    return { status: "invalid", values, errors };
  }

  const topic = isTopic(values.topic) ? values.topic : DEFAULT_TOPIC;
  const email = buildEmail({
    topic,
    name: values.name.trim(),
    email: values.email.trim(),
    message: values.message.trim(),
    locale: localeFromForm(form),
  });

  try {
    await send(email);
  } catch (error) {
    // Never log the visitor's name, email or message.
    const reason = error instanceof Error ? error.message : "unknown error";
    console.error(`contact: email not sent (${reason})`);
    return { status: "unavailable", values };
  }
  return { status: "sent" };
}

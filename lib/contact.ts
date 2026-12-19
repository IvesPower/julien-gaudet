import { z } from "zod";

import type { AppLocale } from "@/i18n/routing";

export const TOPICS = ["talk", "project", "question"] as const;
export type Topic = (typeof TOPICS)[number];
export const DEFAULT_TOPIC: Topic = "question";
export const MIN_ELAPSED_MS = 3000;

export type ContactField = "topic" | "name" | "email" | "message";
export type ContactErrorCode = "required" | "invalid" | "tooShort" | "tooLong";
export type ContactErrors = Partial<Record<ContactField, ContactErrorCode>>;
export type ContactValues = Record<ContactField, string>;

export type ContactState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "invalid"; values: ContactValues; errors: ContactErrors }
  | { status: "tooFast" | "unavailable"; values: ContactValues };

export type OutgoingEmail = {
  replyTo: string;
  subject: string;
  text: string;
};

/** Sends one email; rejects on failure. */
export type SendEmail = (email: OutgoingEmail) => Promise<void>;

const FIELDS: readonly ContactField[] = ["topic", "name", "email", "message"];

const NAME_MAX = 100;
const EMAIL_MAX = 254;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 5000;

// The messages are the error codes: the first failing check of a field wins.
const schema = z.object({
  topic: z.enum(TOPICS, "invalid"),
  name: z.string().trim().min(1, "required").max(NAME_MAX, "tooLong"),
  email: z
    .string()
    .trim()
    .min(1, "required")
    .max(EMAIL_MAX, "invalid")
    .pipe(z.email("invalid")),
  message: z
    .string()
    .trim()
    .min(1, "required")
    .min(MESSAGE_MIN, "tooShort")
    .max(MESSAGE_MAX, "tooLong"),
});

const ERROR_CODES: ReadonlySet<string> = new Set([
  "required",
  "invalid",
  "tooShort",
  "tooLong",
]);

function isErrorCode(value: string): value is ContactErrorCode {
  return ERROR_CODES.has(value);
}

function isField(value: PropertyKey): value is ContactField {
  return FIELDS.some((field) => field === value);
}

export function valuesFromForm(form: FormData): ContactValues {
  const read = (key: string): string => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };
  return {
    topic: read("topic"),
    name: read("name"),
    email: read("email"),
    message: read("message"),
  };
}

export function validateContact(values: ContactValues): ContactErrors {
  const result = schema.safeParse(values);
  if (result.success) return {};
  const errors: ContactErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === undefined || !isField(field) || errors[field]) continue;
    errors[field] = isErrorCode(issue.message) ? issue.message : "invalid";
  }
  return errors;
}

const SEARCH_TOPICS: Record<
  AppLocale,
  { param: string; topics: Record<string, Topic> }
> = {
  fr: {
    param: "sujet",
    topics: { conference: "talk", projet: "project", question: "question" },
  },
  en: {
    param: "topic",
    topics: { talk: "talk", project: "project", question: "question" },
  },
};

/** Topic preselected by a `?sujet=` (fr) or `?topic=` (en) parameter. */
export function topicFromSearch(
  search: string,
  locale: AppLocale,
): Topic | null {
  const { param, topics } = SEARCH_TOPICS[locale];
  const value = new URLSearchParams(search).get(param);
  if (value === null) return null;
  return Object.hasOwn(topics, value) ? (topics[value] ?? null) : null;
}

const TOPIC_LABELS: Record<Topic, string> = {
  talk: "A talk",
  project: "A project",
  question: "A question",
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
    subject: `[Site] ${topic} — ${name}`,
    text: [
      `Topic: ${topic}`,
      `Name: ${name}`,
      `Email: ${message.email}`,
      `Page language: ${message.locale}`,
      "",
      message.message,
    ].join("\n"),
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

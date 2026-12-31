import type { AppLocale } from "@/i18n/routing";

/*
 * What the contact form needs as soon as the page shows. The checks
 * (contact-validation.ts) bring Zod with them: the form downloads them only
 * when a visitor uses it, so nothing here may import them.
 */

export const TOPICS = ["talk", "project", "question"] as const;
export type Topic = (typeof TOPICS)[number];
export const DEFAULT_TOPIC: Topic = "question";

export type ContactField = "topic" | "name" | "email" | "message";
export type ContactErrorCode = "required" | "invalid" | "tooShort" | "tooLong";
export type ContactErrors = Partial<Record<ContactField, ContactErrorCode>>;
export type ContactValues = Record<ContactField, string>;

export type ContactState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "invalid"; values: ContactValues; errors: ContactErrors }
  | { status: "tooFast" | "unavailable"; values: ContactValues };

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

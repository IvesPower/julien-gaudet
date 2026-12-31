import { z } from "zod";

import {
  type ContactErrorCode,
  type ContactErrors,
  type ContactField,
  type ContactValues,
  TOPICS,
} from "./contact-fields";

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

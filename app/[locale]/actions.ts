"use server";

import { handleContact } from "@/lib/contact";
import type { ContactState } from "@/lib/contact-fields";
import { createSender } from "@/lib/contact-sender";

export async function sendContact(
  _previous: ContactState,
  // A server action is a public endpoint: anything can be posted to it.
  form: unknown,
): Promise<ContactState> {
  if (!(form instanceof FormData)) {
    return {
      status: "invalid",
      values: { topic: "", name: "", email: "", message: "" },
      errors: {},
    };
  }
  return handleContact(form, createSender());
}

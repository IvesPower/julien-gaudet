"use server";

import { handleContact, type ContactState } from "@/lib/contact";
import { createSender } from "@/lib/contact-sender";

export async function sendContact(
  _previous: ContactState,
  form: FormData,
): Promise<ContactState> {
  return handleContact(form, createSender());
}

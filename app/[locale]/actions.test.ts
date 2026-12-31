import { describe, expect, it } from "vitest";
import type { ContactState } from "@/lib/contact-fields";
import { sendContact } from "./actions";

const IDLE: ContactState = { status: "idle" };

describe("sendContact", () => {
  it("answers with empty values when the body is not a form", async () => {
    const state = await sendContact(IDLE, "not a form");
    expect(state).toEqual({
      status: "invalid",
      values: { topic: "", name: "", email: "", message: "" },
      errors: {},
    });
  });
});

"use client";

import {
  type FocusEvent,
  type FormEvent,
  type MouseEvent,
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useTranslations } from "next-intl";
import { sendContact } from "@/app/[locale]/actions";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  type ContactErrorCode,
  type ContactErrors,
  type ContactField,
  type ContactState,
  type ContactValues,
  DEFAULT_TOPIC,
  TOPICS,
  topicFromSearch,
  valuesFromForm,
} from "@/lib/contact-fields";
import styles from "./contact-form.module.css";

const IDLE: ContactState = { status: "idle" };
const FIELD_ORDER: readonly ContactField[] = [
  "topic",
  "name",
  "email",
  "message",
];

/**
 * The field checks, downloaded on first use: they weigh more than the form.
 * Without them (offline), the server action still checks everything.
 */
async function loadChecks(): Promise<(values: ContactValues) => ContactErrors> {
  try {
    return (await import("@/lib/contact-validation")).validateContact;
  } catch {
    return () => ({});
  }
}

function errorKey(field: ContactField, code: ContactErrorCode) {
  if (field === "topic") return "contactErrors.topic.invalid" as const;
  if (field === "name") {
    return code === "tooLong"
      ? ("contactErrors.name.tooLong" as const)
      : ("contactErrors.name.required" as const);
  }
  if (field === "email") {
    return code === "required"
      ? ("contactErrors.email.required" as const)
      : ("contactErrors.email.invalid" as const);
  }
  if (code === "tooShort") return "contactErrors.message.tooShort" as const;
  if (code === "tooLong") return "contactErrors.message.tooLong" as const;
  return "contactErrors.message.required" as const;
}

function errorId(field: ContactField): string {
  return `contact-${field}-error`;
}

/** Whether a mouse button or a finger is down, and what to do once it is up. */
function watchPress() {
  let down = false;
  let waiting: (() => void)[] = [];
  const onDown = () => {
    down = true;
  };
  const onUp = () => {
    down = false;
    const tasks = waiting;
    waiting = [];
    // After the click, which comes right behind this event.
    setTimeout(() => {
      for (const task of tasks) task();
    });
  };
  window.addEventListener("pointerdown", onDown, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onUp, true);
  return {
    whenUp(task: () => void) {
      if (down) waiting.push(task);
      else task();
    },
    stop() {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
    },
  };
}

/** The error of a field, which unfolds and folds back with its last text. */
function FieldError({ id, text }: { id: string; text: string | null }) {
  const [last, setLast] = useState(text);
  if (text !== null && text !== last) setLast(text);
  return (
    <div
      className={styles.errorSlot}
      data-open={text === null ? undefined : ""}
      aria-live="polite"
    >
      <div>
        {last === null ? null : (
          <p id={id} className={styles.error}>
            <span className={styles.errorIcon} aria-hidden="true">
              !
            </span>
            {last}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * The contact form of the home page. Without JavaScript it posts to the
 * server action and comes back on `#contact`; with JavaScript it checks the
 * fields first and sends without reloading.
 */
export function ContactForm({ locale }: { locale: AppLocale }) {
  const t = useTranslations("HomePage");
  const [serverState, formAction] = useActionState(
    sendContact,
    IDLE,
    `/${locale}#contact`,
  );
  const [clientState, setClientState] = useState<ContactState | null>(null);
  const [pending, startTransition] = useTransition();
  const shown = clientState ?? serverState;
  const values: ContactValues | null = "values" in shown ? shown.values : null;
  // Fields checked since then, when the visitor left them.
  const [checked, setChecked] = useState<ContactErrors>({});
  const errors: ContactErrors = {
    ...(shown.status === "invalid" ? shown.errors : {}),
    ...checked,
  };

  const [topic, setTopic] = useState(values?.topic || DEFAULT_TOPIC);
  const [formKey, setFormKey] = useState(0);
  const readyAt = useRef(0);
  const focusNext = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const press = useRef<ReturnType<typeof watchPress>>(undefined);

  useEffect(() => {
    const watched = watchPress();
    press.current = watched;
    return () => watched.stop();
  }, []);

  useEffect(() => {
    readyAt.current = performance.now();
    const fromUrl = topicFromSearch(location.search, locale);
    // oxlint-disable-next-line react/set-state-in-effect -- the URL is only read in the browser, so the page stays static.
    if (fromUrl) setTopic(fromUrl);
  }, [locale]);

  // After an action with JavaScript, move the focus to what changed: the
  // confirmation, the first field in error, the send button (enabled again)
  // after a general error, or the start of an emptied form.
  useEffect(() => {
    if (!focusNext.current) return;
    if (shown.status === "sent") {
      statusRef.current?.focus();
    } else if (shown.status === "invalid") {
      const first = FIELD_ORDER.find((field) => shown.errors[field]);
      if (first) {
        formRef.current?.querySelector<HTMLElement>(`[name=${first}]`)?.focus();
      } else {
        submitRef.current?.focus();
      }
    } else if (shown.status === "tooFast" || shown.status === "unavailable") {
      submitRef.current?.focus();
    } else if (shown.status === "idle") {
      formRef.current
        ?.querySelector<HTMLElement>("[name=topic]:checked")
        ?.focus();
    }
    focusNext.current = false;
  }, [shown]);

  function onBlur(event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { target } = event;
    const { form, name } = target;
    // Another window or tab took the focus: the visitor is still in the field.
    if (!form || document.activeElement === target) return;
    void loadChecks().then((validateContact) => {
      // Showing an error moves what is below. Wait for the end of a click, or
      // the button being pressed would slip away from under the mouse.
      press.current?.whenUp(() => {
        if (!target.isConnected) return;
        const found = validateContact(valuesFromForm(new FormData(form)));
        const field = FIELD_ORDER.find((known) => known === name);
        if (field) setChecked((all) => ({ ...all, [field]: found[field] }));
      });
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set(
      "elapsed",
      String(Math.round(performance.now() - readyAt.current)),
    );
    const submitted = valuesFromForm(form);
    focusNext.current = true;
    setChecked({});
    startTransition(async () => {
      const found = (await loadChecks())(submitted);
      if (Object.keys(found).length > 0) {
        startTransition(() =>
          setClientState({
            status: "invalid",
            values: submitted,
            errors: found,
          }),
        );
        return;
      }
      let next: ContactState;
      try {
        next = await sendContact(IDLE, form);
      } catch {
        next = { status: "unavailable", values: submitted };
      }
      startTransition(() => setClientState(next));
    });
  }

  function writeAnother(event: MouseEvent<HTMLAnchorElement>) {
    // A modified or non-primary click (new tab, new window…) is the browser's.
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    // With JavaScript, empty the form in place; the link reloads without it.
    event.preventDefault();
    focusNext.current = true;
    setClientState(IDLE);
    setChecked({});
    setTopic(topicFromSearch(location.search, locale) ?? DEFAULT_TOPIC);
    setFormKey((key) => key + 1);
  }

  if (shown.status === "sent") {
    return (
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- <output> is for computed results, not a confirmation holding a link.
      <div ref={statusRef} role="status" tabIndex={-1} className={styles.sent}>
        <span className={styles.tick} aria-hidden="true">
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12l5 5 9-10" />
          </svg>
        </span>
        <p className={styles.sentTitle}>{t("contactSentTitle")}</p>
        <p className={styles.sentBody}>{t("contactSentBody")}</p>
        {/* A plain link: without JavaScript, the full reload empties the form.
            The empty query ("?") makes the URL differ from the page's own
            (`/fr#contact` after a post), or the browser would only scroll. */}
        <a
          href={`/${locale}?#contact`}
          className={styles.another}
          onClick={writeAnother}
        >
          {t("contactAnother")}
        </a>
      </div>
    );
  }

  function fieldProps(field: "name" | "email" | "message") {
    const error = errors[field];
    return {
      id: `contact-${field}`,
      name: field,
      required: true,
      defaultValue: values?.[field] ?? "",
      className: styles.field,
      onFocus: () => void loadChecks(),
      onBlur,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? errorId(field) : undefined,
    };
  }

  function errorText(field: ContactField) {
    const code = errors[field];
    return (
      <FieldError
        id={errorId(field)}
        text={code ? t(errorKey(field, code)) : null}
      />
    );
  }

  const general =
    shown.status === "tooFast"
      ? t("contactTooFast")
      : shown.status === "unavailable"
        ? t("contactUnavailable")
        : null;

  return (
    <form
      key={formKey}
      ref={formRef}
      action={formAction}
      noValidate
      onSubmit={onSubmit}
      className={styles.form}
    >
      <fieldset
        className={styles.topics}
        aria-describedby={errors.topic ? errorId("topic") : undefined}
      >
        <legend className={styles.legend}>{t("contactTopicLegend")}</legend>
        <div className={styles.choices}>
          {TOPICS.map((value) => (
            <label
              key={value}
              className={value === topic ? styles.choiceOn : styles.choice}
            >
              <input
                type="radio"
                name="topic"
                value={value}
                checked={value === topic}
                onChange={() => setTopic(value)}
                required
                className={styles.radio}
              />
              {t(`contactTopics.${value}`)}
            </label>
          ))}
        </div>
        {errors.topic ? errorText("topic") : null}
      </fieldset>
      <div className={styles.pair}>
        <div className={styles.group}>
          <label htmlFor="contact-name" className={styles.label}>
            {t("contactName")}
          </label>
          <input {...fieldProps("name")} autoComplete="name" />
          {errorText("name")}
        </div>
        <div className={styles.group}>
          <label htmlFor="contact-email" className={styles.label}>
            {t("contactEmailLabel")}
          </label>
          <input {...fieldProps("email")} type="email" autoComplete="email" />
          {errorText("email")}
        </div>
      </div>
      <div className={styles.group}>
        <label htmlFor="contact-message" className={styles.label}>
          {t("contactMessage")}
        </label>
        <textarea {...fieldProps("message")} rows={5} />
        {errorText("message")}
      </div>
      <div className={styles.honeypot} aria-hidden="true">
        <label>
          {t("contactHoneypot")}
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <input type="hidden" name="locale" defaultValue={locale} />
      <input type="hidden" name="elapsed" defaultValue="" />
      {general ? (
        <p role="alert" className={styles.general}>
          <span className={styles.errorIcon} aria-hidden="true">
            !
          </span>
          {general}
        </p>
      ) : null}
      <div className={styles.footer}>
        <p className={styles.note}>
          {t("contactNote")}{" "}
          <Link href="/mentions-legales">{t("contactLegal")}</Link>
        </p>
        <button
          ref={submitRef}
          type="submit"
          disabled={pending}
          className={styles.submit}
        >
          {pending ? t("contactSending") : t("contactSubmit")}{" "}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </form>
  );
}

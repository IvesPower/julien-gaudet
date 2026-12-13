"use client";

import {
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
  validateContact,
  valuesFromForm,
} from "@/lib/contact";
import styles from "./contact-form.module.css";

const IDLE: ContactState = { status: "idle" };
const FIELD_ORDER: readonly ContactField[] = [
  "topic",
  "name",
  "email",
  "message",
];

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
  const errors: ContactErrors = shown.status === "invalid" ? shown.errors : {};

  const [topic, setTopic] = useState(values?.topic || DEFAULT_TOPIC);
  const [formKey, setFormKey] = useState(0);
  const readyAt = useRef(0);
  const focusNext = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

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

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set(
      "elapsed",
      String(Math.round(performance.now() - readyAt.current)),
    );
    const submitted = valuesFromForm(form);
    focusNext.current = true;
    const found = validateContact(submitted);
    if (Object.keys(found).length > 0) {
      setClientState({ status: "invalid", values: submitted, errors: found });
      return;
    }
    startTransition(async () => {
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
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? errorId(field) : undefined,
    };
  }

  function errorText(field: ContactField) {
    const code = errors[field];
    if (!code) return null;
    return (
      <p id={errorId(field)} className={styles.error}>
        <span className={styles.errorIcon} aria-hidden="true">
          !
        </span>
        {t(errorKey(field, code))}
      </p>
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
        {errorText("topic")}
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

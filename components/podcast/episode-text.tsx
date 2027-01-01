"use client";

import { Fragment, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { ExternalLink } from "@/components/ui/external-link";
import styles from "./episode-item.module.css";

/** The text of a paragraph, its web addresses turned into links. */
function withLinks(text: string) {
  return text.split(/(https?:\/\/\S+)/).map((part, index) =>
    // Every other part is an address: the split keeps what it matches.
    index % 2 === 1 ? (
      <ExternalLink key={part} href={part}>
        {part}
      </ExternalLink>
    ) : (
      <Fragment key={part}>{part}</Fragment>
    ),
  );
}

/**
 * The start of an episode's description, and a button to read it whole.
 * Without JavaScript the whole text is there, without the button (CSS).
 */
export function EpisodeText({
  title,
  excerpt,
  paragraphs,
}: {
  title: string;
  excerpt: string;
  paragraphs: string[];
}) {
  const t = useTranslations("PodcastPage");
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  if (excerpt === paragraphs.join(" ")) {
    return (
      <p className={styles.excerpt} lang="fr">
        {excerpt}
      </p>
    );
  }

  const toggle = () => {
    flushSync(() => setOpen(!open));
    // The button moved up with the end of the text: keep it on screen.
    if (open) button.current?.scrollIntoView({ block: "nearest" });
  };
  const action = open ? t("readLess") : t("readMore");
  return (
    <>
      <p
        className={`${styles.excerpt} ${styles.short}`}
        lang="fr"
        hidden={open}
      >
        {excerpt}
      </p>
      <div id={id} className={styles.full} lang="fr" hidden={!open}>
        {paragraphs.map((text) => (
          <p key={text} className={styles.excerpt}>
            {withLinks(text)}
          </p>
        ))}
      </div>
      <button
        ref={button}
        type="button"
        className={styles.more}
        aria-expanded={open}
        aria-controls={id}
        aria-label={t("readLabel", { action, title })}
        onClick={toggle}
      >
        {action}
      </button>
    </>
  );
}

import type { ComponentProps } from "react";
import type { MDXContent } from "mdx/types";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedProject } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import { ExternalLink } from "@/components/ui/external-link";
import { GithubIcon } from "@/components/ui/github-icon";
import panel from "@/components/ui/panel.module.css";
import styles from "./project-article.module.css";

/** Interface texts of a project, already translated in the page language. */
export type ProjectLabels = {
  status: string;
  install: string;
  installLater: string;
  platforms: string;
  platformNames: string[];
  stack: string;
  license: string;
  github: string;
};

/** The key points of the MDX body, drawn as in the other panels. */
const bodyComponents = {
  ul: ({ children }: ComponentProps<"ul">) => (
    <ul className={panel.points}>{children}</ul>
  ),
};

/** A project in full, as a rust and white block, with an anchor equal to its slug. */
export function ProjectArticle({
  project,
  locale,
  labels,
  Body,
}: {
  project: ResolvedProject;
  locale: AppLocale;
  labels: ProjectLabels;
  Body: MDXContent;
}) {
  const headingId = `${project.slug}-title`;
  return (
    <article
      id={project.slug}
      aria-labelledby={headingId}
      className={styles.card}
    >
      <header className={styles.band}>
        <div className={styles.top}>
          <span className={styles.icon} aria-hidden="true">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5.5l-3 13" />
            </svg>
          </span>
          <p className={styles.status}>{labels.status}</p>
        </div>
        <h2 id={headingId} className={panel.title}>
          {project.name}
        </h2>
        {/* Only the content may be a French fallback: the labels around it are
          always in the page language. */}
        <p lang={langAttr(project.tagline, locale)} className={styles.tagline}>
          {project.tagline.text}
        </p>
      </header>
      <div className={styles.detail}>
        <div lang={langAttr({ lang: project.contentLocale }, locale)}>
          <Body components={bodyComponents} />
        </div>
        <section
          className={styles.install}
          aria-labelledby={`${project.slug}-install`}
        >
          <h3 id={`${project.slug}-install`} className={styles.installLabel}>
            {labels.install}
          </h3>
          {project.install ? (
            // Focusable so a keyboard can scroll a command longer than the card.
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            <code className={styles.command} tabIndex={0}>
              {project.install}
            </code>
          ) : (
            <p className={styles.installLater}>{labels.installLater}</p>
          )}
        </section>
        <dl className={styles.details}>
          <dt>{labels.platforms}</dt>
          <dd>{labels.platformNames.join(" · ")}</dd>
          <dt>{labels.stack}</dt>
          <dd>{project.stack.join(" · ")}</dd>
          <dt>{labels.license}</dt>
          <dd>{project.license}</dd>
        </dl>
        <ExternalLink href={project.repo} className={styles.github}>
          <GithubIcon />
          {labels.github}
          <span aria-hidden="true">↗</span>
        </ExternalLink>
      </div>
    </article>
  );
}

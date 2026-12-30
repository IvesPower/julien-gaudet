import { getTranslations } from "next-intl/server";
import { ExperienceEntry } from "@/components/experience/experience-entry";
import {
  ExplorerCards,
  ExplorerControls,
  ExplorerRoot,
  ExplorerItem,
} from "@/components/ui/explorer";
import { ExperienceRail } from "@/components/experience/experience-rail";
import { ExperienceStrip } from "@/components/experience/experience-strip";
import { getExperiences, getProfile } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import styles from "@/components/ui/explorer-page.module.css";
import { ExternalLink } from "@/components/ui/external-link";

export function generateMetadata({ params }: PageProps<"/[locale]/parcours">) {
  return pageMetadata(params, "ExperiencePage", "/parcours");
}

export default async function Page({
  params,
}: PageProps<"/[locale]/parcours">) {
  const locale = await resolveLocale(params);
  const [t, experiences, profile] = await Promise.all([
    getTranslations("ExperiencePage"),
    getExperiences(locale),
    getProfile(),
  ]);
  const groups = [
    { key: "work", label: t("groups.work"), entries: experiences.work },
    {
      key: "freelance",
      label: t("groups.freelance"),
      entries: experiences.freelance,
    },
    {
      key: "education",
      label: t("groups.education"),
      entries: experiences.education,
    },
  ] as const;
  const slugs = groups.flatMap((g) => g.entries.map((e) => e.slug));

  return (
    <ExplorerRoot
      slugs={slugs}
      labels={{
        cards: t("cards"),
        previous: t("previous"),
        next: t("next"),
      }}
      className={styles.page}
    >
      <div className={styles.side}>
        <h1 className={styles.title}>{t("title")}</h1>
        <p className={styles.intro}>{t("intro")}</p>
        <p className={styles.links}>
          <ExternalLink href={profile.linkedin} className={styles.external}>
            {t("linkedin")}
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
            </svg>
          </ExternalLink>
        </p>
        <ExperienceRail groups={groups} locale={locale} />
      </div>
      <ExperienceStrip groups={groups} locale={locale} />
      <div className={styles.pageControls}>
        <ExplorerControls tone="page" />
      </div>
      <ExplorerCards className={styles.panel}>
        <div className={styles.bandControls}>
          <ExplorerControls tone="band" />
        </div>
        {groups.map(({ key, label, entries }) => (
          <section
            key={key}
            className={styles.group}
            aria-labelledby={`group-${key}`}
          >
            <h2 id={`group-${key}`} className={styles.groupTitle}>
              {label}
            </h2>
            <ol className={styles.entries}>
              {entries.map((entry) => (
                <ExplorerItem
                  key={entry.slug}
                  slug={entry.slug}
                  className={styles.entry}
                >
                  <ExperienceEntry entry={entry} locale={locale} />
                </ExplorerItem>
              ))}
            </ol>
          </section>
        ))}
      </ExplorerCards>
    </ExplorerRoot>
  );
}

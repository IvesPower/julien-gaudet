import { getTranslations } from "next-intl/server";
import { TalkArticle } from "@/components/talks/talk-article";
import {
  TalkCards,
  TalkControls,
  TalkItem,
  TalksExplorer,
} from "@/components/talks/talks-explorer";
import { TalksRail } from "@/components/talks/talks-rail";
import { TalksStrip } from "@/components/talks/talks-strip";
import { getPathname } from "@/i18n/navigation";
import { getProfile, getTalks } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import { getSiteUrl } from "@/lib/site-url";
import { jsonLdScript, talkEventsJsonLd } from "@/lib/structured-data";
import styles from "./page.module.css";
import { ExternalLink } from "@/components/ui/external-link";

// Regenerated daily so a talk moves from "upcoming" to "past" by itself.
export const revalidate = 86400;

export function generateMetadata({
  params,
}: PageProps<"/[locale]/conferences">) {
  return pageMetadata(params, "TalksPage", "/conferences");
}

export default async function Page({
  params,
}: PageProps<"/[locale]/conferences">) {
  const locale = await resolveLocale(params);
  const [t, talks, profile] = await Promise.all([
    getTranslations("TalksPage"),
    getTalks(locale),
    getProfile(),
  ]);
  const pageUrl = `${getSiteUrl().origin}${getPathname({ locale, href: "/conferences" })}`;
  // Talks come upcoming first, so the rail order is the page order.
  const indexed = talks.map((talk, index) => ({ talk, index }));
  const groups = [
    {
      id: "upcoming",
      label: t("upcoming"),
      talks: indexed.filter(({ talk }) => talk.upcoming),
    },
    {
      id: "past",
      label: t("past"),
      talks: indexed.filter(({ talk }) => !talk.upcoming),
    },
  ].filter((group) => group.talks.length > 0);
  const anchors = talks.map((talk) => ({
    slug: talk.slug,
    sessions: talk.sessions.map((session) => session.slug),
    featured: talk.featured,
  }));

  return (
    <TalksExplorer talks={anchors} className={styles.page}>
      <div className={styles.side}>
        <h1 className={styles.title}>{t("heading")}</h1>
        <p className={styles.intro}>{t("intro")}</p>
        {profile.sessionize ? (
          <p className={styles.links}>
            <ExternalLink href={profile.sessionize} className={styles.external}>
              {t("sessionize")}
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
        ) : null}
        <TalksRail groups={groups} locale={locale} />
      </div>
      <TalksStrip groups={groups} locale={locale} />
      <div className={styles.pageControls}>
        <TalkControls tone="page" />
      </div>
      <TalkCards className={styles.panel}>
        <div className={styles.bandControls}>
          <TalkControls tone="band" />
        </div>
        {groups.map((group) => (
          <section
            key={group.id}
            className={styles.group}
            aria-labelledby={`talks-${group.id}`}
          >
            <h2 id={`talks-${group.id}`} className={styles.groupTitle}>
              {group.label}
            </h2>
            <ol className={styles.talks}>
              {group.talks.map(({ talk, index }) => (
                <TalkItem key={talk.slug} index={index} className={styles.talk}>
                  <TalkArticle talk={talk} index={index} locale={locale} />
                </TalkItem>
              ))}
            </ol>
          </section>
        ))}
      </TalkCards>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(talkEventsJsonLd(talks, pageUrl, getSiteUrl())),
        }}
      />
    </TalksExplorer>
  );
}

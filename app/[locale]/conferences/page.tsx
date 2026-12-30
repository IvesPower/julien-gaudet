import { getTranslations } from "next-intl/server";
import { TalkSession } from "@/components/talks/talk-session";
import { TalksRail, TalksStrip } from "@/components/talks/talks-menu";
import {
  ExplorerCards,
  ExplorerControls,
  ExplorerItem,
  ExplorerRoot,
} from "@/components/ui/explorer";
import { getPathname } from "@/i18n/navigation";
import { getProfile, getTalks } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import { getSiteUrl } from "@/lib/site-url";
import { jsonLdScript, talkEventsJsonLd } from "@/lib/structured-data";
import styles from "@/components/ui/explorer-page.module.css";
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
  const slugs = talks.flatMap((talk) => talk.sessions.map((x) => x.slug));
  // The anchor of a talk opens its featured session.
  const aliases = Object.fromEntries(
    talks.flatMap(({ slug, sessions, featured }) => {
      const session = sessions[featured];
      return session ? [[slug, session.slug]] : [];
    }),
  );

  return (
    <ExplorerRoot
      slugs={slugs}
      aliases={aliases}
      labels={{
        cards: t("cards"),
        previous: t("previous"),
        next: t("next"),
      }}
      className={styles.page}
    >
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
        <TalksRail talks={talks} locale={locale} />
      </div>
      <TalksStrip talks={talks} locale={locale} />
      <div className={styles.pageControls}>
        <ExplorerControls tone="page" />
      </div>
      <ExplorerCards className={styles.panel}>
        <div className={styles.bandControls}>
          <ExplorerControls tone="band" />
        </div>
        {talks.map((talk) => (
          <section
            key={talk.slug}
            id={talk.slug}
            className={styles.group}
            aria-labelledby={`${talk.slug}-title`}
          >
            <h2
              id={`${talk.slug}-title`}
              className={styles.groupTitle}
              lang={langAttr(talk.title, locale)}
            >
              {talk.title.text}
            </h2>
            <ol className={styles.entries}>
              {talk.sessions.map((session) => (
                <ExplorerItem
                  key={session.slug}
                  slug={session.slug}
                  className={styles.entry}
                >
                  <TalkSession talk={talk} session={session} locale={locale} />
                </ExplorerItem>
              ))}
            </ol>
          </section>
        ))}
      </ExplorerCards>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(talkEventsJsonLd(talks, pageUrl, getSiteUrl())),
        }}
      />
    </ExplorerRoot>
  );
}

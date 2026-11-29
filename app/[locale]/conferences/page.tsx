import { getTranslations } from "next-intl/server";
import { TalkArticle } from "@/components/talk-article";
import { getPathname } from "@/i18n/navigation";
import { getProfile, getTalks } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import { getSiteUrl } from "@/lib/site-url";
import { jsonLdScript, talkEventsJsonLd } from "@/lib/structured-data";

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
  const upcoming = talks.filter((talk) => talk.upcoming);
  const past = talks.filter((talk) => !talk.upcoming);
  const pageUrl = `${getSiteUrl().origin}${getPathname({ locale, href: "/conferences" })}`;
  const groups = [
    { id: "upcoming", title: t("upcoming"), talks: upcoming },
    { id: "past", title: t("past"), talks: past },
  ].filter((group) => group.talks.length > 0);

  return (
    <>
      <h1>{t("heading")}</h1>
      <p>{t("intro")}</p>
      {profile.sessionize ? (
        <p>
          <a href={profile.sessionize}>{t("sessionize")}</a>
        </p>
      ) : null}
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`talks-${group.id}`}>
          <h2 id={`talks-${group.id}`}>{group.title}</h2>
          {group.talks.map((talk) => (
            <TalkArticle key={talk.slug} talk={talk} locale={locale} />
          ))}
        </section>
      ))}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(talkEventsJsonLd(talks, pageUrl)),
        }}
      />
    </>
  );
}

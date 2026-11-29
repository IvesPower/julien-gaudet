import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedTalkLink, ResolvedTalkSession } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import { PhotoFigure } from "./photo-figure";

/**
 * A session date as an `Intl` long date. The authored precision is kept: a
 * year, a month, a day, or a day with a time (Paris time, shown as written).
 */
function formatSessionDate(date: string, locale: AppLocale): string {
  const [day = "", time] = date.split("T");
  const options: Intl.DateTimeFormatOptions =
    day.length === 4
      ? { year: "numeric" }
      : day.length === 7
        ? { year: "numeric", month: "long" }
        : { dateStyle: "long" };
  const formatted = new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: "UTC",
  }).format(new Date(day.length === 4 ? `${day}-01-01` : day));
  return time ? `${formatted} ${time}` : formatted;
}

/** The link text: the authored label for `other`, else the message for its kind. */
function linkLabel(
  link: ResolvedTalkLink,
  t: Awaited<ReturnType<typeof getTranslations<"TalksPage">>>,
  locale: AppLocale,
): ReactNode {
  if (link.kind !== "other") return t(`links.${link.kind}`);
  if (!link.label) return link.url;
  return <span lang={langAttr(link.label, locale)}>{link.label.text}</span>;
}

/** One time a talk was (or will be) given, with its anchor (the session slug). */
export async function TalkSession({
  session,
  locale,
}: {
  session: ResolvedTalkSession;
  locale: AppLocale;
}) {
  const t = await getTranslations({ locale, namespace: "TalksPage" });
  const speakers =
    session.coSpeakers.length > 0
      ? t("with", {
          names: new Intl.ListFormat(locale, { type: "conjunction" }).format(
            session.coSpeakers,
          ),
        })
      : t("solo");
  const language =
    session.language && session.language !== locale
      ? t("givenIn", {
          language:
            new Intl.DisplayNames(locale, { type: "language" }).of(
              session.language,
            ) ?? session.language,
        })
      : undefined;

  return (
    <li id={session.slug}>
      {session.title ? (
        <h4 lang={langAttr(session.title, locale)}>{session.title.text}</h4>
      ) : null}
      <p lang={langAttr(session.event, locale)}>{session.event.text}</p>
      <p>{t(`formats.${session.format}`)}</p>
      <p>
        <time dateTime={session.date}>
          {formatSessionDate(session.date, locale)}
        </time>
      </p>
      <p lang={langAttr(session.place, locale)}>{session.place.text}</p>
      <p>{speakers}</p>
      {language ? <p>{language}</p> : null}
      {session.note ? (
        <p lang={langAttr(session.note, locale)}>{session.note.text}</p>
      ) : null}
      {session.links.length > 0 ? (
        <ul>
          {session.links.map((link) => (
            <li key={`${link.kind}-${link.url}`}>
              <a href={link.url}>{linkLabel(link, t, locale)}</a>
            </li>
          ))}
        </ul>
      ) : null}
      {session.photos.map((photo) => (
        <PhotoFigure
          key={photo.id}
          photo={photo}
          locale={locale}
          priority={false}
        />
      ))}
    </li>
  );
}

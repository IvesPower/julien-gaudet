import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type {
  ResolvedTalk,
  ResolvedTalkLink,
  ResolvedTalkSession,
} from "@/lib/content";
import { formatSessionDate } from "@/lib/format-session-date";
import { langAttr } from "@/lib/lang-attr";
import { ExternalLink } from "@/components/ui/external-link";
import { OrgMark } from "@/components/ui/org-mark";
import { SessionPhotos } from "./session-photos";
import { TalkPhoto, TalkPhotoCredit } from "./talk-photo";
import styles from "./talk-session.module.css";

type Translator = Awaited<ReturnType<typeof getTranslations<"TalksPage">>>;

/** The link text: the authored label for `other`, else the message for its kind. */
function linkLabel(
  link: ResolvedTalkLink,
  t: Translator,
  locale: AppLocale,
): ReactNode {
  if (link.kind !== "other") return t(`links.${link.kind}`);
  if (!link.label) return link.url;
  return <span lang={langAttr(link.label, locale)}>{link.label.text}</span>;
}

/** Replays and tickets are the main action of a session. */
const primaryKinds = new Set<ResolvedTalkLink["kind"]>(["replay", "tickets"]);

/**
 * One time a talk was (or will be) given: a rust band (event, date, title),
 * the detail (speakers, abstract, links), then the photos if there are any.
 */
export async function TalkSession({
  talk,
  session,
  locale,
}: {
  talk: ResolvedTalk;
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
    <article id={session.slug} className={styles.session}>
      <header className={styles.band}>
        <div className={styles.top}>
          <OrgMark mark={session} size="panel" />
          {session.upcoming ? (
            <span className={styles.soon}>{t("upcoming")}</span>
          ) : null}
        </div>
        <p className={styles.kicker}>
          {t(`formats.${session.format}`)}
          {" · "}
          <time dateTime={session.date}>
            {formatSessionDate(session.date, locale)}
          </time>
        </p>
        <h3 className={styles.title} lang={langAttr(talk.title, locale)}>
          {talk.title.text}
        </h3>
        {session.title ? (
          <p
            className={styles.sessionTitle}
            lang={langAttr(session.title, locale)}
          >
            {session.title.text}
          </p>
        ) : null}
        <p className={styles.place}>
          <span lang={langAttr(session.event, locale)}>
            {session.event.text}
          </span>
          {" · "}
          <span lang={langAttr(session.place, locale)}>
            {session.place.text}
          </span>
        </p>
      </header>
      <div className={styles.detail}>
        <div className={styles.text}>
          <p className={styles.meta}>
            {speakers}
            {language ? ` · ${language}` : null}
          </p>
          {session.note ? (
            <p className={styles.meta} lang={langAttr(session.note, locale)}>
              {session.note.text}
            </p>
          ) : null}
          <p className={styles.abstract} lang={langAttr(talk.abstract, locale)}>
            {talk.abstract.text}
          </p>
        </div>
        {session.links.length > 0 ? (
          <ul className={styles.links}>
            {session.links.map((link) => (
              <li key={`${link.kind}-${link.url}`}>
                <ExternalLink
                  href={link.url}
                  className={
                    primaryKinds.has(link.kind)
                      ? styles.linkPrimary
                      : styles.link
                  }
                >
                  {linkLabel(link, t, locale)}
                  <span aria-hidden="true">↗</span>
                </ExternalLink>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {session.photos.length > 0 ? (
        <SessionPhotos
          credits={session.photos.map((photo) =>
            photo.credit ? (
              <TalkPhotoCredit key={photo.id} photo={photo} />
            ) : null,
          )}
          thumbs={session.photos.map((photo) => ({
            src: photo.src,
            width: photo.width,
            height: photo.height,
            blurDataURL: photo.blurDataURL,
          }))}
        >
          {session.photos.map((photo) => (
            <TalkPhoto key={photo.id} photo={photo} />
          ))}
        </SessionPhotos>
      ) : null}
    </article>
  );
}

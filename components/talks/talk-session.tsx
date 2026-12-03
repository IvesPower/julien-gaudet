import type { ReactNode } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedTalkLink, ResolvedTalkSession } from "@/lib/content";
import { formatSessionDate } from "@/lib/format-session-date";
import { langAttr } from "@/lib/lang-attr";
import { ExternalLink } from "@/components/ui/external-link";
import { SessionPhotos } from "./session-photos";
import { TalkPhoto, TalkPhotoCredit } from "./talk-photo";
import styles from "./talk-article.module.css";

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

/** The presentation icon of the mockup's panel. */
function StageIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M12 16v4M8 20h8M7 12l3-3 2 2 4-4" />
    </svg>
  );
}

/**
 * One time a talk was (or will be) given: a dark stage (photos or the
 * lectern avatar, event) and a white card (date, place, speakers, links).
 * The `<li>` and its anchor come from `SessionItem`.
 */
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
    <>
      <div className={styles.stage}>
        <div className={styles.top}>
          <span className={styles.icon}>
            <StageIcon />
          </span>
          {session.upcoming ? (
            <span className={styles.soon}>{t("upcoming")}</span>
          ) : null}
        </div>
        {session.photos.length > 0 ? (
          <SessionPhotos
            className={styles.media}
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
        ) : (
          <div className={styles.avatarMedia}>
            <Image
              src="/avatars/stage.webp"
              width={1183}
              height={1312}
              alt={t("avatarStageAlt")}
              className={styles.avatar}
              sizes="(min-width: 761px) 400px, 60vw"
            />
          </div>
        )}
        <div className={styles.caption}>
          <p className={styles.event}>
            <span lang={langAttr(session.event, locale)}>
              {session.event.text}
            </span>
            {" · "}
            {t(`formats.${session.format}`)}
          </p>
          {session.title ? (
            <h4
              className={styles.sessionTitle}
              lang={langAttr(session.title, locale)}
            >
              {session.title.text}
            </h4>
          ) : null}
        </div>
      </div>
      <div className={styles.card}>
        <div className={styles.meta}>
          <p>
            <time dateTime={session.date}>
              {formatSessionDate(session.date, locale)}
            </time>
            {" · "}
            <span lang={langAttr(session.place, locale)}>
              {session.place.text}
            </span>
            {" · "}
            {speakers}
          </p>
          {language ? <p>{language}</p> : null}
          {session.note ? (
            <p lang={langAttr(session.note, locale)}>{session.note.text}</p>
          ) : null}
        </div>
        {/* Always rendered: in the panel it is the white cell on the right,
            even for a session without links yet. */}
        <div className={styles.actions}>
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
      </div>
    </>
  );
}

import type { AppLocale } from "@/i18n/routing";
import type { ResolvedTalk } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import { TalkSession } from "./talk-session";

/** A talk: its title and abstract, then each session it was given in. */
export function TalkArticle({
  talk,
  locale,
}: {
  talk: ResolvedTalk;
  locale: AppLocale;
}) {
  return (
    <article id={talk.slug}>
      <h3 lang={langAttr(talk.title, locale)}>{talk.title.text}</h3>
      <p lang={langAttr(talk.abstract, locale)}>{talk.abstract.text}</p>
      <ul>
        {talk.sessions.map((session) => (
          <TalkSession key={session.slug} session={session} locale={locale} />
        ))}
      </ul>
    </article>
  );
}

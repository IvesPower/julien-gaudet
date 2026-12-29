import { useTranslations } from "next-intl";
import { ExternalLink } from "@/components/ui/external-link";
import type { AppLocale } from "@/i18n/routing";
import { langAttr } from "@/lib/lang-attr";
import type {
  ResolvedRecapYear,
  ResolvedRecoItem,
} from "@/lib/recommendations";
import { FilmList, Podium, PosterRow } from "./ranked-films";
import { RatingStars } from "./rating-stars";
import styles from "./recap.module.css";

/** Films of the top on the podium, then as posters; the rest is folded. */
const PODIUM = 3;
const POSTERS = 10;

function FavoriteList({
  items,
  locale,
}: {
  items: ResolvedRecoItem[];
  locale: AppLocale;
}) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.url}>
          <ExternalLink href={item.url} lang={langAttr(item.title, locale)}>
            {item.title.text}
          </ExternalLink>{" "}
          <span className={styles.year}>{item.creator}</span>{" "}
          <RatingStars rating={item.rating} />
        </li>
      ))}
    </ul>
  );
}

/** The recap of a year: ranked films, catch-ups, then favorites by category. */
export function YearRecap({
  recap,
  locale,
}: {
  recap: ResolvedRecapYear;
  locale: AppLocale;
}) {
  const t = useTranslations("RecommendationsPage");
  const { topFilms, catchUps, filmFavorites, favorites } = recap;
  const posters = topFilms?.slice(0, POSTERS) ?? [];
  const more = topFilms?.slice(POSTERS) ?? [];
  const lists = [
    ["film", topFilms ? [] : filmFavorites],
    ["book", favorites.book],
    ["series", favorites.series],
    ["game", favorites.game],
  ] as const;
  return (
    <>
      {posters.length > 0 && (
        <>
          <h3 className={styles.subheading}>{t("topFilms")}</h3>
          <Podium films={posters.slice(0, PODIUM)} />
          {posters.length > PODIUM && (
            <PosterRow films={posters.slice(PODIUM)} />
          )}
        </>
      )}
      {more.length > 0 && (
        <details className={styles.more} data-enter="">
          <summary>
            {t("topFilmsMore", {
              from: more[0]?.rank ?? 0,
              to: more.at(-1)?.rank ?? 0,
            })}
          </summary>
          <FilmList films={more} />
        </details>
      )}
      {catchUps && catchUps.length > 0 && (
        <div data-enter="">
          <h3 className={styles.subheading}>{t("catchUps")}</h3>
          <FilmList films={catchUps} />
        </div>
      )}
      {lists.map(
        ([category, items]) =>
          items.length > 0 && (
            <div key={category} data-enter="">
              <h3 className={styles.subheading}>
                {t(`yearFavorites.${category}`)}
              </h3>
              <FavoriteList items={items} locale={locale} />
            </div>
          ),
      )}
    </>
  );
}

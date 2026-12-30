import { useTranslations } from "next-intl";
import { ExternalLink } from "@/components/ui/external-link";
import type { AppLocale } from "@/i18n/routing";
import { langAttr } from "@/lib/lang-attr";
import type {
  ResolvedRecapYear,
  ResolvedRecoItem,
} from "@/lib/recommendations";
import { RankedFilms } from "./ranked-films";
import { RatingStars } from "./rating-stars";
import styles from "./recap.module.css";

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

/** The top of a year: ranked films, then its favorites by category. */
export function YearTop({
  recap,
  locale,
}: {
  recap: ResolvedRecapYear;
  locale: AppLocale;
}) {
  const t = useTranslations("RecommendationsPage");
  const { topFilms, filmFavorites, favorites } = recap;
  const lists = [
    ["film", topFilms ? [] : filmFavorites],
    ["book", favorites.book],
    ["series", favorites.series],
    ["game", favorites.game],
  ] as const;
  return (
    <>
      {topFilms && (
        <>
          <h3 className={styles.subheading}>{t("topFilms")}</h3>
          <RankedFilms films={topFilms} podium />
        </>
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

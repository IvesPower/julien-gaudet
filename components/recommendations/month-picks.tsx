import Image from "next/image";
import { useTranslations } from "next-intl";
import { ExternalLink } from "@/components/ui/external-link";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedRecoMonth } from "@/lib/recommendations";
import { PickCard } from "./pick-card";
import styles from "./picks.module.css";

/** One month: the favorites in large, then the other picks and the playlist. */
export function MonthPicks({
  month,
  locale,
}: {
  month: ResolvedRecoMonth;
  locale: AppLocale;
}) {
  const t = useTranslations("RecommendationsPage");
  const card = (item: ResolvedRecoMonth["others"][number]) => (
    <PickCard key={item.id} item={item} month={month.month} locale={locale} />
  );
  return (
    <>
      {month.favorites.length > 0 && (
        <div
          className={
            // One or two favorites lie flat; more stand side by side.
            month.favorites.length > 2 ? styles.favorites : styles.favoritesWide
          }
        >
          {month.favorites.map(card)}
        </div>
      )}
      <div className={styles.others}>
        {month.others.map(card)}
        {month.playlist && (
          <div className={styles.playlist}>
            <Image
              className={styles.cover}
              src={month.playlist.cover.src}
              alt=""
              width={month.playlist.cover.width}
              height={month.playlist.cover.height}
              quality={90}
              sizes="96px"
            />
            <div className={styles.body}>
              <h3 className={styles.title}>{t("playlist")}</h3>
              <ExternalLink href={month.playlist.url}>
                {t("listen")}
              </ExternalLink>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

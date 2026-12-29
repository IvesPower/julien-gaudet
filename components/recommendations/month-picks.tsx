import type { AppLocale } from "@/i18n/routing";
import type { ResolvedRecoMonth } from "@/lib/recommendations";
import { PickCard } from "./pick-card";
import { PlaylistCard } from "./playlist-card";
import styles from "./picks.module.css";

/** One month: the favorites in large, then the other picks and the playlist. */
export function MonthPicks({
  month,
  locale,
}: {
  month: ResolvedRecoMonth;
  locale: AppLocale;
}) {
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
      <div className={styles.others}>{month.others.map(card)}</div>
      {month.playlist && (
        <PlaylistCard
          playlist={month.playlist}
          month={month.month}
          locale={locale}
        />
      )}
    </>
  );
}

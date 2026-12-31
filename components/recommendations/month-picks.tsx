import type { AppLocale } from "@/i18n/routing";
import type { ResolvedRecoMonth } from "@/lib/recommendations";
import { PickCard } from "./pick-card";
import { PlaylistCard } from "./playlist-card";
import styles from "./picks.module.css";

/** One month: the favorites in large, then the other picks and the playlist. */
export function MonthPicks({
  month,
  locale,
  first = false,
}: {
  month: ResolvedRecoMonth;
  locale: AppLocale;
  /** True for the month shown on arrival. */
  first?: boolean;
}) {
  const firstPick = first ? (month.favorites[0] ?? month.others[0]) : undefined;
  const card = (item: ResolvedRecoMonth["others"][number]) => (
    <PickCard
      key={item.id}
      item={item}
      month={month.month}
      locale={locale}
      first={item === firstPick}
    />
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

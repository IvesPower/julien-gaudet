import type { AppLocale } from "@/i18n/routing";
import type { ResolvedRecoMonth } from "@/lib/recommendations";
import { PickCard } from "./pick-card";
import { PlaylistCard } from "./playlist-card";
import styles from "./picks.module.css";

/** One or two favorites lie flat, three fill one line, more go by four. */
function favoritesLayout(count: number) {
  if (count < 3) return styles.favoritesWide;
  return count === 3 ? styles.favoritesThree : styles.favorites;
}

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
        <div className={favoritesLayout(month.favorites.length)}>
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

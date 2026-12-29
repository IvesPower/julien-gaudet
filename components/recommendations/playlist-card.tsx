import Image from "next/image";
import { useTranslations } from "next-intl";
import { ExternalLink } from "@/components/ui/external-link";
import type { AppLocale } from "@/i18n/routing";
import { monthName } from "@/lib/month-label";
import type { ResolvedRecoMonth } from "@/lib/recommendations";
import { KindTag } from "./kind-tag";
import styles from "./playlist-card.module.css";

/** The playlist closing a month, drawn as a record in its sleeve. */
export function PlaylistCard({
  playlist,
  month,
  locale,
}: {
  playlist: NonNullable<ResolvedRecoMonth["playlist"]>;
  month: string;
  locale: AppLocale;
}) {
  const t = useTranslations("RecommendationsPage");
  const { name, vowel } = monthName(month, locale);
  return (
    <div className={styles.card} data-enter="">
      <div className={styles.record}>
        <span className={styles.disc} />
        <Image
          className={styles.sleeve}
          src={playlist.cover.src}
          alt=""
          width={playlist.cover.width}
          height={playlist.cover.height}
          quality={90}
          sizes="220px"
        />
      </div>
      <div>
        <KindTag kind="music">{t("playlistTag")}</KindTag>
        <h2 className={styles.title}>
          {t("playlist", { month: name, vowel: String(vowel) })}
        </h2>
        <ExternalLink href={playlist.url} className={styles.listen}>
          {t("listen")}
        </ExternalLink>
      </div>
    </div>
  );
}

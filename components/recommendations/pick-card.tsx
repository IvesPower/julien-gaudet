import Image from "next/image";
import { useTranslations } from "next-intl";
import { ExternalLink } from "@/components/ui/external-link";
import type { AppLocale } from "@/i18n/routing";
import { langAttr } from "@/lib/lang-attr";
import type { ResolvedRecoItem, RecoVerdict } from "@/lib/recommendations";
import { KindTag } from "./kind-tag";
import { RatingStars } from "./rating-stars";
import styles from "./picks.module.css";

const verdictKeys = {
  favorite: "verdict.favorite",
  recommended: "verdict.recommended",
  "not-recommended": "verdict.notRecommended",
} as const satisfies Record<RecoVerdict, string>;

/**
 * A pick with its cover, rating, verdict and Julien's sentence: a large clay
 * card for a favorite, a small one for the others.
 */
export function PickCard({
  item,
  month,
  locale,
}: {
  item: ResolvedRecoItem;
  month: string;
  locale: AppLocale;
}) {
  const t = useTranslations("RecommendationsPage");
  const headingId = `${month}-${item.id}`;
  const favorite = item.verdict === "favorite";
  return (
    <article
      className={favorite ? styles.favorite : styles.pick}
      aria-labelledby={headingId}
    >
      <Image
        className={styles.cover}
        src={item.cover.src}
        alt={t("coverAlt", { title: item.title.text })}
        width={item.cover.width}
        height={item.cover.height}
        quality={90}
        sizes={favorite ? "(max-width: 760px) 90vw, 280px" : "96px"}
      />
      <div className={styles.body}>
        <KindTag kind={item.category}>{t(`category.${item.category}`)}</KindTag>
        <h3
          id={headingId}
          className={styles.title}
          lang={langAttr(item.title, locale)}
        >
          <ExternalLink href={item.url}>{item.title.text}</ExternalLink>
        </h3>
        <p className={styles.meta}>
          {[item.creator, item.platform, item.year].filter(Boolean).join(" · ")}
        </p>
        <p className={styles.rating}>
          <RatingStars rating={item.rating} />
          <span
            className={
              item.verdict === "not-recommended" ? styles.stampNo : styles.stamp
            }
          >
            {t(verdictKeys[item.verdict])}
          </span>
        </p>
        {item.note && (
          <p className={styles.note} lang={langAttr(item.note, locale)}>
            {item.note.text}
          </p>
        )}
      </div>
    </article>
  );
}

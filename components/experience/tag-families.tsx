import { useId } from "react";
import { useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import type { ResolvedTagFamily } from "@/lib/content";
import { langAttr } from "@/lib/lang-attr";
import { TagIcon } from "./tag-icon";
import styles from "./tag-families.module.css";

/** The tags of an entry, each family under its written name. */
export function TagFamilies({
  families,
  locale,
}: {
  families: readonly ResolvedTagFamily[];
  locale: AppLocale;
}) {
  const t = useTranslations("ExperiencePage.tagFamilies");
  const id = useId();
  return families.map(({ family, tags }) => (
    <div key={family}>
      <p id={`${id}-${family}`} className={styles.label}>
        {t(family)}
      </p>
      <ul className={styles.tags} aria-labelledby={`${id}-${family}`}>
        {tags.map(({ label, mark }) => (
          <li key={label.text} className={styles.tag}>
            <span className={styles[family]} aria-hidden="true">
              {"icon" in mark ? <TagIcon name={mark.icon} /> : mark.short}
            </span>
            <span lang={langAttr(label, locale)}>{label.text}</span>
          </li>
        ))}
      </ul>
    </div>
  ));
}

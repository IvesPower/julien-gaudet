import { ExplorerStripLink, ExplorerStripPill } from "./explorer";
import { OrgMark } from "./org-mark";
import styles from "./phone-cards.module.css";

export type StripGroup = {
  id: string;
  label: string;
  /** Language of the label, when it is not the page's. */
  lang?: string;
  items: ReadonlyArray<{
    slug: string;
    mark: { logo?: string; monogram: string };
    /** Read aloud: the logo is decorative. */
    name: string;
    lang?: string;
  }>;
};

/**
 * As wide as its logos (52 px, 10 px apart), or more when the name needs it to
 * fit on two lines: half its characters, plus a word pushed to the next line.
 */
const labelWidth = (logos: number, name: string) =>
  Math.max(150, logos * 62 - 10, Math.ceil((name.length / 2 + 8) * 6.5));

/** The logos above the cards of a phone: one anchor per entry, by group. */
export function PhoneStrip({
  label,
  groups,
}: {
  label: string;
  groups: readonly StripGroup[];
}) {
  return (
    <nav className={styles.strip} aria-label={label}>
      <ExplorerStripPill>
        {groups.map((group) => (
          <div key={group.id} className={styles.group}>
            <p
              className={styles.label}
              lang={group.lang}
              style={{ maxWidth: labelWidth(group.items.length, group.label) }}
            >
              {group.label}
            </p>
            <ol className={styles.logos} aria-label={group.label}>
              {group.items.map(({ slug, mark, name, lang }) => (
                <li key={slug}>
                  <ExplorerStripLink slug={slug}>
                    <OrgMark mark={mark} size="strip" />
                    <span className={styles.name} lang={lang}>
                      {name}
                    </span>
                  </ExplorerStripLink>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </ExplorerStripPill>
    </nav>
  );
}

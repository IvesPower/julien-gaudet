import { useTranslations } from "next-intl";
import { ExternalLink } from "@/components/ui/external-link";
import type { Profile } from "@/lib/schemas";
import { KindIcon } from "./kind-icon";
import styles from "./profiles.module.css";

/** Where Julien keeps his ratings and playlists; only the profiles given. */
export function Profiles({
  profile,
  className,
}: {
  profile: Pick<Profile, "letterboxd" | "babelio" | "appleMusic">;
  className?: string;
}) {
  const t = useTranslations("RecommendationsPage");
  const links = [
    {
      network: "letterboxd",
      name: "Letterboxd",
      kind: "film",
      url:
        profile.letterboxd && `https://letterboxd.com/${profile.letterboxd}/`,
    },
    { network: "babelio", name: "Babelio", kind: "book", url: profile.babelio },
    {
      network: "appleMusic",
      name: "Apple Music",
      kind: "music",
      url: profile.appleMusic,
    },
  ] as const;
  if (links.every(({ url }) => !url)) return null;
  return (
    <section
      className={`${styles.block} ${className ?? ""}`}
      aria-labelledby="my-profiles"
    >
      <h2 id="my-profiles" className={styles.heading}>
        {t("profiles")}
      </h2>
      <p className={styles.text}>{t("profilesText")}</p>
      <ul className={styles.list} aria-labelledby="my-profiles">
        {links.map(
          ({ network, name, kind, url }) =>
            url && (
              <li key={network}>
                <ExternalLink href={url} className={styles.link}>
                  <KindIcon kind={kind} size={22} />
                  <span>
                    <span className={styles.name}>{name}</span>{" "}
                    <span className={styles.kind}>
                      {t(`networks.${network}`)}
                    </span>
                  </span>
                </ExternalLink>
              </li>
            ),
        )}
      </ul>
    </section>
  );
}

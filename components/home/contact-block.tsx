import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Profile } from "@/lib/schemas";
import styles from "./contact-block.module.css";
import { ExternalLink } from "@/components/ui/external-link";

/**
 * "A project, a question?": the rust panel with the network links, and an
 * email link where the contact form will arrive (lot 5).
 */
export async function ContactBlock({ profile }: { profile: Profile }) {
  const t = await getTranslations("HomePage");
  const networks = [
    { name: "LinkedIn", url: profile.linkedin },
    { name: "Sessionize", url: profile.sessionize },
    { name: "Instagram", url: profile.instagram },
  ].filter((network): network is { name: string; url: string } =>
    Boolean(network.url),
  );
  return (
    <section
      id="contact"
      className={styles.section}
      aria-labelledby="contact-title"
    >
      <div className={styles.card}>
        <div className={styles.panel}>
          <Image
            src="/avatars/wave.webp"
            width={806}
            height={1400}
            alt=""
            sizes="300px"
            className={styles.avatar}
          />
          <div className={styles.copy}>
            <span className={styles.icon} aria-hidden="true">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
                <path d="M3 7l9 6 9-6" />
              </svg>
            </span>
            <h2 id="contact-title" className={styles.heading}>
              {t("contactHeading")}
            </h2>
            <p className={styles.intro}>{t("contactIntro")}</p>
          </div>
          <div>
            <p className={styles.elsewhere}>{t("contactElsewhere")}</p>
            <ul className={styles.networks}>
              {networks.map(({ name, url }) => (
                <li key={name}>
                  <ExternalLink href={url} className={styles.network}>
                    {name} <span aria-hidden="true">↗</span>
                  </ExternalLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className={styles.side}>
          <a href={`mailto:${profile.email}`} className={styles.email}>
            {t("contactEmail")} <span aria-hidden="true">→</span>
          </a>
          <p className={styles.note}>
            {t("contactNote")}{" "}
            <Link href="/mentions-legales">{t("contactLegal")}</Link>
          </p>
        </div>
      </div>
    </section>
  );
}

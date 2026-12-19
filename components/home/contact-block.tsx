import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type { Profile } from "@/lib/schemas";
import styles from "./contact-block.module.css";
import { ContactForm } from "./contact-form";
import { ExternalLink } from "@/components/ui/external-link";

/**
 * "A project, a question?": the rust panel with the network links, and the
 * contact form.
 */
export async function ContactBlock({
  profile,
  locale,
}: {
  profile: Profile;
  locale: AppLocale;
}) {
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
          <ContactForm locale={locale} />
        </div>
      </div>
    </section>
  );
}

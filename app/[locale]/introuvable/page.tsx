import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FilmTicket } from "@/components/not-found/film-ticket";
import { TicketTilt } from "@/components/not-found/ticket-tilt";
import { Link } from "@/i18n/navigation";
import { getProfile } from "@/lib/content";
import { getLastFilm } from "@/lib/letterboxd-feed";
import { resolveLocale } from "@/lib/locale";
import styles from "./page.module.css";

// Prerendered 404 page of each language. proxy.ts rewrites every unknown path
// here with status 404; it is not in routing.pathnames nor in the sitemap.
// Regenerated daily to pick up the last film rated on Letterboxd.
export const revalidate = 86400;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/introuvable">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "NotFoundPage" });
  return { title: t("title"), robots: { index: false } };
}

export default async function Page({
  params,
}: PageProps<"/[locale]/introuvable">) {
  const locale = await resolveLocale(params);
  const [t, profile] = await Promise.all([
    getTranslations({ locale, namespace: "NotFoundPage" }),
    getProfile(),
  ]);
  const film = await getLastFilm(profile.letterboxd);

  return (
    <div className={film ? styles.page : `${styles.page} ${styles.alone}`}>
      <div className={styles.intro}>
        <p className={styles.screen}>{t("screen")}</p>
        <h1 className={styles.mark}>404</h1>
        <p className={styles.joke}>{t("joke")}</p>
      </div>
      {film && (
        <div className={styles.ticket}>
          <TicketTilt>
            <FilmTicket film={film} locale={locale} />
          </TicketTilt>
        </div>
      )}
      <p className={styles.actions}>
        <Link href="/" className={styles.home}>
          {t("home")}
        </Link>
      </p>
    </div>
  );
}

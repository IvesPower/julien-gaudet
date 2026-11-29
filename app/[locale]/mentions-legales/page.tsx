import type { MDXContent } from "mdx/types";
import { getTranslations } from "next-intl/server";
import { getProfile } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import type { AppLocale } from "@/i18n/routing";
import styles from "./page.module.css";

async function loadBody(locale: AppLocale): Promise<MDXContent> {
  const mod: { default: MDXContent } = await import(
    `@/content/mentions-legales.${locale}.mdx`
  );
  return mod.default;
}

export function generateMetadata({
  params,
}: PageProps<"/[locale]/mentions-legales">) {
  return pageMetadata(params, "LegalPage", "/mentions-legales");
}

export default async function Page({
  params,
}: PageProps<"/[locale]/mentions-legales">) {
  const locale = await resolveLocale(params);
  const [t, profile, Body] = await Promise.all([
    getTranslations("LegalPage"),
    getProfile(),
    loadBody(locale),
  ]);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t("title")}</h1>
      <p className={styles.updated}>{t("updated")}</p>
      <div className={styles.body}>
        <Body email={profile.email} />
      </div>
    </div>
  );
}

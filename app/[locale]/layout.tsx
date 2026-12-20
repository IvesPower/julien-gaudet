import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { resolveLocale } from "@/lib/locale";
import { getSiteUrl } from "@/lib/site-url";
import { body, heading } from "../fonts";
import "../tokens.css";
import "../base.css";
import styles from "./layout.module.css";

// Only the locales below exist: any other first segment (a dotted URL such as
// /wp-login.php, outside the proxy matcher) gets the static root 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Layout" });
  return {
    metadataBase: getSiteUrl(),
    title: { default: t("siteName"), template: `%s · ${t("siteName")}` },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Layout" });

  return (
    <html lang={locale} className={`${body.variable} ${heading.variable}`}>
      <body>
        <a href="#main" className={styles.skipLink}>
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider>
          <SiteHeader />
          <main id="main" tabIndex={-1} className={styles.main}>
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}

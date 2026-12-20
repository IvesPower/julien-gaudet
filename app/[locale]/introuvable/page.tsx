import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/lib/locale";
import LocaleNotFound from "../not-found";

// Prerendered 404 page of each language. proxy.ts rewrites every unknown path
// here with status 404; it is not in routing.pathnames nor in the sitemap.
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
  await resolveLocale(params);
  return <LocaleNotFound />;
}

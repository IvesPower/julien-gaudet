import type { MetadataRoute } from "next";
import { sitemapEntries } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(getSiteUrl());
}

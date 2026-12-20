import type { MetadataRoute } from "next";
import { robotsRules } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return robotsRules(getSiteUrl(), process.env);
}

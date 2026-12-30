import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  ogImage,
  OG_ALT,
  ogStaticParams,
} from "@/lib/og-image";

type Props = { params: Promise<{ locale: string }> };

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const generateStaticParams = ogStaticParams;

export default function Image({ params }: Props) {
  return ogImage(params, "RecommendationsPage", "cinema");
}

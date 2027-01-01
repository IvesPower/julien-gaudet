import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getTranslations } from "next-intl/server";
import { ImageResponse } from "next/og";
import { routing } from "@/i18n/routing";
import { getProfile, resolveText } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { OG_COLORS } from "@/lib/og-tokens";
import type { PageNamespace } from "@/lib/page-metadata";
import { getSiteUrl } from "@/lib/site-url";

/** Avatars of the share images, PNG copies in `assets/og/` (next/og reads no WebP). */
export type OgAvatar =
  "wave" | "desk" | "stage" | "mic" | "study" | "hoodie" | "camera" | "cinema";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const PANEL_WIDTH = 500;
const AVATAR_BOX = { width: 440, height: 560 };
const NAME = "Julien Gaudet";

const asset = (path: string) => join(process.cwd(), "assets", path);
const [interRegular, interTightMedium] = await Promise.all([
  readFile(asset("fonts/Inter-Regular.ttf")),
  readFile(asset("fonts/InterTight-Medium.ttf")),
]);

/** Width and height of a PNG, read from its IHDR chunk. */
function pngSize(png: Buffer): { width: number; height: number } {
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

async function loadAvatar(avatar: OgAvatar) {
  const png = await readFile(asset(`og/${avatar}.png`));
  const { width, height } = pngSize(png);
  const scale = Math.min(AVATAR_BOX.width / width, AVATAR_BOX.height / height);
  return {
    src: `data:image/png;base64,${png.toString("base64")}`,
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

/** Every locale, so the images are prerendered at build time. */
export function ogStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** Title shown above the name; none on the home page, whose title is the name. */
async function pageTitle(
  params: Promise<{ locale: string }>,
  namespace: PageNamespace,
): Promise<string | undefined> {
  if (namespace === "HomePage") return undefined;
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace });
  return t("title");
}

/** Last lines of the image: the page in a sentence, or the site on the legal notice. */
async function pageFooter(
  params: Promise<{ locale: string }>,
  namespace: PageNamespace,
): Promise<string> {
  if (namespace === "LegalPage") return getSiteUrl().host;
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace });
  return t("shareTagline");
}

/**
 * Alt text of every share image. The same in both languages: at build time
 * `generateImageMetadata` receives no `locale`, so it cannot be translated.
 */
export const OG_ALT = NAME;

/** The share image of a page (design option B): name and page on the left, avatar on the right. */
export async function ogImage(
  params: Promise<{ locale: string }>,
  namespace: PageNamespace,
  avatar: OgAvatar,
): Promise<ImageResponse> {
  const locale = await resolveLocale(params);
  const [title, footer, profile, image] = await Promise.all([
    pageTitle(params, namespace),
    pageFooter(params, namespace),
    getProfile(),
    loadAvatar(avatar),
  ]);
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: OG_COLORS.bg,
        color: OG_COLORS.text,
        fontFamily: "Inter",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
          padding: "80px 0 72px 88px",
        }}
      >
        <div
          style={{
            fontFamily: "Inter Tight",
            fontSize: 44,
            letterSpacing: "-0.06em",
            color: OG_COLORS.accent,
          }}
        >
          JG
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {title ? (
            <div
              style={{
                fontSize: 36,
                color: OG_COLORS.textMuted,
                marginBottom: 12,
              }}
            >
              {title}
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontFamily: "Inter Tight",
              fontSize: 104,
              lineHeight: 1,
              letterSpacing: "-0.035em",
            }}
          >
            <span>Julien</span>
            <span>Gaudet</span>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            paddingRight: 24,
            fontSize: 28,
            color: OG_COLORS.textMuted,
          }}
        >
          <span>{resolveText(profile.jobTitle, locale).text}</span>
          {/* Small enough for the longest sentence to fit on two lines. */}
          <span style={{ marginTop: 6, fontSize: 24, color: OG_COLORS.accent }}>
            {footer}
          </span>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          width: PANEL_WIDTH,
          background: OG_COLORS.surface,
        }}
      >
        {/* oxlint-disable-next-line nextjs/no-img-element -- next/og renders plain img elements only. */}
        <img src={image.src} width={image.width} height={image.height} alt="" />
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: "Inter", data: interRegular, weight: 400, style: "normal" },
        {
          name: "Inter Tight",
          data: interTightMedium,
          weight: 500,
          style: "normal",
        },
      ],
    },
  );
}

import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { isKnownPath, NOT_FOUND_PATHNAME } from "./lib/known-path";

const intlMiddleware = createMiddleware(routing);

/**
 * next-intl picks the language and maps public URLs to internal paths. An
 * internal path the app does not serve is then rewritten to the prerendered
 * 404 page of its language, with status 404: rendering notFound() on demand
 * would send an empty shell until hydration (docs/features/i18n-routing.md).
 */
export default function proxy(request: NextRequest): NextResponse {
  const response = intlMiddleware(request);
  if (response.headers.has("location")) return response;

  // next-intl only rewrites when the internal path differs from the public one.
  const target = new URL(
    response.headers.get("x-middleware-rewrite") ?? request.url,
  );
  const [, locale = "", ...rest] = target.pathname.split("/");
  if (isKnownPath(`/${rest.join("/")}`)) return response;

  const notFound = NextResponse.rewrite(
    new URL(`/${locale}${NOT_FOUND_PATHNAME}`, request.url),
    { status: 404 },
  );
  const cookie = response.headers.get("set-cookie");
  if (cookie) notFound.headers.set("set-cookie", cookie);
  return notFound;
}

export const config = {
  // Skip API routes, Next.js internals and files with an extension.
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};

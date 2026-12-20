import { routing } from "@/i18n/routing";

/**
 * Internal path of the prerendered 404 page (app/[locale]/introuvable). It is
 * not a known path: proxy.ts rewrites to it with status 404, and a direct
 * request to it answers 404 too.
 */
export const NOT_FOUND_PATHNAME = "/introuvable";

const pages = new Set<string>(Object.keys(routing.pathnames));

/**
 * Whether an internal path (locale removed, e.g. "/conferences") is served by
 * the app: a page of routing.pathnames, or the share image of one of them
 * (its last segment starts with "opengraph-image", hash suffix included).
 * Any other route without a file extension must be added here, or the proxy
 * rewrites it to the 404 page.
 */
export function isKnownPath(internalPath: string): boolean {
  if (pages.has(internalPath)) return true;
  const slash = internalPath.lastIndexOf("/");
  const parent = slash === 0 ? "/" : internalPath.slice(0, slash);
  const last = internalPath.slice(slash + 1);
  return last.startsWith("opengraph-image") && pages.has(parent);
}

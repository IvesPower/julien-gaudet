import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import proxy from "./proxy";

function req(path: string): NextRequest {
  return new NextRequest(`http://localhost${path}`);
}

describe("proxy", () => {
  it("rewrites an unknown path next-intl leaves alone to the 404 page", () => {
    const res = proxy(req("/fr/nope"));
    expect(res.status).toBe(404);
    expect(res.headers.get("x-middleware-rewrite")).toMatch(
      /\/fr\/introuvable$/,
    );
  });

  it("rewrites an unknown nested path in English", () => {
    const res = proxy(req("/en/talks/anything"));
    expect(res.status).toBe(404);
    expect(res.headers.get("x-middleware-rewrite")).toMatch(
      /\/en\/introuvable$/,
    );
  });

  it("answers 404 for a direct request to the 404 page", () => {
    expect(proxy(req("/fr/introuvable")).status).toBe(404);
  });

  it("keeps next-intl's rewrite of a translated page", () => {
    const res = proxy(req("/en/talks"));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-rewrite")).toMatch(
      /\/en\/conferences$/,
    );
  });

  it("keeps next-intl's redirects", () => {
    const res = proxy(req("/en/conferences"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toMatch(/\/en\/talks$/);
  });

  it("lets a known page through", () => {
    expect(proxy(req("/fr/photo")).status).toBe(200);
  });

  it("lets a share image through", () => {
    expect(proxy(req("/en/conferences/opengraph-image")).status).toBe(200);
  });

  it("keeps the language cookie next-intl sets on the 404 rewrite", () => {
    const res = proxy(req("/en/nope"));
    expect(res.headers.get("set-cookie")).toContain("NEXT_LOCALE=en");
  });
});

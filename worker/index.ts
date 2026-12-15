// The Cloudflare Worker. Everything in dist/ is served by Cloudflare as static
// files without running this; wrangler.jsonc ("run_worker_first") sends only
// these paths here:
//
//   /api/card       the doom-ready card image (worker/card.ts)
//   /?ready=…       share links: the homepage with that person's card as the
//                   link preview (worker/share.ts)
//   / , /countdown/ the page itself, plus a cookie saying which country the
//                   visit came from, so the countdown shows that country's
//                   release date (src/release.tsx)
import { daysLeft, parseShare } from "../src/doomReady.js";
import { cardResponse } from "./card.js";
import { withShareTags } from "./share.js";

interface Env {
  ASSETS: Fetcher;
}

/** Reads a file of the built site through the static-assets binding. */
const assetReader = (env: Env, origin: string) => async (path: string) => {
  const r = await env.ASSETS.fetch(new URL(path, origin));
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.arrayBuffer();
};

/** Copy of a response with one header added (asset responses are immutable). */
function withHeader(res: Response, name: string, value: string) {
  const out = new Response(res.body, res);
  out.headers.append(name, value);
  return out;
}

async function card(request: Request, env: Env, ctx: ExecutionContext) {
  // Rendering costs CPU, so keep each card in Cloudflare's cache for its
  // max-age (an hour). The Cache API only works on a custom domain; on
  // *.workers.dev every request renders afresh.
  const cache = caches.default;
  const key = new Request(request.url, { method: "GET" });
  const hit = await cache.match(key);
  if (hit) return hit;
  const url = new URL(request.url);
  const res = await cardResponse(url, assetReader(env, url.origin), url.host);
  if (res.ok) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

async function share(request: Request, env: Env) {
  const url = new URL(request.url);
  const s = parseShare(url.searchParams);
  const page = await env.ASSETS.fetch(new URL("/", url));
  if (!s) return page;
  const html = withShareTags(await page.text(), url.origin, s, daysLeft(s.region));
  return new Response(html, {
    status: page.status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/card") return card(request, env, ctx);
    if (url.pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    if (url.pathname === "/" && url.searchParams.has("ready")) return share(request, env);

    const res = await env.ASSETS.fetch(request);
    const cc = (request.cf?.country as string | undefined) || request.headers.get("cf-ipcountry") || "";
    return /^[A-Z]{2}$/.test(cc) && res.headers.get("content-type")?.includes("text/html")
      ? withHeader(res, "Set-Cookie", `rtd_cc=${cc}; Path=/; Max-Age=86400; SameSite=Lax`)
      : res;
  },
} satisfies ExportedHandler<Env>;

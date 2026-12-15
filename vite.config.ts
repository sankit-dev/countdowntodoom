import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { seo } from "./seo";
import { posters } from "./posterPlugin";

/**
 * Local development only: answer the Worker's routes (worker/index.ts) inside
 * the Vite dev server, so `npm run dev` behaves like production: /api/card
 * draws the card, and "/?ready=" pages get the share preview tags. Files are
 * read from public/. Has no effect on builds. (`npm run preview` runs the real
 * Worker locally with wrangler.)
 */
function workerRoutesInDev(): Plugin {
  return {
    name: "worker-routes-in-dev",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || "/", `http://${req.headers.host}`);
        const isCard = url.pathname === "/api/card";
        const isShare = url.pathname === "/" && url.searchParams.has("ready") && req.headers.accept?.includes("text/html");
        if (!isCard && !isShare) return next();
        try {
          const fs = await import("node:fs");
          if (isShare) {
            // In dev the page is served by Vite, so transform its HTML rather than reading dist/.
            const html = await server.transformIndexHtml("/", fs.readFileSync("index.html", "utf8"));
            const { withShareTags } = await server.ssrLoadModule("/worker/share.ts");
            const { parseShare, daysLeft } = await server.ssrLoadModule("/src/doomReady.ts");
            const share = parseShare(url.searchParams);
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            return res.end(share ? withShareTags(html, url.origin, share, daysLeft(share.region)) : html);
          }
          const { cardResponse } = await server.ssrLoadModule("/worker/card.ts");
          const read = async (p: string) => new Uint8Array(fs.readFileSync(`public${p}`)).buffer;
          const r: Response = await cardResponse(url, read, url.host);
          res.statusCode = r.status;
          r.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await r.arrayBuffer()));
        } catch (e) {
          next(e);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), seo(), posters(), workerRoutesInDev()],
  base: "./",
  build: { rollupOptions: { input: { main: "index.html", countdown: "countdown/index.html" } } },
});

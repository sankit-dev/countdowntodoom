// GitHub Pages serves this site from a sub-path (https://<user>.github.io/<repo>/),
// but the generated HTML links to root-absolute paths like "/watch-order/".
// This rewrites href="/…" and src="/…" in every built HTML file to start with
// the sub-path instead. Usage: node scripts/pages-base.mjs dist /countdowntodoom/
// Not needed on Cloudflare, where the site lives at the domain root.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const [dir = "dist", rawBase = "/"] = process.argv.slice(2);
const base = `/${rawBase.replace(/^\/+|\/+$/g, "")}/`.replace(/^\/\/$/, "/");
if (base === "/") process.exit(0);

async function* html(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) yield* html(p);
    else if (e.name.endsWith(".html")) yield p;
  }
}

let n = 0;
for await (const file of html(dir)) {
  const src = await readFile(file, "utf8");
  // "/x" but not "//host" (protocol-relative) and not already under the base.
  const out = src.replace(/\b(href|src|action)="\/(?!\/)/g, (m, attr, i) =>
    src.startsWith(base, i + attr.length + 2) ? m : `${attr}="${base}`);
  if (out !== src) { await writeFile(file, out); n++; }
}
console.log(`pages-base: rewrote links to ${base} in ${n} HTML files`);

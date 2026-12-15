// GET /?ready=82&e=12 → the normal homepage, with its link-preview tags
// pointing at that person's doom-ready card. Visitors get the usual site;
// X, WhatsApp and Reddit see the card. (worker/index.ts sends share links here.)
import { RELEASE, Shared, TIER_TOTAL, TIER_WORDS, shareQuery } from "../src/doomReady.js";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Replace the content="…" of one meta tag, matched by its property/name. */
function setMeta(html: string, attr: "property" | "name", key: string, value: string) {
  const re = new RegExp(`(<meta ${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}" content=")[^"]*(")`);
  return html.replace(re, `$1${esc(value)}$2`);
}

export function withShareTags(html: string, origin: string, share: Shared, days: number) {
  const { pct, count, tier, region } = share;
  const q = shareQuery(share);
  const image = `${origin}/api/card?${q}`;
  const title = `I'm ${pct}% doom-ready. How ready are you?`;
  const bits = [
    count === null ? null : `${count}/${TIER_TOTAL[tier]} ${TIER_WORDS[tier]}`,
    `${days} ${days === 1 ? "day" : "days"} to Avengers: Doomsday (out ${RELEASE[region].short} in ${RELEASE[region].label})`,
  ].filter(Boolean);
  const description = `${bits.join(" and ")}. See how ready you are and get a watch plan.`;
  let out = html;
  out = setMeta(out, "property", "og:url", `${origin}/?${q}`);
  out = setMeta(out, "property", "og:title", title);
  out = setMeta(out, "property", "og:description", description);
  out = setMeta(out, "property", "og:image", image);
  out = setMeta(out, "name", "twitter:title", title);
  out = setMeta(out, "name", "twitter:description", description);
  out = setMeta(out, "name", "twitter:image", image);
  return out.replace(
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:height" content="630" />\n    <meta property="og:image:type" content="image/jpeg" />'
  );
}

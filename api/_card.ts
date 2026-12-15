// The 1200x630 cards, drawn with @vercel/og (Satori). Used by /api/card (the
// image itself) and, through it, by share-link previews. Files starting with
// "_" in api/ are helpers, not routes.
//
// The artwork (public/share-card.jpg) already carries the "Road to Doomsday /
// Watchlist progress" title; everything below it is drawn here, per person.
import { ImageResponse } from "@vercel/og";
import sharp from "sharp";

export const C = {
  ink: "#eef3ee",
  muted: "#c3ccc5",
  dim: "#9aa79f",
  doom: "#8dff6a",
  lime: "#b6ff3c",
};

type Style = Record<string, string | number>;
type Node = { type: string; props: { style?: Style; children?: unknown; [k: string]: unknown } };
export const h = (type: string, style: Style, ...children: unknown[]): Node => ({
  type,
  props: { style: { display: "flex", ...style }, children: children.length === 1 ? children[0] : children },
});
export const img = (src: string, style: Style): Node => ({ type: "img", props: { src, style } });

const FONTS: [string, string, number, "normal" | "italic"][] = [
  ["Montserrat", "Montserrat-Medium.ttf", 500, "normal"],
  ["Montserrat", "Montserrat-Bold.ttf", 700, "normal"],
  ["Montserrat", "Montserrat-BlackItalic.ttf", 900, "italic"],
];

/** Fonts are served from the site itself (public/fonts). */
async function loadFonts(origin: string) {
  return Promise.all(
    FONTS.map(async ([name, file, weight, style]) => ({
      name,
      weight: weight as 400 | 500 | 600 | 700 | 800 | 900,
      style,
      data: await fetch(`${origin}/fonts/${file}`).then((r) => {
        if (!r.ok || (r.headers.get("content-type") || "").includes("html")) throw new Error(`font ${file}: ${r.status} ${r.headers.get("content-type")}`);
        return r.arrayBuffer();
      }),
    }))
  );
}

const CHECK = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="26" height="26"><circle cx="12" cy="12" r="10.5" fill="none" stroke="#eef3ee" stroke-width="1.6"/><path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#eef3ee" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
)}`;

const glow = "0 0 18px rgba(141,255,106,0.55), 0 0 42px rgba(141,255,106,0.35)";

/** The doom-ready card. `count` is how many of the list's titles were watched (null: not shared). */
export function readyCard(origin: string, pct: number, count: number | null, total: number, words: string): Node {
  return h("div", { position: "relative", width: 1200, height: 630, backgroundColor: "#060807", color: C.ink, fontFamily: "Montserrat" },
    img(`${origin}/share-card.jpg`, { position: "absolute", left: 0, top: 0, width: 1200, height: 630 }),
    // Who made it, top left over the clouds.
    h("div", { position: "absolute", left: 30, top: 24, fontWeight: 700, fontSize: 18, letterSpacing: 1, color: C.ink, opacity: 0.85 }, "@sankitdev"),
    h("div", { position: "absolute", left: 0, top: 312, width: 1200, flexDirection: "column", alignItems: "center" },
      h("div", { alignItems: "flex-end", fontStyle: "italic", fontWeight: 900, color: C.lime, textShadow: glow },
        h("div", { fontSize: 118, lineHeight: 1 }, String(pct)),
        h("div", { fontSize: 64, lineHeight: 1, marginLeft: 6, marginBottom: 10 }, "%")),
      h("div", { fontWeight: 700, fontSize: 33, letterSpacing: 7, color: "#d8ffc4", marginTop: -2, textShadow: "0 0 16px rgba(141,255,106,0.45)" }, "DOOM READY"),
      h("div", { width: 360, height: 1, marginTop: 12, backgroundImage: "linear-gradient(90deg, rgba(141,255,106,0), rgba(141,255,106,0.55), rgba(141,255,106,0))" }),
      ...(count === null ? [] : [
        h("div", { alignItems: "center", marginTop: 10 },
          img(CHECK, { width: 26, height: 26, marginRight: 12 }),
          h("div", { fontWeight: 500, fontSize: 21, color: C.ink, letterSpacing: 0.5 }, `${count}/${total} ${words.toUpperCase()}`)),
      ]),
      h("div", { fontWeight: 500, fontSize: 18, letterSpacing: 4, color: C.ink, marginTop: count === null ? 30 : 26 }, "I'M READY FOR DOOMSDAY."),
      h("div", { fontWeight: 700, fontSize: 20, letterSpacing: 4, color: C.lime, marginTop: 6, textShadow: "0 0 12px rgba(141,255,106,0.4)" }, "HOW DOOM-READY ARE YOU?")),
    // The site, small, at the foot.
    h("div", { position: "absolute", left: 0, top: 596, width: 1200, justifyContent: "center", fontWeight: 500, fontSize: 15, letterSpacing: 1, color: C.dim }, "countdowntodoom.vercel.app"));
}

/**
 * Draw the card and return it as a JPEG. The generator only makes PNGs, which
 * come out large with the artwork; as JPEG they stay small enough for WhatsApp
 * and others to show as a link preview.
 */
export async function render(origin: string, node: Node, cacheSeconds: number) {
  const png = await new ImageResponse(node as never, { width: 1200, height: 630, fonts: await loadFonts(origin) }).arrayBuffer();
  const jpg = await sharp(Buffer.from(png)).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), {
    headers: {
      "Content-Type": "image/jpeg",
      // The GitHub Pages copy of the site fetches the card from here.
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": `public, max-age=${cacheSeconds}, s-maxage=${cacheSeconds}, stale-while-revalidate=86400`,
    },
  });
}

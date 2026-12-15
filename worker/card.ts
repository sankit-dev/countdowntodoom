// GET /api/card?ready=82&e=12[&t=r|a][&r=fr] → the 1200x630 doom-ready card as
// a JPEG. Used for the "Download image" button and as the link preview of share
// links. Drawn with Satori + resvg (WebAssembly builds from @cf-wasm/og), then
// re-encoded as JPEG with photon (@cf-wasm/photon), so it runs on Cloudflare
// Workers and, for `npm run dev`, in Node.
//
// Colours and fonts are the site's own (see :root in src/styles.css).
import { render as renderSvg } from "@cf-wasm/og";
import { PhotonImage } from "@cf-wasm/photon";
import { RELEASE, TIER_TOTAL, TIER_WORDS, daysLeft, parseShare } from "../src/doomReady.js";

/** Reads a file of the built site (dist/, or public/ in dev), e.g. "/fonts/Archivo-Bold.ttf". */
export type ReadAsset = (path: string) => Promise<ArrayBuffer>;

export const C = {
  bg: "#060807",
  ink: "#eef3ee",
  muted: "#c3ccc5",
  dim: "#8b978f",
  line: "rgba(255,255,255,0.14)",
  doom: "#8dff6a",
};

type Style = Record<string, string | number>;
type Node = { type: string; props: { style?: Style; children?: unknown; [k: string]: unknown } };
export const h = (type: string, style: Style, ...children: unknown[]): Node => ({
  type,
  props: { style: { display: "flex", ...style }, children: children.length === 1 ? children[0] : children },
});
export const img = (src: string, style: Style): Node => ({ type: "img", props: { src, style } });

const FONTS: [string, string, number][] = [
  // Same three fonts as the site: Cinzel for the name, Archivo (condensed for big numbers) for the rest.
  ["Cinzel", "Cinzel-ExtraBold.ttf", 800],
  ["Archivo Condensed", "Archivo-CondensedExtraBold.ttf", 800],
  ["Archivo", "Archivo-Medium.ttf", 500],
  ["Archivo", "Archivo-SemiBold.ttf", 600],
  ["Archivo", "Archivo-Bold.ttf", 700],
];

/** Fonts come from the site itself (public/fonts), so the card always matches it. */
const loadFonts = (read: ReadAsset) =>
  Promise.all(
    FONTS.map(async ([name, file, weight]) => ({
      name,
      weight: weight as 400 | 500 | 600 | 700 | 800 | 900,
      style: "normal" as const,
      data: await read(`/fonts/${file}`),
    }))
  );

/** A data: URL, so Satori draws the picture without fetching it over the network. */
function dataUrl(bytes: ArrayBuffer, type: string) {
  const u8 = new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(bin)}`;
}

/** The site name, top left. */
export const brand = () => h("div", { fontFamily: "Cinzel", fontWeight: 800, fontSize: 28, color: C.ink, textTransform: "uppercase" }, "Road to Doomsday");

export const footer = (host: string, releaseLine: string) =>
  h("div", { position: "absolute", left: 72, top: 556, width: 1056, justifyContent: "space-between", alignItems: "center" },
    h("div", { fontFamily: "Archivo", fontWeight: 600, fontSize: 28, color: C.doom }, host),
    h("div", { fontFamily: "Archivo", fontWeight: 500, fontSize: 22, color: C.dim }, releaseLine));

/** Background used by every card: dark, with the throne still fading in on the right. */
export const backdrop = (hero: string) => [
  img(hero, { position: "absolute", right: 0, top: 0, width: 760, height: 630, objectFit: "cover", objectPosition: "50% 45%" }),
  h("div", { position: "absolute", left: 0, top: 0, width: 1200, height: 630, backgroundImage: `linear-gradient(90deg, ${C.bg} 0%, ${C.bg} 40%, rgba(6,8,7,0.7) 58%, rgba(6,8,7,0.25) 100%)` }),
  h("div", { position: "absolute", left: 0, top: 490, width: 1200, height: 140, backgroundImage: `linear-gradient(180deg, rgba(6,8,7,0), ${C.bg})` }),
];

/** The doom-ready card. */
export function readyCard(host: string, hero: string, pct: number, essentials: number | null, essentialsTotal: number, words: string, days: number, releaseLine = "Out 17 Dec in India, 18 Dec in the US"): Node {
  const stat = (big: string, label: string) =>
    h("div", { flexDirection: "column", marginRight: 64 },
      h("div", { fontFamily: "Archivo Condensed", fontWeight: 800, fontSize: 64, lineHeight: 0.9, color: C.ink }, big),
      h("div", { fontFamily: "Archivo", fontWeight: 500, fontSize: 22, color: C.muted, marginTop: 8 }, label));
  return h("div", { position: "relative", width: 1200, height: 630, backgroundColor: C.bg, color: C.ink, fontFamily: "Archivo" },
    ...backdrop(hero),
    h("div", { position: "absolute", left: 72, top: 46 }, brand()),
    h("div", { position: "absolute", left: 72, top: 124, flexDirection: "column" },
      h("div", { alignItems: "flex-end" },
        h("div", { fontFamily: "Archivo Condensed", fontWeight: 800, fontSize: 210, lineHeight: 0.8, color: C.doom }, String(pct)),
        h("div", { fontFamily: "Archivo Condensed", fontWeight: 800, fontSize: 92, lineHeight: 0.8, color: C.doom, marginLeft: 6, marginBottom: 4 }, "%")),
      h("div", { fontFamily: "Archivo", fontWeight: 700, fontSize: 46, color: C.ink, marginTop: 10 }, "doom-ready"),
      h("div", { width: 520, height: 10, marginTop: 18, backgroundColor: C.line },
        h("div", { width: `${Math.max(1.5, pct)}%`, height: 10, backgroundColor: C.doom })),
      h("div", { marginTop: 28 },
        ...(essentials === null ? [] : [stat(`${essentials}/${essentialsTotal}`, words)]),
        stat(String(days), days === 1 ? "day to Doomsday" : "days to Doomsday"))),
    footer(host, releaseLine));
}

/**
 * Draw the card and return it as a JPEG. The generator only makes PNGs, which
 * come out at ~450 KB with the photo; as JPEG it is ~70 KB, well inside what
 * WhatsApp and others will show as a link preview.
 */
export async function render(read: ReadAsset, node: Node, cacheSeconds: number) {
  const { image: png } = await renderSvg(node as never, { width: 1200, height: 630, fonts: await loadFonts(read) }).asPng();
  const photo = PhotonImage.new_from_byteslice(png);
  let jpg: Uint8Array;
  try {
    jpg = photo.get_bytes_jpeg(86);
  } finally {
    photo.free();
  }
  return new Response(jpg, {
    headers: {
      "Content-Type": "image/jpeg",
      // The GitHub Pages copy of the site fetches the card from here.
      "Access-Control-Allow-Origin": "*",
      // Days left changes daily, so cache for an hour at most.
      "Cache-Control": `public, max-age=${cacheSeconds}, s-maxage=${cacheSeconds}, stale-while-revalidate=86400`,
    },
  });
}

/** The /api/card route. `host` is the address printed on the card. */
export async function cardResponse(url: URL, read: ReadAsset, host: string) {
  const share = parseShare(url.searchParams);
  if (!share) return new Response("Missing or invalid ?ready=0-100", { status: 400 });
  const hero = dataUrl(await read("/hero.jpg"), "image/jpeg");
  const node = readyCard(host, hero, share.pct, share.count, TIER_TOTAL[share.tier], TIER_WORDS[share.tier], daysLeft(share.region), `Avengers: Doomsday, out ${RELEASE[share.region].short} in ${RELEASE[share.region].label}`);
  return render(read, node, 3600);
}

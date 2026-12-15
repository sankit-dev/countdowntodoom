# Road to Doomsday

An unofficial fan site: every film and series leading to *Avengers: Doomsday*
(18 December 2026), drawn as one connected timeline, with a planner that turns
the days and hours you have into a day-by-day watch order.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # site in dist/
npm run preview  # build, then run the Cloudflare Worker locally
npm run deploy   # build and deploy to Cloudflare
```

## How it is put together

| File | What it does |
| --- | --- |
| `src/data.ts` | Every title: year, runtime, storyline lane, importance (1–10), what it leads into, and why it matters. **Edit this to change the site.** |
| `src/planner.ts` | Picks the most important titles that fit the time budget and lays them out per day. |
| `src/components/TimelineMap.tsx` | The scroll-driven map. Vertical scroll moves you horizontally through the timeline. |
| `src/components/Drawer.tsx` | Detail panel: why a title matters and its shortest road to Doomsday. |
| `src/components/Planner.tsx` | The marathon planner UI. |
| `src/components/Hero.tsx`, `Intro.tsx` | Opening sequence, countdown. |

## Images

- **Background video**: `public/doom-loop.webm` and `.mp4` loop silently behind the hero and the countdown on screens 900px and wider. Phones get posters instead: `public/phone-tapestry.jpg` behind the homepage, `public/phone-glass.jpg` behind the countdown.

- **Hero background**: put an image at `public/hero.jpg`. Without it the hero is plain black.
- **Countdown page background** (`/countdown/`): uses `public/doom-throne.jpg` if present; otherwise it loads the lead image of the film's Wikipedia article in the browser.
- **Posters** are looked up in the visitor's browser from each title's Wikipedia
  article (`src/posters.tsx`). To pin one yourself, set `poster` on the title in
  `src/data.ts`.

## Story card pictures

Each story card shows its main film's poster, unless it has its own picture:
put a wide image (about 1400px across) in `public/story/`, named after the
card's `kind` in `src/story.ts` (for example `kang.jpg`), and add
`image: "story/kang.jpg"` to that card.

## Trailers

Embedded trailers come from TMDB and need a free API key
(themoviedb.org → Settings → API). Add it as a repository secret named
`TMDB_KEY` (Settings → Secrets and variables → Actions) and redeploy. Without
it, trailer buttons link to a YouTube search instead. For local development,
put `VITE_TMDB_KEY=...` in a `.env.local` file.

## Support button

Edit `src/support.ts`: paste your Dodo Payments payment link and your wallet
addresses. Empty entries are hidden. No server is involved — Dodo hosts the
checkout, and crypto is a plain address with a QR code.

## Analytics

- **Cloudflare Web Analytics** (optional, no code): turn it on for the Worker in
  the Cloudflare dashboard under **Analytics & Logs → Web Analytics**.
- **Google**: the Google tag for container `GTM-NS78CJ3F` is at the top of
  `<head>` in `index.html` and `countdown/index.html`. Events sent with it:
  `mark_watched`, `support_open`, `trailer_play`, `map_view`.

## Sharing (the Cloudflare Worker in `worker/`)

- **Doom-ready %** (`src/doomReady.ts`): share of what matters you've actually
  watched — ticked titles only, weighted by importance². Different from the
  planner's "Ready by release", which also counts what your plan will cover.
- `GET /api/card?ready=82&e=12` → the 1200×630 share card (JPEG), from
  `worker/card.ts`. Drawn with Satori + resvg (`@cf-wasm/og`) and converted to
  JPEG with photon (`@cf-wasm/photon`) to stay small enough for WhatsApp
  previews. Fonts are the site's own, from `public/fonts/`. Cards are kept in
  Cloudflare's cache for an hour (custom domains only).
- `/?ready=82&e=12` is answered by `worker/share.ts`: the normal homepage with
  its preview tags pointing at that card.
- `/` and `/countdown/` get an `rtd_cc` cookie with the visitor's country, so
  the countdown shows that country's release date (`src/release.tsx`).
- Only those paths run the Worker (`run_worker_first` in `wrangler.jsonc`);
  every other file is served straight from `dist/`. Redirects are in
  `public/_redirects`.
- `npm run dev` answers these routes too (see `vite.config.ts`);
  `npm run preview` builds and runs the real Worker locally with wrangler.

## SEO

`seo.ts` runs at build time and adds, for both pages: the search title and
description, canonical URL, link-preview tags for X/Facebook/WhatsApp,
structured data (the watch order as a list), and a plain-HTML copy of the
watch order inside the page so it is readable before JavaScript runs. It also
writes `robots.txt` and `sitemap.xml`.

- `pages.ts` generates plain-HTML guide pages from the same data: `/watch-order/`,
  `/essentials/`, `/story/` and one page per title at `/title/<name>/`. All of
  them go into `sitemap.xml`.
- The site address is `SITE_HOST` in `src/doomReady.ts` (or `SITE_URL` set at
  build time). Change it if you add a custom domain.
- `llms.ts` writes `/llms.txt` (a short summary for AI assistants, per
  llmstxt.org) and `/llms-full.txt` (the complete watch order, plots, story
  and story order), generated from the same data as the site.
- The preview image is `public/og.jpg`; regenerate it with `node scripts/render-og.cjs`.

## Notes

- Runtimes are approximate (series = whole season) and importance scores are
  editorial judgement. Both live in `src/data.ts` and should be reviewed.
- The site's own branding (wordmark, sigil) is original. It also shows official
  Marvel imagery: poster thumbnails from Wikipedia, the background video and the
  phone posters. This project is not affiliated with or endorsed by Marvel or Disney.
- "Watched" marks are stored in the browser only.

## Deploying

The site runs on Cloudflare Workers: a small Worker (`worker/index.ts`) with the
built site as static assets. The config is in `wrangler.jsonc`.

**From the dashboard (recommended).** In Cloudflare go to **Workers & Pages →
Create → Import a repository**, pick this repository, and set:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Build variables (optional): `VITE_TMDB_KEY` for embedded trailers.

Every push to `main` then builds and deploys.

**From your computer.**

```bash
npx wrangler login
npm run deploy
```

The share card takes about half a second of CPU to draw, more than the Workers
free plan's 10 ms per request, so cards need the **Workers Paid** plan. The rest
of the site works on the free plan.

The site's address is https://roadtodoomsday.devatlas.site, added as a custom
domain under the Worker's **Settings → Domains & Routes** (the `devatlas.site`
zone must be on Cloudflare). To change it, update `SITE_HOST` in
`src/doomReady.ts`, `VITE_API_ORIGIN` in `.github/workflows/pages.yml` and the
address in `scripts/og.html` (then `node scripts/render-og.cjs`).

The old address, https://countdowntodoom.vercel.app, stays on Vercel only to
redirect: `vercel.json` sends every path (query string included) to the same
path on the new address, so links shared before the move still work.

A second copy is published to GitHub Pages
(https://sankit-dev.github.io/countdowntodoom/) by
`.github/workflows/pages.yml` on every push to `main`. In the repository's
**Settings → Pages**, the source must be **GitHub Actions**. Pages serves the
site from `/countdowntodoom/`, so the workflow runs `scripts/pages-base.mjs`
to point root-absolute links there. Pages can't run the Worker: the share
card is fetched from the Cloudflare deployment (`VITE_API_ORIGIN`), and share-link
previews and the country cookie only work on Cloudflare. Canonical URLs point
to the main site.

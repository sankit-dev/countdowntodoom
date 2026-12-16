# Road to Doomsday

An unofficial fan site: every film and series leading to *Avengers: Doomsday*
(18 December 2026), drawn as one connected timeline, with a planner that turns
the days and hours you have into a day-by-day watch order.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # static site in dist/ — host anywhere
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

## Support popup

Every support button (topbar cup, coffee tab, footer, nudge card) opens the
support popup (`src/components/Support.tsx`): "Buy me a coffee" goes to
`COFFEE_URL`, and "Pay with UPI" shows a QR code drawn from `UPI_ID` and
`UPI_NAME`, plus an "Open UPI app" button on phones. All three are set in
`src/support.ts`.

## Shop

`/shop/` lists Marvel merch as Amazon search links (not single products, so
nothing goes out of stock). To add, change or remove items, edit
`src/shop-items.csv`: one row per item, columns separated by `|`:

```
group | name | blurb | heroes (comma-separated) | Amazon search words
```

Visitors in India get amazon.in links, everyone else amazon.com; a "Shop from"
switch lets them change it. The tracking IDs, price ranges and sort options
are in `src/shop.ts`.

## Analytics

- **Vercel Analytics** is built in. Turn it on in the Vercel project's
  Analytics tab; page views then show up there.
- **Google**: the Google tag for container `GTM-NS78CJ3F` is at the top of
  `<head>` in `index.html` and `countdown/index.html`. Events sent with it:
  `mark_watched`, `support_open`, `trailer_play`, `map_view`.

## Sharing (server functions in `api/`)

- **Doom-ready %** (`src/doomReady.ts`): share of what matters you've actually
  watched — ticked titles only, weighted by importance². Different from the
  planner's "Ready by release", which also counts what your plan will cover.
- `GET /api/card?ready=82&e=12` → the 1200×630 share card (JPEG): the artwork in
  `public/share-card.jpg` with the %, count and tagline drawn on top. Drawn with
  `@vercel/og` in `api/_card.ts`, converted to JPEG with `sharp` to stay small
  enough for WhatsApp previews. Fonts are the site's own, served from `public/fonts/`.
- `/?ready=82&e=12` is routed by `middleware.ts` to `api/share.ts`, which
  returns the normal homepage with its preview tags pointing at that card.
- `npm run dev` runs these functions locally too (see `vite.config.ts`).
- Relative imports used by `api/` keep their `.js` extension: Vercel runs them as
  ES modules, and Node needs the extension to find the file.

## Visitor count (footer)

"12,481 visitors · 37 watching now" comes from `api/visits.ts`, backed by
Upstash Redis. To turn it on: Vercel project → **Storage → Create Database →
Upstash Redis**, connect it to this project, then redeploy. Until then the
counter is simply hidden.

- Each browser gets a random id (localStorage `rtd.vid`) and is counted once
  (a HyperLogLog, so the total is approximate to about 1%).
- "Watching now" = browsers whose tab sent a heartbeat in the last 2.5 minutes;
  visible tabs send one a minute (`src/components/VisitorCount.tsx`).
- To start from an earlier count, set `VISITS_OFFSET` in the project's
  environment variables (e.g. your total from Vercel Analytics).

## SEO

`seo.ts` runs at build time and adds, for both pages: the search title and
description, canonical URL, link-preview tags for X/Facebook/WhatsApp,
structured data (the watch order as a list), and a plain-HTML copy of the
watch order inside the page so it is readable before JavaScript runs. It also
writes `robots.txt` and `sitemap.xml`.

- `pages.ts` generates plain-HTML guide pages from the same data: `/watch-order/`,
  `/essentials/`, `/story/` and one page per title at `/title/<name>/`. All of
  them go into `sitemap.xml`.
- The site address lives in `seo.ts` (`SITE`). Change it if you add a custom domain.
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

The live site is on Vercel (https://countdowntodoom.vercel.app), deployed
automatically from `main`. Vercel runs `npm run build` and serves `dist/`,
plus the server functions in `api/`.

For a custom domain, add it in the Vercel project's **Settings → Domains**,
then update `SITE` in `seo.ts`.

A second copy is published to GitHub Pages
(https://sankit-dev.github.io/countdowntodoom/) by
`.github/workflows/pages.yml` on every push to `main`. In the repository's
**Settings → Pages**, the source must be **GitHub Actions**. Pages serves the
site from `/countdowntodoom/`, so the workflow runs `scripts/pages-base.mjs`
to point root-absolute links there. Pages has no server functions: the share
card is fetched from the Vercel deployment (`VITE_API_ORIGIN`), and share-link
previews and the country cookie only work on Vercel. Canonical URLs still point
to Vercel.

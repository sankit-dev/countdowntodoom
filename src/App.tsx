import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { track } from "./analytics";
import { BY_ID, DOOM_ID, TITLES } from "./data";
import { releaseAt, useNow, useRegion } from "./release";
import { daysUntil, doomReady } from "./doomReady";

const ShareCard = lazy(() => import("./components/ShareCard"));
import { Hero } from "./components/Hero";
import { TimelineMap } from "./components/TimelineMap";
import { Drawer } from "./components/Drawer";
import { Planner } from "./components/Planner";
import { Story } from "./components/Story";
import { SupportNudge, markNudgeDone } from "./components/SupportNudge";
import { VisitorCount } from "./components/VisitorCount";
import { COFFEE_URL, CONTACT_EMAIL, SPONSORS, SPONSOR_SLOTS, X_HANDLE } from "./support";
import { Sigil } from "./components/Sigil";
import { NavReady, ReadyDock } from "./components/ReadyCta";
import { PosterProvider } from "./posters";
import { useScrollMotion } from "./motion";

export type Tier = "all" | "recommended" | "essential";

const STORE = "rtd.watched.v1";
const loadWatched = (): Set<string> => {
  try {
    // Drop anything no longer on the list (titles do get removed, e.g. Wonder Man).
    return new Set((JSON.parse(localStorage.getItem(STORE) || "[]") as string[]).filter((id) => BY_ID[id]));
  } catch {
    return new Set();
  }
};

/** Days you can still use for watching: the release day itself counts as the last one. */
export const daysToDoom = (region: Parameters<typeof releaseAt>[0], now = Date.now()) =>
  Math.ceil((releaseAt(region) - now) / 86_400_000);

export default function App() {
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null);
  const [watched, setWatched] = useState<Set<string>>(loadWatched);
  const [tier, setTier] = useState<Tier>("essential");
  const [sharing, setSharing] = useState(false);
  const footRef = useRef<HTMLElement>(null);
  // The coffee tab shows in full for a few seconds, then tucks in to just the cup
  // (on phones it is only ever the cup: see .coffee in styles.css).
  const [coffeePeek, setCoffeePeek] = useState(true);
  useEffect(() => { const t = setTimeout(() => setCoffeePeek(false), 4500); return () => clearTimeout(t); }, []);
  // Every support button is a link to Buy Me a Coffee; this just records which one was used.
  const openSupport = (from: string) => { markNudgeDone(); track("support_open", { from }); };
  useScrollMotion();

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify([...watched]));
    } catch {
      /* private mode – the site still works, it just won't remember */
    }
  }, [watched]);

  const toggleWatched = useCallback((id: string) => {
    setWatched((w) => {
      const n = new Set(w);
      if (n.has(id)) n.delete(id);
      else { n.add(id); track("mark_watched", { title: id }); }
      return n;
    });
  }, []);

  /** Select a title; `travel` also flies the map to it. */
  const select = useCallback((id: string | null, travel = false) => {
    setSelected(id);
    if (id && travel) setFocus((f) => ({ id, n: (f?.n || 0) + 1 }));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Whole days, rounded down like the big countdown, so the two always agree.
  const [region] = useRegion();
  const now = useNow();
  const d = daysUntil(region, now);
  // The nav's "days left" only shows once the big countdown has scrolled out of view.
  const [pastCountdown, setPastCountdown] = useState(false);
  useEffect(() => {
    const el = document.querySelector(".hero .count, .hero .count-over");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPastCountdown(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const ready = useMemo(() => doomReady(watched), [watched]);

  // "How doom-ready are you?": nothing ticked yet → go to the watch order and
  // show where to tick; otherwise open the share card.
  const [coach, setCoach] = useState(false);
  // Phones: the bottom bar shows once the hero's "How doom-ready" ticket has scrolled away.
  const [pastTicket, setPastTicket] = useState(false);
  useEffect(() => {
    const el = document.querySelector(".hero-ready");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPastTicket(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => { if (watched.size > 0) setCoach(false); }, [watched.size]);
  const goReady = (from: string) => {
    track("ready_cta", { from, ticked: watched.size });
    if (watched.size > 0) { setSharing(true); return; }
    setCoach(true);
    document.querySelector("#timeline .progress")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <PosterProvider>
      <header className="nav">
        <a className="brand" href="#top" aria-label="Road to Doomsday, home">
          <Sigil />
          <span className="brand-text">
            <small>Road to</small>
            <b>Doomsday</b>
          </span>
        </a>
        <nav>
          <a href="#timeline">Watch order</a>
          <a href="#story">Catch up</a>
          <a href="#planner">Watch plan</a>
          <a href="./countdown/">Countdown</a>
        </nav>
        <a className="nav-support" href={COFFEE_URL} target="_blank" rel="noopener noreferrer" onClick={() => openSupport("nav")} aria-label="Buy me a coffee">
          <CoffeeCup />
          <span>Buy me a coffee</span>
        </a>
        <NavReady pct={ready.pct} ticked={watched.size} onGo={() => goReady("nav")} />
        <span className={`nav-count${pastCountdown ? " on" : ""}`} aria-hidden={!pastCountdown}>
          {d > 0 ? (
            <>
              <b>{d}</b> {d === 1 ? "day" : "days"} left
            </>
          ) : (
            <b>Doomsday is here</b>
          )}
        </span>
      </header>

      <main id="top">
        <Hero ready={ready.pct} ticked={watched.size} onReady={() => goReady("hero")} />
        <TimelineMap
          selected={selected}
          focus={focus}
          onSelect={select}
          watched={watched}
          toggleWatched={toggleWatched}
          tier={tier}
          setTier={setTier}
          coach={coach}
          onShare={() => goReady("watch_order")}
        />
        <Story onSelect={select} />
        <Planner watched={watched} onSelect={select} />
      </main>

      <footer className="foot" ref={footRef}>
        <div className="foot-inner">
          <div className="foot-row">
            <p className="foot-made">
              Made by <a href="https://x.com/sankitdev" target="_blank" rel="noopener noreferrer" onClick={() => track("follow_x", { from: "footer" })}>@sankitdev</a> for me and my friends before Doomsday.
            </p>
            <p className="foot-ready">
              You're <b>{ready.pct}%</b> doom-ready ·{" "}
              <button onClick={() => { setSharing(true); track("share_card_clicked", { from: "footer" }); }}>Share it</button>
            </p>
          </div>

          <VisitorCount />

          <div className="foot-cols">
            <nav className="foot-nav" aria-label="Guides">
              <h3>Guides</h3>
              <ul>
                <li><a href="./watch-order/">Full watch order</a></li>
                <li><a href="./essentials/">The essentials</a></li>
                <li><a href="./story/">The story so far</a></li>
                <li><a href="./countdown/">Countdown</a></li>
                <li><a className="foot-support" href={COFFEE_URL} target="_blank" rel="noopener noreferrer" onClick={() => openSupport("footer")}>Support this site</a></li>
              </ul>
            </nav>

            <section className="foot-contact" aria-labelledby="foot-contact-h">
              <h3 id="foot-contact-h">Contact</h3>
              <a href={`mailto:${CONTACT_EMAIL}`} onClick={() => track("contact_email", { from: "footer" })}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" d="M3.5 5.5h17v13h-17zM3.5 6l8.5 7 8.5-7" /></svg>
                {CONTACT_EMAIL}
              </a>
              <a href={`https://x.com/${X_HANDLE}`} target="_blank" rel="noopener noreferrer" onClick={() => track("follow_x", { from: "footer_contact" })}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58L16.67 19.2Z"/></svg>
                @{X_HANDLE}
              </a>
            </section>

            <section className="foot-sponsors" aria-labelledby="foot-sponsors-h">
              <h3 id="foot-sponsors-h">Sponsors</h3>
              <ul>
                {SPONSORS.map((sp) => (
                  <li key={sp.name}>
                    <a className="sponsor" href={sp.url} target="_blank" rel="noopener sponsored" onClick={() => track("sponsor_click", { sponsor: sp.name })}>
                      <img src={sp.logo} alt={sp.name} loading="lazy" />
                    </a>
                  </li>
                ))}
                {Array.from({ length: Math.max(0, SPONSOR_SLOTS - SPONSORS.length) }, (_, i) => (
                  <li key={`open-${i}`}>
                    <a className="sponsor sponsor-open" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Sponsoring Road to Doomsday")}`} onClick={() => track("sponsor_slot_click")}>
                      <span aria-hidden="true">+</span>
                      <small>Your logo here</small>
                    </a>
                  </li>
                ))}
              </ul>
              <p>Want your brand in front of MCU fans this week? <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Sponsoring Road to Doomsday")}`}>Email us</a>.</p>
            </section>
          </div>

          <div className="foot-legal">
            <p>Just a fan project. It's not affiliated with or endorsed by Marvel or Disney, and all the titles belong to them.</p>
            <p>Runtimes are rough, and for shows it's the whole season. Posters come from Wikipedia and belong to their owners.</p>
          </div>
        </div>
      </footer>

      <Drawer
        id={selected}
        watched={watched}
        toggleWatched={toggleWatched}
        onSelect={select}
        onClose={() => setSelected(null)}
      />
      <ReadyDock pct={ready.pct} ticked={watched.size} onGo={() => goReady("dock")} show={pastTicket && !sharing && !selected && !coach} />
      <SupportNudge target={footRef} href={COFFEE_URL} />
      <a className={`coffee${coffeePeek ? " peek" : ""}`} href={COFFEE_URL} target="_blank" rel="noopener noreferrer" onClick={() => openSupport("coffee_tab")} aria-label="Buy me a coffee: keep this site alive">
        <CoffeeCup />
        <span className="coffee-text"><b>Buy me a coffee</b><small>Keep this site alive</small></span>
      </a>
      {sharing && (
        <Suspense fallback={null}>
          <ShareCard ready={ready} watched={watched} tier={tier} onClose={() => setSharing(false)} />
        </Suspense>
      )}
    </PosterProvider>
  );
}

/** The cup drawn on the coffee tab and the topbar's "Buy me a coffee" button. */
function CoffeeCup() {
  return (
    <svg className="coffee-cup" viewBox="0 0 40 48" aria-hidden="true">
      <path className="coffee-steam" d="M14 9c-2-2 2-4 0-6M20 9c-2-2 2-4 0-6M26 9c-2-2 2-4 0-6" />
      <path className="coffee-lid" d="M7 13h26l-1.5 5h-23z" />
      <path className="coffee-body" d="M9 18h22l-3 26H12z" />
      <path className="coffee-star" d="m20 24.5 1.6 3.4 3.7.4-2.8 2.5.8 3.7-3.3-1.9-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z" />
    </svg>
  );
}

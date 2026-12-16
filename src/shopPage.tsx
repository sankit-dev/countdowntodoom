import { useCallback, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Analytics, track } from "./analytics";
import { Sigil } from "./components/Sigil";
import { ShopLink } from "./components/ShopLink";
import { BmcCup } from "./components/BmcCup";
import { Support } from "./components/Support";
import { GROUPS, HEROES, ITEMS, PRICES, SORTS, STORES, Store, amazonUrl, useStore } from "./shop";
import "./styles.css";

/** One drawn icon per group (no product photos: Amazon doesn't allow copying them). */
const ICON: Record<string, JSX.Element> = {
  Doomsday: <><path d="M5 4h14v7a7 7 0 0 1-14 0z" /><path d="M8.5 10h2.5M13 10h2.5M12 13v3" /></>,
  Comics: <><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h11" /></>,
  "Toys & figures": <><circle cx="12" cy="6.5" r="2.8" /><path d="M7 21v-6a5 5 0 0 1 10 0v6" /></>,
  LEGO: <><rect x="4" y="9" width="16" height="10" /><path d="M7 9V6.5h3V9M14 9V6.5h3V9" /></>,
  "Films & series": <><rect x="3.5" y="5" width="17" height="14" /><path d="M3.5 9h17M3.5 15h17M8 5v14M16 5v14" /></>,
  "Books & guides": <><path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5z" /><path d="M12 6v14.5" /></>,
  Clothing: <><path d="M8.5 4 4 6.5l1.8 4L8 9.5V20h8V9.5l2.2 1 1.8-4L15.5 4a3.5 3.5 0 0 1-7 0z" /></>,
  "Home & desk": <><path d="M5 8h11v8a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" /><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" /></>,
  Games: <><rect x="3" y="8" width="18" height="10" rx="5" /><path d="M7.5 13h3M9 11.5v3" /><circle cx="15" cy="12" r=".6" fill="currentColor" /><circle cx="17" cy="14" r=".6" fill="currentColor" /></>,
};

function Shop() {
  const [store, setStore] = useStore();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("All");
  const [hero, setHero] = useState("");
  const [price, setPrice] = useState(-1);
  const [sort, setSort] = useState(0);
  const [support, setSupport] = useState(false);
  const closeSupport = useCallback(() => setSupport(false), []);

  const switchStore = (s: Store) => { setStore(s); setPrice(-1); track("shop_store", { store: s }); };

  // Search and hero narrow everything; the group chips show how many of those are in each group.
  const matching = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return ITEMS.filter((it) => {
      if (hero && !it.heroes.includes(hero)) return false;
      const hay = `${it.name} ${it.blurb} ${it.search} ${it.group}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [q, hero]);
  const shown = group === "All" ? matching : matching.filter((it) => it.group === group);
  const count = (g: string) => (g === "All" ? matching.length : matching.filter((it) => it.group === g).length);
  const heroes = useMemo(() => Object.entries(HEROES).filter(([k]) => ITEMS.some((it) => it.heroes.includes(k))).sort((a, b) => a[1].localeCompare(b[1])), []);

  return (
    <>
      <header className="nav">
        <a className="brand" href="../" aria-label="Road to Doomsday, home">
          <Sigil />
          <span className="brand-text">
            <small>Road to</small>
            <b>Doomsday</b>
          </span>
        </a>
        <ShopLink href="./" current />
        <button className="nav-cup" onClick={() => { setSupport(true); track("support_open", { from: "shop_nav" }); }} aria-label="Buy me a coffee" title="Buy me a coffee">
          <BmcCup />
        </button>
      </header>

      <main className="shop">
        <div className="shop-head">
          <div>
            <p className="shop-eb">Gear up for Doomsday</p>
            <h1>Shop</h1>
          </div>
          <div className="shop-store" role="group" aria-label="Shop from">
            <span>Shop from</span>
            {(Object.keys(STORES) as Store[]).map((s) => (
              <button key={s} className={store === s ? "on" : ""} aria-pressed={store === s} onClick={() => switchStore(s)}>{STORES[s].label}</button>
            ))}
          </div>
        </div>
        <p className="shop-sub">Licensed Marvel merch on Amazon, picked for fans on the road to Doomsday.</p>

        <input className="shop-search" type="search" placeholder="Search LEGO, comics, figures…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the shop" />

        <div className="shop-chips" role="group" aria-label="Group">
          {["All", ...GROUPS].map((g) => (
            <button key={g} className={`shop-chip${group === g ? " on" : ""}`} aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g}<small>{count(g)}</small>
            </button>
          ))}
        </div>

        <div className="shop-menus">
          <label className="shop-sel">
            <span>Hero</span>
            <select value={hero} onChange={(e) => setHero(e.target.value)}>
              <option value="">All</option>
              {heroes.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="shop-sel">
            <span>Price</span>
            <select value={price} onChange={(e) => setPrice(Number(e.target.value))}>
              <option value={-1}>Any</option>
              {PRICES[store].map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
            </select>
          </label>
          <label className="shop-sel">
            <span>Sort on Amazon</span>
            <select value={sort} onChange={(e) => setSort(Number(e.target.value))}>
              {SORTS.map((s, i) => <option key={s.label} value={i}>{s.label}</option>)}
            </select>
          </label>
        </div>

        {shown.length ? (
          <ul className="shop-grid">
            {shown.map((it) => (
              <li key={it.name} className="shop-card">
                <span className="shop-ic" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICON[it.group]}</svg>
                </span>
                <div>
                  <b>{it.name}</b>
                  <p>{it.blurb}</p>
                  <a href={amazonUrl(it, store, price, sort)} target="_blank" rel="sponsored nofollow noopener noreferrer" onClick={() => track("shop_click", { item: it.name, store })}>Shop on Amazon ↗</a>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="shop-none">Nothing matches that. <button onClick={() => { setQ(""); setHero(""); setGroup("All"); }}>Clear filters</button></p>
        )}

        <p className="shop-disc">As an Amazon Associate, Road to Doomsday earns from qualifying purchases. Links open Amazon search results.</p>
      </main>
      <Support open={support} onClose={closeSupport} />
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <>
    <Shop />
    <Analytics />
  </>
);

// ── Shop ────────────────────────────────────────────────────────────────────
// Every item is an Amazon search, not one product: it never goes out of stock
// and needs no product IDs. The list lives in shop-items.csv (one row per item,
// columns separated by |), so it can be edited like a spreadsheet:
//   group | name | blurb | heroes (comma-separated) | search words
import { useState } from "react";
import raw from "./shop-items.csv?raw";
import { detectRegion } from "./release";

export type Store = "in" | "com";

/** One Amazon Associates tracking ID per store: each only earns on its own store. */
export const STORES: Record<Store, { label: string; host: string; tag: string; currency: string }> = {
  in: { label: "India", host: "www.amazon.in", tag: "sankitdev00-21", currency: "₹" },
  com: { label: "US", host: "www.amazon.com", tag: "sankitdev01-20", currency: "$" },
};

export interface Item {
  group: string;
  name: string;
  blurb: string;
  heroes: string[];
  search: string;
}

export const ITEMS: Item[] = raw
  .split(/\r?\n/)
  .slice(1)
  .filter((l) => l.trim())
  .map((l) => {
    const [group, name, blurb, heroes, search] = l.split("|").map((s) => s.trim());
    return { group, name, blurb, heroes: heroes.split(",").map((h) => h.trim()).filter(Boolean), search };
  });

/** Groups in the order the chips show them. */
export const GROUPS = ["Doomsday", "Comics", "Toys & figures", "LEGO", "Films & series", "Books & guides", "Clothing", "Home & desk", "Games"];

export const HEROES: Record<string, string> = {
  doom: "Doctor Doom", avengers: "Avengers (team)", "iron-man": "Iron Man", "captain-america": "Captain America",
  thor: "Thor", loki: "Loki", "spider-man": "Spider-Man", "x-men": "X-Men", "fantastic-four": "Fantastic Four",
  thunderbolts: "Thunderbolts", wanda: "Scarlet Witch", thanos: "Thanos", kang: "Kang", hulk: "Hulk",
  "black-panther": "Black Panther", "doctor-strange": "Doctor Strange", guardians: "Guardians of the Galaxy",
  deadpool: "Deadpool", "captain-marvel": "Captain Marvel", "black-widow": "Black Widow", "ant-man": "Ant-Man",
  bucky: "Bucky", daredevil: "Daredevil", venom: "Venom", hawkeye: "Hawkeye", "ms-marvel": "Ms. Marvel",
  "moon-knight": "Moon Knight", "shang-chi": "Shang-Chi", eternals: "Eternals",
};

/** Price ranges, in each store's own currency. Amazon's filter (p_36) counts in cents / paise. */
export const PRICES: Record<Store, { label: string; min?: number; max?: number }[]> = {
  in: [
    { label: "Under ₹500", max: 500 },
    { label: "₹500 – ₹1,500", min: 500, max: 1500 },
    { label: "₹1,500 – ₹5,000", min: 1500, max: 5000 },
    { label: "Over ₹5,000", min: 5000 },
  ],
  com: [
    { label: "Under $25", max: 25 },
    { label: "$25 – $50", min: 25, max: 50 },
    { label: "$50 – $100", min: 50, max: 100 },
    { label: "Over $100", min: 100 },
  ],
};

export const SORTS = [
  { label: "Best match", s: "" },
  { label: "Price: low to high", s: "price-asc-rank" },
  { label: "Price: high to low", s: "price-desc-rank" },
  { label: "Top reviews", s: "review-rank" },
  { label: "Newest", s: "date-desc-rank" },
];

/** The Amazon search link for an item, with this store's tracking ID. */
export function amazonUrl(item: Item, store: Store, price = -1, sort = 0) {
  const st = STORES[store];
  const q = new URLSearchParams({ k: item.search });
  const p = PRICES[store][price];
  if (p) q.set("rh", `p_36:${p.min ? p.min * 100 : ""}-${p.max ? p.max * 100 : ""}`);
  if (SORTS[sort]?.s) q.set("s", SORTS[sort].s);
  q.set("tag", st.tag);
  return `https://${st.host}/s?${q}`;
}

const KEY = "rtd.store";

/** India → amazon.in, everyone else → amazon.com, unless the visitor picked one. */
export function useStore(): [Store, (s: Store) => void] {
  const [store, setStore] = useState<Store>(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "in" || saved === "com") return saved;
    } catch { /* storage blocked */ }
    return detectRegion() === "IN" ? "in" : "com";
  });
  const set = (s: Store) => {
    setStore(s);
    try { localStorage.setItem(KEY, s); } catch { /* ignore */ }
  };
  return [store, set];
}

import { useEffect, useState } from "react";

// "12,481 visitors · 37 watching now", from /api/visits. Each browser gets a
// random id (kept in localStorage) so it's counted once; while the tab is in
// view it sends a heartbeat every minute so it counts as "watching now".
// If the counter isn't set up or fails, nothing is shown.

const KEY = "rtd.vid";
const BEAT_MS = 60_000;

function visitorId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return null; // private mode: just read the numbers
  }
}

const API = `${import.meta.env.VITE_API_ORIGIN || ""}/api/visits`;
const fmt = (n: number) => n.toLocaleString("en-US");

export function VisitorCount() {
  const [c, setC] = useState<{ total: number; online: number } | null>(null);

  useEffect(() => {
    const id = visitorId();
    let timer = 0;
    let stopped = false;
    const beat = async () => {
      try {
        const r = id
          ? await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }), keepalive: true })
          : await fetch(API);
        if (!r.ok) throw new Error(String(r.status));
        const d = await r.json();
        if (!stopped && typeof d.total === "number") setC({ total: d.total, online: d.online });
      } catch {
        stopped = true; // not set up, or down: stop asking and hide
        setC(null);
        return;
      }
      if (!stopped && document.visibilityState === "visible") timer = window.setTimeout(beat, BEAT_MS);
    };
    // Pause heartbeats in background tabs; catch up as soon as it's visible again.
    const onVis = () => {
      clearTimeout(timer);
      if (!stopped && document.visibilityState === "visible") beat();
    };
    beat();
    document.addEventListener("visibilitychange", onVis);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  if (!c) return null;
  return (
    <p className="foot-visits" aria-live="polite">
      <span><b>{fmt(c.total)}</b> {c.total === 1 ? "visitor" : "visitors"}</span>
      <span className="foot-live"><i aria-hidden="true" /><span><b>{fmt(c.online)}</b> watching now</span></span>
    </p>
  );
}

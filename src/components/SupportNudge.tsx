import { RefObject, useEffect, useState } from "react";
import { track } from "../analytics";

// A small "Enjoying the site?" card that slides in at the bottom of the screen
// once the visitor scrolls down to the footer. It hides again when they scroll
// back up, and never comes back after they close it or tap a support button.

const KEY = "rtd.nudge.done";

const isDone = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/** Stop showing the card (call this whenever Support is opened, from anywhere). */
export function markNudgeDone() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* private mode: it may show again next visit, which is fine */
  }
}

export function SupportNudge({ target, href }: { target: RefObject<HTMLElement>; href: string }) {
  const [done, setDone] = useState(isDone);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = target.current;
    if (done || !el) return;
    let timer = 0;
    let shown = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.isIntersecting) {
          // A short pause, so it doesn't pop up the instant the footer appears.
          timer = window.setTimeout(() => {
            setVisible(true);
            if (!shown) { shown = true; track("support_nudge_shown"); }
          }, 700);
        } else setVisible(false);
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => { clearTimeout(timer); io.disconnect(); };
  }, [done, target]);

  if (done) return null;

  const close = () => {
    markNudgeDone();
    setVisible(false);
    track("support_nudge_dismissed");
    // Let the slide-out finish before removing it.
    window.setTimeout(() => setDone(true), 300);
  };
  const support = () => {
    markNudgeDone();
    setDone(true);
    track("support_open", { from: "nudge" });
  };

  return (
    <aside className={`nudge${visible ? " on" : ""}`} aria-hidden={!visible} aria-label="Support this site">
      <button className="nudge-x" onClick={close} aria-label="Close" tabIndex={visible ? 0 : -1}>×</button>
      <p className="nudge-title">Enjoying Road to Doomsday?</p>
      <p className="nudge-text">It's free, with no ads. If it helped you get ready, consider chipping in for the hosting.</p>
      <div className="nudge-actions">
        <a className="nudge-go" href={href} target="_blank" rel="noopener noreferrer" onClick={support} tabIndex={visible ? 0 : -1}>Support this site</a>
        <button className="nudge-later" onClick={close} tabIndex={visible ? 0 : -1}>Maybe later</button>
      </div>
    </aside>
  );
}

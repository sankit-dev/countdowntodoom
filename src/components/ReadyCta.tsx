// "How doom-ready are you?": the ways into sharing your score.
//
// One action everywhere: if you haven't ticked anything yet it takes you to the
// watch order and shows you where to tick; once you have, it opens the share card.
//   HeroReady — under the hero buttons, on every screen.
//   NavReady  — laptops: a small score button in the top bar.
//   ReadyDock — phones: a bar at the bottom once you scroll past the hero.

/** A small progress ring with the % in the middle. */
export function ReadyRing({ pct, size = 44 }: { pct: number; size?: number }) {
  const r = 15.5, c = 2 * Math.PI * r;
  return (
    <span className="ready-ring" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 36 36">
        <circle cx="18" cy="18" r={r} className="ready-ring-track" />
        <circle cx="18" cy="18" r={r} className="ready-ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <b>{pct}<small>%</small></b>
    </span>
  );
}

type P = { pct: number; ticked: number; onGo: () => void };

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const ShareIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 14v5h14v-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export function HeroReady({ pct, ticked, onGo }: P) {
  const started = ticked > 0;
  return (
    <button className="hero-ready" onClick={onGo}>
      <ReadyRing pct={pct} size={52} />
      <span className="hero-ready-text">
        <b>{started ? `You're ${pct}% doom-ready` : "How doom-ready are you?"}</b>
        <small>{started ? "Share your score and challenge your friends" : "Tick what you've watched and get your score"}</small>
      </span>
      <span className="hero-ready-go">{started ? <><ShareIcon /> Share</> : <>Find out <Arrow /></>}</span>
    </button>
  );
}

export function NavReady({ pct, ticked, onGo }: P) {
  const started = ticked > 0;
  return (
    <button className={`nav-ready${started ? " on" : ""}`} onClick={onGo}>
      <ReadyRing pct={pct} size={30} />
      <span>{started ? <>Share score</> : <>How doom-ready are you?</>}</span>
    </button>
  );
}

export function ReadyDock({ pct, ticked, onGo, show }: P & { show: boolean }) {
  const started = ticked > 0;
  return (
    <div className={`ready-dock${show ? " show" : ""}`} aria-hidden={!show}>
      <ReadyRing pct={pct} size={44} />
      <span className="ready-dock-text">
        <b>{started ? `You're ${pct}% doom-ready` : "How doom-ready are you?"}</b>
        <small>{started ? `${ticked} watched · share your score` : "Tick what you've watched"}</small>
      </span>
      <button className="ready-dock-go" onClick={onGo} tabIndex={show ? 0 : -1}>
        {started ? <><ShareIcon /> Share</> : <>Start</>}
      </button>
    </div>
  );
}

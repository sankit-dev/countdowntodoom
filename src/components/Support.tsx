import { useEffect, useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { track } from "../analytics";
import { useScrollLock } from "../scrollLock";
import { COFFEE_URL, UPI_ID, UPI_LINK, X_HANDLE } from "../support";
import { BmcCup } from "./BmcCup";

/** A QR code for `text`, drawn as one SVG path. */
function QR({ text }: { text: string }) {
  const { d, n } = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { d, n };
  }, [text]);
  return (
    <svg className="sup-qr" viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label={`UPI QR code for ${UPI_ID}`}>
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}

/** The support popup: Buy Me a Coffee, or UPI (QR code, app link, copyable ID). */
export function Support({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [upi, setUpi] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => { if (!open) { setUpi(false); setCopied(false); } }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  useScrollLock(open);
  if (!open) return null;

  const copy = async () => {
    track("support_upi_copy");
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard blocked: the ID is shown and selectable, so it can be copied by hand */
    }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Support this site" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sup">
        <button className="sup-x" onClick={onClose} aria-label="Close">×</button>
        {!upi ? (
          <>
            <p className="sup-eb">Keep the road open</p>
            <h3>From one fan to another</h3>
            <div className="sup-top">
              <BmcCup size={56} />
              <p>I made this free for every fan, with no ads. If it made your marathon better, a coffee keeps it running.</p>
            </div>
            <p className="sup-love">I love you 3000.</p>
            <p className="sup-sig">— Ankit (<a href={`https://x.com/${X_HANDLE}`} target="_blank" rel="noopener noreferrer">@{X_HANDLE}</a>)</p>
            <a className="sup-go" href={COFFEE_URL} target="_blank" rel="noopener noreferrer" onClick={() => track("support_coffee")}>Buy me a coffee ↗</a>
            <button className="sup-alt" onClick={() => { setUpi(true); track("support_upi"); }}>Pay with UPI</button>
            <p className="sup-small">UPI works with any Indian UPI app.</p>
          </>
        ) : (
          <>
            <p className="sup-eb">Pay with UPI</p>
            <h3>Scan with any UPI app</h3>
            <QR text={UPI_LINK} />
            <code className="sup-id">{UPI_ID}</code>
            <a className="sup-go sup-app" href={UPI_LINK} onClick={() => track("support_upi_app")}>Open UPI app</a>
            <button className="sup-alt" onClick={copy}>{copied ? "Copied ✓" : "Copy UPI ID"}</button>
            <button className="sup-back" onClick={() => setUpi(false)}>← Back</button>
          </>
        )}
      </div>
    </div>
  );
}

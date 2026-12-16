// ── Support ────────────────────────────────────────────────────────────────
// Every support button on the site (topbar, coffee tab, footer, nudge card)
// opens the support popup; its "Buy me a coffee" button opens this page.
export const COFFEE_URL = "https://buymeacoffee.com/sankitdev";

// ── Contact and sponsors (footer) ────────────────────────────────────────────
export const CONTACT_EMAIL = "sankitdev.official@gmail.com";
export const X_HANDLE = "sankitdev";

// Sponsors shown in the footer. Add one by filling in name, logo (a file in
// public/sponsors/, or a full URL) and url. Empty slots up to SPONSOR_SLOTS
// are shown as "Your logo here" boxes that open an email to CONTACT_EMAIL.
export interface Sponsor {
  name: string;
  logo: string;
  url: string;
}
export const SPONSORS: Sponsor[] = [];
export const SPONSOR_SLOTS = 3;

// ── UPI (shown in the support popup to everyone) ─────────────────────────────
// The popup draws its own QR code from this, and phones get an "Open UPI app"
// button with the same details, so the two always match.
export const UPI_ID = "ankitkotak63@ybl";
export const UPI_NAME = "Ankit Singh";
export const UPI_LINK = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&cu=INR`;

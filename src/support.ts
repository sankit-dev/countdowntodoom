// ── Support ────────────────────────────────────────────────────────────────
// Every support button on the site (topbar, coffee tab, footer, nudge card)
// opens this Buy Me a Coffee page in a new tab.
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

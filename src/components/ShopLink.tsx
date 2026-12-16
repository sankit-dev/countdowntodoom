/** The topbar's "Shop" button: outlined gold, cart + word; just the cart on phones. */
export function ShopLink({ href, current }: { href: string; current?: boolean }) {
  return (
    <a className={`nav-shop${current ? " on" : ""}`} href={href} aria-label="Shop" aria-current={current ? "page" : undefined}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 4h2.2l2.3 10.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 8H6.2" />
        <circle cx="9.5" cy="19" r="1.4" />
        <circle cx="17" cy="19" r="1.4" />
      </svg>
      <span>Shop</span>
    </a>
  );
}

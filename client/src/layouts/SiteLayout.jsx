import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Heart, Menu, Minus, Plus, Search, ShoppingBag, Trash2, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useSettings } from "../context/SettingsContext";
import { useToast } from "../context/ToastContext";
import { formatINR } from "../services/format";
import { SearchModal } from "../components/SearchBar";
import { LuxuryMenu } from "../components/LuxuryMenu";

const MARK_SVG = (
  <svg className="mark" viewBox="0 0 20 28" aria-hidden="true">
    <path d="M10 1 19 14 10 27 1 14Z" />
    <path d="M10 6v16" />
  </svg>
);

export function SiteLayout() {
  const { user } = useAuth();
  const { items, totals, drawerOpen, setDrawerOpen, updateQuantity, removeFromCart, wishlistIds } = useCart();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [solidTopbar, setSolidTopbar] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setSolidTopbar(window.scrollY > 80);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setDrawerOpen(false);
  }, [location.pathname, setDrawerOpen]);

  useEffect(() => {
    document.documentElement.style.overflow = menuOpen || drawerOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [menuOpen, drawerOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (drawerOpen) setDrawerOpen(false);
        else if (menuOpen) setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, menuOpen, setDrawerOpen]);

  const handleCheckout = () => {
    if (!items.length) {
      showToast("Your bag is empty.");
      return;
    }
    setDrawerOpen(false);
    navigate("/checkout");
  };

  const freeThreshold = settings?.freeShippingThreshold ?? 5000;
  const remainingForFree = Math.max(0, freeThreshold - totals.subtotal);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>

      <div className={`topbar${solidTopbar ? " is-solid" : ""}`} data-topbar>
        <div className="announce">{settings?.announcement}</div>
        <header className="nav">
          <div className="nav-left">
            <button
              className="icon-btn"
              type="button"
              data-menu-open
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={20} strokeWidth={1.4} />
              <span className="menu-word">Menu</span>
            </button>

            <nav className="nav-links-inline" aria-label="Primary categories">
              <NavLink to="/" end className={({ isActive }) => (isActive ? "is-active" : "")}>
                Home
              </NavLink>
              <NavLink to="/collections" end className={({ isActive }) => (isActive ? "is-active" : "")}>
                Shop
              </NavLink>
              <NavLink to="/collections/featured" className={({ isActive }) => (isActive ? "is-active" : "")}>
                Collections
              </NavLink>
              <NavLink to="/about" className={({ isActive }) => (isActive ? "is-active" : "")}>
                About
              </NavLink>
              <NavLink to="/contact" className={({ isActive }) => (isActive ? "is-active" : "")}>
                Contact
              </NavLink>
            </nav>
          </div>

          <Link className="logo" to="/" aria-label="Minutes2Style home">
            {MARK_SVG}
            <span>{settings?.brandName || "Minutes2Style"}</span>
          </Link>

          <div className="nav-right">
            <button
              type="button"
              className="icon-btn"
              aria-label="Search watches"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={19} strokeWidth={1.4} />
            </button>

            <Link to="/wishlist" className="icon-btn" aria-label={`Wishlist, ${wishlistIds.length} saved`}>
              <Heart size={19} strokeWidth={1.4} />
              {wishlistIds.length > 0 && <span className="cart-count is-on">{wishlistIds.length}</span>}
            </Link>

            <Link
              to={user?.role === "admin" ? "/admin" : "/account"}
              className="icon-btn hide-xs"
              aria-label="Account"
            >
              <User size={19} strokeWidth={1.4} />
            </Link>

            <button
              className="icon-btn"
              type="button"
              aria-label={`Bag, ${totals.count} items`}
              onClick={() => setDrawerOpen(true)}
            >
              <ShoppingBag size={19} strokeWidth={1.4} />
              <span className={`cart-count${totals.count > 0 ? " is-on" : ""}`}>{totals.count}</span>
            </button>

            <Link className="btn btn-gold hide-xs" to="/collections">
              Shop
            </Link>
          </div>
        </header>
      </div>

      {/* Fullscreen Luxury Editorial Menu */}
      <LuxuryMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenCart={() => setDrawerOpen(true)}
        brandName={settings?.brandName}
        markSvg={MARK_SVG}
        settings={settings}
        user={user}
        cartCount={totals.count}
        wishlistCount={wishlistIds.length}
      />

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      <main id="main">
        <Outlet />
      </main>

      {/* Luxury Footer */}
      <footer className="footer" id="footer">
        <div className="footer-grid">
          <div>
            <Link className="logo" to="/">
              {MARK_SVG}
              <span>{settings?.brandName || "Minutes2Style"}</span>
            </Link>
            <p className="footer-line">
              Timepieces curated for men and women — timeless design, dramatic craftsmanship, and insured delivery.
            </p>
            <p style={{ marginTop: 14, fontSize: 13, color: "rgba(241, 234, 221, 0.68)" }}>
              {settings?.storeName} · {settings?.storeAddress}
            </p>
          </div>

          <div className="footer-col">
            <h4>Collections</h4>
            <ul>
              <li>
                <Link to="/collections/mens">Men&apos;s Watches</Link>
              </li>
              <li>
                <Link to="/collections/womens">Women&apos;s Watches</Link>
              </li>
              <li>
                <Link to="/collections/new-arrivals">New Arrivals</Link>
              </li>
              <li>
                <Link to="/collections/best-sellers">Best Sellers</Link>
              </li>
              <li>
                <Link to="/collections/sale">Boutique Sale</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Client Care</h4>
            <ul>
              <li>
                <Link to="/orders">Track Your Order</Link>
              </li>
              <li>
                <Link to="/wishlist">Saved Wishlist</Link>
              </li>
              <li>
                <Link to="/about">Store Location &amp; Hours</Link>
              </li>
              <li>
                <Link to="/contact">Boutique Concierge</Link>
              </li>
              <li>
                <Link to="/account">My Account</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Maison</h4>
            <ul>
              <li>
                <a href={`mailto:${settings?.supportEmail || "concierge@mswatches.in"}`}>
                  {settings?.supportEmail || "concierge@mswatches.in"}
                </a>
              </li>
              {settings?.supportPhone && <li>{settings.supportPhone}</li>}
              {settings?.whatsappNumber && (
                <li>
                  <a
                    href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp Concierge
                  </a>
                </li>
              )}
              <li>
                <Link to="/admin">CMS Admin Portal</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            &copy; {new Date().getFullYear()} {settings?.brandName || "Minutes2Style"}. All rights reserved.
          </span>
          <span>Insured Delivery · 30-Day Unworn Returns · Authentic Boutique Guarantee</span>
        </div>
      </footer>

      {/* Cart Drawer */}
      <div className={`drawer${drawerOpen ? " is-open" : ""}`} hidden={!drawerOpen}>
        <button
          className="drawer-shade"
          type="button"
          aria-label="Close bag"
          onClick={() => setDrawerOpen(false)}
        />
        <aside className="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title">
          <div className="drawer-head">
            <h2 id="cart-title">Your bag ({totals.count})</h2>
            <button
              className="icon-btn"
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close bag"
            >
              <X size={20} />
            </button>
          </div>

          <ul className="drawer-items">
            {items.length === 0 ? (
              <li className="drawer-empty">
                <p style={{ marginBottom: 14 }}>Your bag is currently empty.</p>
                <Link to="/collections" className="btn btn-line btn-sm" onClick={() => setDrawerOpen(false)}>
                  Browse Watches
                </Link>
              </li>
            ) : (
              items.map((item) => (
                <li key={item.key}>
                  <Link to={`/products/${item.slug}`} className="thumb" onClick={() => setDrawerOpen(false)}>
                    <img src={item.image} alt={item.name} />
                  </Link>
                  <div>
                    <Link
                      to={`/products/${item.slug}`}
                      className="nm"
                      style={{ textDecoration: "none" }}
                      onClick={() => setDrawerOpen(false)}
                    >
                      {item.name}
                    </Link>
                    {item.variantName && (
                      <p style={{ fontSize: 12, color: "var(--muted)" }}>{item.variantName}</p>
                    )}
                    <div className="price-row" style={{ marginTop: 4 }}>
                      <span className="pr" style={{ color: "var(--ink)", fontWeight: 500 }}>
                        {formatINR(item.unitPrice)}
                      </span>
                      {item.originalPrice > item.unitPrice && (
                        <span className="price-orig" style={{ fontSize: 11.5 }}>
                          {formatINR(item.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: "grid", gap: 6, justifyItems: "end" }}>
                    <div className="qty">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, -1)}
                        aria-label={`Decrease ${item.name}`}
                      >
                        <Minus size={13} style={{ margin: "auto" }} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, 1)}
                        aria-label={`Increase ${item.name}`}
                      >
                        <Plus size={13} style={{ margin: "auto" }} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      style={{ fontSize: 11, color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: 4 }}
                    >
                      <Trash2 size={11} /> Remove
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>

          <div className="drawer-foot">
            {totals.savings > 0 && (
              <p className="drawer-sub" style={{ fontSize: 13, color: "var(--gold)", fontWeight: 500 }}>
                <span>You save</span>
                <span>-{formatINR(totals.savings)}</span>
              </p>
            )}
            <p className="drawer-sub">
              <span>Subtotal</span>
              <span>{formatINR(totals.subtotal)}</span>
            </p>
            <p className="drawer-note">
              {totals.subtotal === 0
                ? "Insured presentation box included with every timepiece."
                : remainingForFree === 0
                  ? "Complimentary insured delivery unlocked."
                  : `Add ${formatINR(remainingForFree)} more for complimentary insured delivery.`}
            </p>
            <div className="drawer-actions">
              <Link className="btn btn-line btn-sm" to="/cart" onClick={() => setDrawerOpen(false)}>
                View Cart
              </Link>
              <button className="btn btn-gold btn-sm" type="button" onClick={handleCheckout}>
                Checkout
              </button>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

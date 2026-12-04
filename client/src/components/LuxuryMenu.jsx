import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Heart, Search, ShoppingBag, User, X } from "lucide-react";

const DESKTOP_MENU_ITEMS = [
  {
    num: "01",
    label: "The Flagship Stage",
    sub: "Interactive Calibre Ouvert movement tour",
    to: "/",
    image: "/assets/img/w1_cushion.webp",
    fit: "contain",
    badge: "Signature Reference",
    caption: "Open-worked rose gold movement with live mechanical hands.",
  },
  {
    num: "02",
    label: "Men's Watches",
    sub: "Chronographs, skeletonized & steel icons",
    to: "/collections/mens",
    image: "/assets/img/w6_cushion.webp",
    fit: "contain",
    badge: "Men's Collection",
    caption: "Bold 40–42 mm cases engineered for architectural presence.",
  },
  {
    num: "03",
    label: "Women's Watches",
    sub: "Fired enamel, sunray & tailored dress pieces",
    to: "/collections/womens",
    image: "/assets/img/w2_cushion.webp",
    fit: "contain",
    badge: "Women's Collection",
    caption: "Luminous 38–39 mm silhouettes crafted in warm gold and suede.",
  },
  {
    num: "04",
    label: "New Arrivals",
    sub: "Latest editions fresh from the finishing bench",
    to: "/collections/new-arrivals",
    image: "/assets/img/w4_cushion.webp",
    fit: "contain",
    badge: "Latest Releases",
    caption: "Botanical forest sunray and small-seconds collector dials.",
  },
  {
    num: "05",
    label: "Boutique Sale",
    sub: "Privileged boutique pricing on select dials",
    to: "/collections/sale",
    image: "/assets/img/editorial_marble.webp",
    fit: "cover",
    badge: "Privileged Offers",
    caption: "Up to 25% boutique savings on curated men's and women's pieces.",
  },
  {
    num: "06",
    label: "Boutique & Contact",
    sub: "Showroom address, hours & boutique concierge",
    to: "/about",
    image: "/assets/img/detail_movement.webp",
    fit: "cover",
    badge: "Minutes2Style Maison",
    caption: "Visit our flagship showroom or connect with our concierge.",
  },
  {
    num: "07",
    label: "Track Order",
    sub: "Live insured dispatch status & order lookup",
    to: "/orders",
    image: "/assets/img/box-768.webp",
    fit: "contain",
    badge: "Client Concierge",
    caption: "Every watch arrives insured in our lacquered presentation box.",
  },
];

const MOBILE_MENU_ITEMS = [
  { label: "Home", to: "/" },
  { label: "Shop", to: "/collections" },
  { label: "Collections", to: "/collections/featured" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

export function LuxuryMenu({
  open,
  onClose,
  onOpenSearch,
  onOpenCart,
  brandName,
  markSvg,
  settings,
  user,
  cartCount,
  wishlistCount,
}) {
  const location = useLocation();
  const [hoveredIdx, setHoveredIdx] = useState(0);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (open) {
      const currentIdx = DESKTOP_MENU_ITEMS.findIndex((item) => item.to === location.pathname);
      setHoveredIdx(currentIdx >= 0 ? currentIdx : 0);
      const t = setTimeout(() => closeBtnRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [open, location.pathname]);

  const active = DESKTOP_MENU_ITEMS[hoveredIdx] || DESKTOP_MENU_ITEMS[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="lux-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Minutes2Style Navigation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="lux-menu-guilloche" aria-hidden="true" />

          <div className="lux-menu-inner">
            {/* Top Bar */}
            <header className="lux-menu-top">
              <button
                ref={closeBtnRef}
                type="button"
                className="lux-menu-close"
                onClick={onClose}
                aria-label="Close menu"
              >
                <X size={18} strokeWidth={1.5} />
                <span>Close</span>
              </button>

              <Link to="/" className="lux-menu-brand" onClick={onClose}>
                {markSvg}
                <span>{brandName || "Minutes2Style"}</span>
              </Link>

              <div className="lux-menu-tools">
                <button
                  type="button"
                  className="lux-tool-btn"
                  onClick={() => {
                    onClose();
                    onOpenSearch();
                  }}
                  aria-label="Search watches"
                >
                  <Search size={17} />
                  <span className="hide-xs">Search</span>
                </button>
                <Link to="/wishlist" className="lux-tool-btn" onClick={onClose} aria-label="Wishlist">
                  <Heart size={17} />
                  {wishlistCount > 0 && <span className="lux-pill-badge">{wishlistCount}</span>}
                </Link>
                <Link
                  to={user?.role === "admin" ? "/admin" : "/account"}
                  className="lux-tool-btn hide-xs"
                  onClick={onClose}
                  aria-label="Account"
                >
                  <User size={17} />
                </Link>
                <button
                  type="button"
                  className="lux-tool-btn"
                  onClick={() => {
                    onClose();
                    onOpenCart();
                  }}
                  aria-label="Open bag"
                >
                  <ShoppingBag size={17} />
                  {cartCount > 0 && <span className="lux-pill-badge">{cartCount}</span>}
                </button>
              </div>
            </header>

            {/* Editorial Split Body */}
            <div className="lux-menu-grid">
              <nav aria-label="Main boutique navigation" className="lux-menu-nav">
                <div className="lux-menu-desktop">
                  <p className="eyebrow" style={{ color: "var(--gold-deep)", marginBottom: 10 }}>
                    Boutique Directory
                  </p>
                  <ul>
                    {DESKTOP_MENU_ITEMS.map((item, idx) => {
                      const isActive = idx === hoveredIdx;
                      return (
                        <motion.li
                          key={item.to}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.38, delay: 0.04 * idx, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <Link
                            to={item.to}
                            className={`lux-menu-row${isActive ? " is-active" : ""}`}
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onFocus={() => setHoveredIdx(idx)}
                            onClick={onClose}
                          >
                            <span className="lux-menu-num">{item.num}</span>
                            <span className="lux-menu-text">
                              <span className="lux-menu-title">{item.label}</span>
                              <span className="lux-menu-sub">{item.sub}</span>
                            </span>
                            <ArrowUpRight className="lux-menu-arrow" size={20} strokeWidth={1.4} />
                          </Link>
                        </motion.li>
                      );
                    })}
                  </ul>
                </div>

                <div className="lux-menu-mobile">
                  <p className="eyebrow" style={{ color: "var(--gold-deep)", marginBottom: 10 }}>
                    Navigation
                  </p>
                  <ul>
                    {MOBILE_MENU_ITEMS.map((item, idx) => {
                      const isActive = location.pathname === item.to;
                      return (
                        <motion.li
                          key={item.to}
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.34, delay: 0.04 * idx, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <Link
                            to={item.to}
                            className={`lux-menu-row${isActive ? " is-active" : ""}`}
                            onClick={onClose}
                          >
                            <span className="lux-menu-text">
                              <span className="lux-menu-title">{item.label}</span>
                            </span>
                            <ArrowUpRight className="lux-menu-arrow" size={18} strokeWidth={1.4} />
                          </Link>
                        </motion.li>
                      );
                    })}
                  </ul>
                </div>
              </nav>

              {/* Right Live Preview Spotlight */}
              <aside className="lux-menu-preview" aria-label="Featured collection preview">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.to}
                    className="lux-preview-card"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="lux-preview-media">
                      <img
                        src={active.image}
                        alt={active.label}
                        style={{
                          objectFit: active.fit || "cover",
                          padding: active.fit === "contain" ? 16 : 0,
                        }}
                      />
                      <span className="lux-preview-badge">{active.badge}</span>
                    </div>
                    <div className="lux-preview-body">
                      <h3>{active.label}</h3>
                      <p>{active.caption}</p>
                      <Link to={active.to} className="btn btn-gold btn-sm" onClick={onClose}>
                        Explore Now <ArrowUpRight size={14} />
                      </Link>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </aside>
            </div>

            {/* Bottom Concierge Strip */}
            <footer className="lux-menu-foot">
              <div className="lux-menu-foot-meta">
                <span>{settings?.storeName || "Minutes2Style Flagship Boutique"}</span>
                <span>{settings?.storeHours || "Mon – Sun · 11:00 AM – 8:30 PM IST"}</span>
                <span>{settings?.supportEmail || "concierge@mswatches.in"}</span>
              </div>
              <div className="lux-menu-foot-links">
                <Link to="/collections" onClick={onClose}>
                  Full Catalog
                </Link>
                <Link to="/account" onClick={onClose}>
                  Client Account
                </Link>
                <Link to="/admin" onClick={onClose}>
                  Admin CMS
                </Link>
              </div>
            </footer>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

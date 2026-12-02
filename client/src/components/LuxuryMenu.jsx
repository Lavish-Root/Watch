import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Heart, Search, ShoppingBag, User, X } from "lucide-react";

const MENU_ITEMS = [
  {
    label: "Home",
    to: "/",
    image: "/assets/img/w1_cushion.webp",
    fit: "contain",
    badge: "Flagship Stage",
    caption: "Timeless elegance on your wrist — interactive horology showcase.",
  },
  {
    label: "Shop",
    to: "/collections",
    image: "/assets/img/w6_cushion.webp",
    fit: "contain",
    badge: "All Timepieces",
    caption: "Explore men's and women's curated luxury watches.",
  },
  {
    label: "Collections",
    to: "/collections/featured",
    image: "/assets/img/w2_cushion.webp",
    fit: "contain",
    badge: "Curated Editions",
    caption: "Featured icons, new arrivals, and signature craft.",
  },
  {
    label: "About",
    to: "/about",
    image: "/assets/img/dolly_visit.webp",
    fit: "cover",
    badge: "MS WATCHES Maison",
    caption: "Discover our boutique ethos and Dolly Chai Wala's store visit.",
  },
  {
    label: "Contact",
    to: "/contact",
    image: "/assets/img/detail_movement.webp",
    fit: "cover",
    badge: "Client Concierge",
    caption: "Visit the flagship boutique or connect with our watch concierge.",
  },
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
      const currentIdx = MENU_ITEMS.findIndex((item) => item.to === location.pathname);
      setHoveredIdx(currentIdx >= 0 ? currentIdx : 0);
      const t = setTimeout(() => closeBtnRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [open, location.pathname]);

  const active = MENU_ITEMS[hoveredIdx] || MENU_ITEMS[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="lux-menu"
          role="dialog"
          aria-modal="true"
          aria-label="MS WATCHES Navigation"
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
                <span>{brandName || "MS WATCHES"}</span>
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
                <p className="eyebrow" style={{ color: "var(--gold-deep)", marginBottom: 10 }}>
                  Navigation
                </p>
                <ul>
                  {MENU_ITEMS.map((item, idx) => {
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
                          <span className="lux-menu-text">
                            <span className="lux-menu-title">{item.label}</span>
                          </span>
                          <ArrowUpRight className="lux-menu-arrow" size={20} strokeWidth={1.4} />
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>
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
                <span>{settings?.storeName || "MS WATCHES Flagship Boutique"}</span>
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

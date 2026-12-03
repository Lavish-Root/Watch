import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Clock, Headphones, PackageCheck, RefreshCw, ShieldCheck } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
import { HeroStage } from "../components/HeroStage";
import { ProductCard } from "../components/ProductCard";
import { QuickViewModal } from "../components/QuickViewModal";
import { EditorialShowcase } from "../components/EditorialShowcase";
import { DollyVisitSection } from "../components/DollyVisitSection";
import { useSettings } from "../context/SettingsContext";
import { useDocumentSeo } from "../hooks/useDocumentSeo";
import { FALLBACK_PRODUCTS } from "../data/catalogFallback";
import { apiRequest } from "../services/api";

const FEATURED_COLLECTIONS = [
  { title: "Men's Watches", to: "/collections/mens", img: "/assets/img/w6_cushion.webp", photo: false },
  { title: "Women's Watches", to: "/collections/womens", img: "/assets/img/w2_cushion.webp", photo: false },
  { title: "Luxury Collection", to: "/collections/featured", img: "/assets/img/w1_cushion.webp", photo: false },
  { title: "Sale Collection", to: "/collections/sale", img: "/assets/img/editorial_marble.webp", photo: true },
];

const ATELIER_ITEMS = [
  {
    image: "detail_movement",
    title: "Cut back to its bones",
    text: "The plate is opened until only what holds the wheels is left, then every edge is bevelled and polished by hand.",
  },
  {
    image: "detail_balance",
    title: "The balance",
    text: "Eighteen gold screws round the rim, a blued spring inside it. It is what keeps the time.",
  },
  {
    image: "detail_dial",
    title: "Enamel, fired",
    text: "An ivory dial with gold indices set proud of it, so each one catches the light on its own.",
  },
  {
    image: "detail_crown",
    title: "The crown",
    text: "Knurled so it turns under a thumb, and polished to the same mirror as the case.",
  },
];

const CURATED_TABS = [
  { key: "all", label: "All Timepieces" },
  { key: "mens", label: "Men's Watches" },
  { key: "womens", label: "Women's Watches" },
  { key: "new-arrivals", label: "New Arrivals" },
  { key: "best-sellers", label: "Best Sellers" },
  { key: "sale", label: "Sale Collection" },
];

export function HomePage() {
  const { settings } = useSettings();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [quickProduct, setQuickProduct] = useState(null);

  const [email, setEmail] = useState("");
  const [newsletterNote, setNewsletterNote] = useState("");
  const [submittingEmail, setSubmittingEmail] = useState(false);

  const orgSchema = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "Store",
      name: settings?.brandName || "Minutes2Style",
      description: settings?.seo?.defaultDescription,
      url: typeof window !== "undefined" ? window.location.origin : "",
      email: settings?.supportEmail,
    }),
    [settings]
  );

  useDocumentSeo({
    title: settings?.seo?.defaultTitle || "Minutes2Style · Timeless Elegance on Your Wrist",
    description: settings?.seo?.defaultDescription,
    canonicalPath: "/",
    ogImage: settings?.seo?.ogImage || "/assets/poster.webp",
    structuredData: orgSchema,
  });

  useEffect(() => {
    let active = true;
    apiRequest("/api/products?limit=24")
      .then((res) => {
        if (active) setProducts(res.products || []);
      })
      .catch((err) => {
        if (active && err?.isBackendUnavailable) setProducts(FALLBACK_PRODUCTS);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    if (activeTab === "all") return products;
    return products.filter((p) => {
      if (activeTab === "mens") return p.gender === "mens" || p.gender === "unisex";
      if (activeTab === "womens") return p.gender === "womens" || p.gender === "unisex";
      if (activeTab === "new-arrivals") return p.isNewArrival || p.collections?.includes("new-arrivals");
      if (activeTab === "best-sellers") return p.isBestSeller || p.collections?.includes("best-sellers");
      if (activeTab === "sale") return p.discountPercent > 0 || p.collections?.includes("sale");
      return true;
    });
  }, [products, activeTab]);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    const val = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      setNewsletterNote("Please enter a valid email address.");
      return;
    }
    setSubmittingEmail(true);
    try {
      const res = await apiRequest("/api/newsletter", {
        method: "POST",
        body: { email: val, source: "homepage" },
      });
      setNewsletterNote(res.message || "You are subscribed.");
      setEmail("");
    } catch (err) {
      setNewsletterNote(err.message || "Unable to subscribe right now.");
    } finally {
      setSubmittingEmail(false);
    }
  };

  const homeRef = useRef(null);

  useLayoutEffect(() => {
    const scope = homeRef.current;
    if (!scope) return;
    const ctx = gsap.context(() => {
      const animateGroup = (selector, yDist = 20) => {
        gsap.utils.toArray(selector).forEach((el, i) => {
          gsap.from(el, {
            autoAlpha: 0,
            y: yDist,
            duration: 0.65,
            ease: "power2.out",
            delay: (i % 4) * 0.06,
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 94%",
              once: true,
            },
          });
        });
      };

      animateGroup(".metrics-bar .metric-item", 16);
      animateGroup(".dual-card", 22);
      animateGroup(".cat-card", 22);
      animateGroup(".atelier-head, .atelier-grid li", 24);
      animateGroup(".trust li", 20);
      animateGroup(".signup-inner > *", 18);
    }, homeRef);

    return () => ctx.revert();
  }, []);

  return (
    <>
      {/* Preserved GSAP ScrollTrigger Pinned Stage */}
      <HeroStage liveProducts={products} />

      <div ref={homeRef}>

      {/* Boutique Highlights Metrics Strip */}
      <section className="metrics-bar" aria-label="Minutes2Style highlights">
        <div className="metrics-inner">
          <div className="metric-item">
            <strong>10K+</strong>
            <span>Happy Collectors</span>
          </div>
          <div className="metric-item">
            <strong>6 Hz</strong>
            <span>Regulated Precision</span>
          </div>
          <div className="metric-item">
            <strong>4.9 ★</strong>
            <span>Client Rating</span>
          </div>
          <div className="metric-item metric-cta">
            <Link to="/collections" className="btn btn-gold btn-sm">
              Explore All Watches <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Explore Our Collections — Porcelain White Section matching Reference */}
      <section className="section-pad silk-surface" aria-labelledby="featured-cols-heading">
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: 34 }}>
            <p className="eyebrow">Minutes2Style · Boutique Directory</p>
            <h2 id="featured-cols-heading" className="display-title" style={{ marginTop: 6 }}>
              Explore Our Collections
            </h2>
            <p style={{ color: "var(--muted)", marginTop: 6, fontSize: 15 }}>
              Find the perfect luxury timepiece for your style.
            </p>
          </div>

          <div className="dual-collection-grid">
            <Link to="/collections/mens" className="dual-card is-mens">
              <div>
                <p className="eyebrow" style={{ color: "var(--gold-deep)", marginBottom: 6 }}>For Him</p>
                <h3>Men&apos;s Collection</h3>
                <p style={{ fontSize: 13.5, color: "var(--muted)", marginBottom: 14 }}>
                  Bold. Classic. Timeless.
                </p>
                <span className="btn btn-gold btn-sm">
                  Shop Men <ArrowRight size={13} />
                </span>
              </div>
              <img src="/assets/img/w6_cushion.webp" alt="Men's Collection" loading="lazy" />
            </Link>

            <Link to="/collections/womens" className="dual-card is-womens">
              <div>
                <p className="eyebrow" style={{ marginBottom: 6 }}>For Her</p>
                <h3>Women&apos;s Collection</h3>
                <p style={{ fontSize: 13.5, color: "var(--muted)", marginBottom: 14 }}>
                  Elegant. Modern. Refined.
                </p>
                <span className="btn btn-dark btn-sm">
                  Shop Women <ArrowRight size={13} />
                </span>
              </div>
              <img src="/assets/img/w2_cushion.webp" alt="Women's Collection" loading="lazy" />
            </Link>
          </div>

          <div className="featured-cats-grid">
            {FEATURED_COLLECTIONS.map((col) => (
              <Link key={col.to} to={col.to} className={`cat-card${col.photo ? " is-photo" : ""}`}>
                <img src={col.img} alt={col.title} loading="lazy" />
                <div className="cat-card-overlay">
                  <h3>{col.title}</h3>
                  <span>
                    Explore Collection <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Live MongoDB Product Catalog Showcase */}
      <section className="section-pad" aria-labelledby="boutique-catalog-heading">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Curated Catalog</p>
              <h2 id="boutique-catalog-heading" className="display-title">
                Signature <span className="it" style={{ color: "var(--gold)" }}>Timepieces</span>
              </h2>
            </div>
            <Link to={activeTab === "all" ? "/collections" : `/collections/${activeTab}`} className="btn btn-line btn-sm">
              Full Catalog <ArrowRight size={14} />
            </Link>
          </div>

          <div className="pill-tabs" style={{ marginBottom: 26 }} role="tablist" aria-label="Filter boutique watches">
            {CURATED_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={activeTab === t.key}
                className={`pill-tab${activeTab === t.key ? " is-active" : ""}`}
                onClick={() => setActiveTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="product-grid">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="p-card" style={{ height: 420 }}>
                  <div className="skeleton" style={{ flex: 1 }} />
                </div>
              ))}
            </div>
          ) : (
            <div className="product-grid">
              {filteredProducts.slice(0, 8).map((p) => (
                <ProductCard key={p._id} product={p} onQuickView={setQuickProduct} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Seen at Minutes2Style — Dolly Chai Wala */}
      <DollyVisitSection />

      {/* Editorial Lookbook Campaign */}
      <EditorialShowcase />

      {/* Preserved Atelier Macro Section */}
      <section className="atelier" id="atelier" aria-labelledby="atelier-title">
        <div className="atelier-head">
          <p className="eyebrow">The Atelier · Craftsmanship</p>
          <h2 className="atelier-title" id="atelier-title">
            Made slowly, at one bench
          </h2>
        </div>
        <ol className="atelier-grid">
          {ATELIER_ITEMS.map((item, idx) => (
            <li key={item.image}>
              <figure>
                <img
                  src={`/assets/img/${item.image}-512.webp`}
                  srcSet={`/assets/img/${item.image}-512.webp 512w, /assets/img/${item.image}.webp 1024w`}
                  sizes="(max-width: 767px) 92vw, 25vw"
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                />
              </figure>
              <p className="atelier-n">{String(idx + 1).padStart(2, "0")}</p>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Why Choose Minutes2Style? */}
      <section className="trust" aria-label="Why Choose Minutes2Style">
        <div className="container" style={{ marginBottom: 24, textAlign: "center" }}>
          <h2 style={{ fontFamily: "var(--display)", fontSize: "clamp(28px, 3.2vw, 40px)", fontWeight: 400 }}>
            Why Choose Minutes2Style?
          </h2>
        </div>
        <ul>
          <li>
            <ShieldCheck />
            <h3>Premium Quality</h3>
            <p>100% Authentic &amp; Bench-Regulated</p>
          </li>
          <li>
            <PackageCheck />
            <h3>Secure Payments</h3>
            <p>Razorpay Verified &amp; Insured COD</p>
          </li>
          <li>
            <RefreshCw />
            <h3>Easy Returns</h3>
            <p>30-Day Unworn Boutique Return</p>
          </li>
          <li>
            <Headphones />
            <h3>Dedicated Support</h3>
            <p>Horology Concierge Assistance</p>
          </li>
        </ul>
      </section>

      {/* Stay Updated Newsletter */}
      <section className="signup" aria-labelledby="signup-title">
        <div className="signup-inner">
          <span className="mark-rule" aria-hidden="true" />
          <h2 id="signup-title" className="signup-title">
            Stay Updated
          </h2>
          <p className="signup-offer">Get exclusive boutique offers and new watch arrivals directly in your inbox.</p>
          <form className="signup-form" onSubmit={handleNewsletter} noValidate>
            <label className="sr" htmlFor="email-inline">
              Email address
            </label>
            <input
              id="email-inline"
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              autoComplete="email"
              required
            />
            <button className="btn btn-gold" type="submit" disabled={submittingEmail}>
              {submittingEmail ? "Joining..." : "Subscribe"} <ArrowRight size={14} />
            </button>
            <p className="form-note" role="status" aria-live="polite">
              {newsletterNote}
            </p>
          </form>
        </div>
      </section>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
      </div>
    </>
  );
}

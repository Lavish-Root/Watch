import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Award,
  Clock,
  Droplets,
  Heart,
  MessageCircle,
  RefreshCw,
  Ruler,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { ProductCard } from "../components/ProductCard";
import { useCart } from "../context/CartContext";
import { useSettings } from "../context/SettingsContext";
import { useDocumentSeo } from "../hooks/useDocumentSeo";
import { getFallbackProductBySlug } from "../data/catalogFallback";
import { apiRequest } from "../services/api";
import { formatINR, getPrimaryImage, resolveMediaUrl } from "../services/format";

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, wishlistIds, toggleWishlist, recentProducts, recordRecentlyViewed } = useCart();
  const { settings } = useSettings();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [detailTab, setDetailTab] = useState("description");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setActiveImageIdx(0);
    setQuantity(1);

    apiRequest(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.related || []);
        setSelectedVariant(res.product?.variants?.[0]?.name || "");
        recordRecentlyViewed(res.product);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.isBackendUnavailable) {
          const fb = getFallbackProductBySlug(slug);
          if (fb?.product) {
            setProduct(fb.product);
            setRelated(fb.related || []);
            setSelectedVariant(fb.product.variants?.[0]?.name || "");
            recordRecentlyViewed(fb.product);
            return;
          }
        }
        setError(err.message || "Timepiece not found.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    window.scrollTo({ top: 0 });
    return () => {
      active = false;
    };
  }, [slug, recordRecentlyViewed]);

  const productSchema = useMemo(() => {
    if (!product) return null;
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      sku: product.sku,
      brand: { "@type": "Brand", name: product.brand || "Minutes2Style" },
      description: product.description,
      image: product.images?.map((i) => i.url) || [],
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: product.sellingPrice,
        availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      },
    };
  }, [product]);

  useDocumentSeo({
    title: product ? `${product.name} · Minutes2Style` : "Timepiece · Minutes2Style",
    description: product?.description,
    canonicalPath: product ? `/products/${product.slug}` : undefined,
    ogImage: product ? getPrimaryImage(product) : undefined,
    structuredData: productSchema,
  });

  if (loading) {
    return (
      <div className="page-shell container">
        <div className="pdp-grid">
          <div className="skeleton" style={{ aspectRatio: "1/1", borderRadius: 10 }} />
          <div style={{ display: "grid", gap: 16 }}>
            <div className="skeleton" style={{ height: 42, width: "60%" }} />
            <div className="skeleton" style={{ height: 28, width: "40%" }} />
            <div className="skeleton" style={{ height: 140 }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="page-shell container" style={{ textAlign: "center", paddingBlock: 120 }}>
        <h1 className="display-title">Timepiece Unavailable</h1>
        <p style={{ color: "var(--muted)", marginBlock: 16 }}>{error}</p>
        <Link to="/collections" className="btn btn-gold">
          Return to Catalog
        </Link>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [{ url: "/assets/img/w1_top.webp", alt: product.name }];
  const currentImg = images[activeImageIdx] || images[0];
  const activeVariant = product.variants?.find((v) => v.name === selectedVariant);
  const effectivePrice = Math.max(1, product.sellingPrice + (activeVariant?.priceDelta || 0));
  const effectiveOrig = Math.max(effectivePrice, product.originalPrice || effectivePrice);
  const availableStock = activeVariant ? Math.min(product.stock, activeVariant.stock) : product.stock;
  const saved = wishlistIds.includes(String(product._id));

  const whatsappUrl = settings?.whatsappNumber
    ? `https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Hello Minutes2Style, I have a question about ${product.name} (${product.sku}).`
      )}`
    : null;

  const otherRecent = recentProducts.filter((r) => r._id !== product._id).slice(0, 4);

  return (
    <>
      <div className="page-shell-dark">
        <div className="container">
          <div className="pdp-grid">
        {/* Left: Vertical Thumbnails + Spotlight Gallery */}
        <div className="pdp-gallery-split">
          <div className="pdp-thumbs-vert">
            {images.map((im, idx) => (
              <button
                key={`${im.url}-${idx}`}
                type="button"
                className={`pdp-thumb${idx === activeImageIdx ? " is-active" : ""}`}
                onClick={() => setActiveImageIdx(idx)}
                aria-label={`View angle ${idx + 1}`}
              >
                <img src={resolveMediaUrl(im.url)} alt={im.alt || `${product.name} view ${idx + 1}`} />
              </button>
            ))}
          </div>

          <div className="pdp-main-img">
            <button
              type="button"
              className={`float-icon${saved ? " is-saved" : ""}`}
              style={{ position: "absolute", top: 14, right: 14, zIndex: 3 }}
              onClick={() => toggleWishlist(product._id, product.name)}
              aria-label="Save to wishlist"
            >
              <Heart size={16} fill={saved ? "currentColor" : "none"} />
            </button>
            <img src={resolveMediaUrl(currentImg.url)} alt={currentImg.alt || product.name} />
          </div>
        </div>

        {/* Right: Luxury Buy Box */}
        <div className="pdp-info">
          <nav aria-label="Breadcrumb" style={{ fontSize: 12, color: "var(--muted)", display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/" style={{ textDecoration: "none" }}>Home</Link>
            <span>&rsaquo;</span>
            <Link to={`/collections/${product.gender === "womens" ? "womens" : "mens"}`} style={{ textDecoration: "none" }}>
              {product.gender === "womens" ? "Women's" : "Men's"}
            </Link>
            <span>&rsaquo;</span>
            <span style={{ color: "var(--gold-deep)" }}>{product.name}</span>
          </nav>

          <h1 className="pdp-title">{product.name}</h1>
          <p style={{ color: "var(--muted)", fontSize: 14 }}>
            {product.brand || "Minutes2Style"} · SKU {product.sku} · {product.tagline}
          </p>

          <div className="price-row">
            <span className="price-sell" style={{ fontSize: 28 }}>
              {formatINR(effectivePrice)}
            </span>
            {effectiveOrig > effectivePrice && (
              <span className="price-orig" style={{ fontSize: 17 }}>
                {formatINR(effectiveOrig)}
              </span>
            )}
            {product.discountPercent > 0 && <span className="badge-discount">{product.discountPercent}% OFF</span>}
          </div>

          <p style={{ fontSize: 13, fontWeight: 500, color: availableStock > 0 ? "#2b4420" : "#8e3b2e" }}>
            {availableStock > 0
              ? availableStock <= 3
                ? `Limited Boutique Stock · Only ${availableStock} left`
                : "In Stock · Insured Dispatch within 24–48 hrs"
              : "Currently Sold Out"}
          </p>

          <ul className="pdp-highlights">
            <li>
              <Clock size={16} /> Precision Horology Movement
            </li>
            <li>
              <Shield size={16} /> Anti-Reflective Sapphire Crystal
            </li>
            <li>
              <Droplets size={16} /> Water Resistant Boutique Construction
            </li>
            <li>
              <Award size={16} /> 2-Year Minutes2Style Workshop Warranty
            </li>
          </ul>

          {product.variants?.length > 0 && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span className="field-label">Color / Strap Finish</span>
                <button
                  type="button"
                  style={{ fontSize: 12, color: "var(--gold-deep)", display: "inline-flex", alignItems: "center", gap: 4 }}
                  onClick={() => setSizeGuideOpen(true)}
                >
                  <Ruler size={13} /> Case Size Guide
                </button>
              </div>
              <div className="variant-list">
                {product.variants.map((v) => (
                  <button
                    key={v.name}
                    type="button"
                    className={`variant-chip${selectedVariant === v.name ? " is-active" : ""}`}
                    onClick={() => setSelectedVariant(v.name)}
                  >
                    <span className="variant-swatch" style={{ backgroundColor: v.colorHex || "#AA9477" }} />
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pdp-buy-row">
            <div className="qty" style={{ height: 48 }}>
              <button
                type="button"
                style={{ width: 40, height: "100%" }}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                -
              </button>
              <span style={{ minWidth: 28 }}>{quantity}</span>
              <button
                type="button"
                style={{ width: 40, height: "100%" }}
                onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn btn-gold"
              style={{ flex: 1, minHeight: 48 }}
              disabled={availableStock <= 0}
              onClick={() => addToCart(product, quantity, selectedVariant, true)}
            >
              <ShoppingBag size={16} />
              {availableStock <= 0 ? "Out of Stock" : "Add to Cart"}
            </button>

            <button
              type="button"
              className="btn btn-line"
              style={{ minHeight: 48 }}
              disabled={availableStock <= 0}
              onClick={() => {
                addToCart(product, quantity, selectedVariant, false);
                navigate("/checkout");
              }}
            >
              Buy Now
            </button>
          </div>

          {/* 3-Box Trust Badges */}
          <div className="pdp-trust-boxes">
            <div className="pdp-trust-box">
              <Truck size={16} style={{ color: "var(--gold)" }} />
              <strong>Free Shipping</strong>
              <span>Orders above {formatINR(settings?.freeShippingThreshold ?? 5000)}</span>
            </div>
            <div className="pdp-trust-box">
              <RefreshCw size={16} style={{ color: "var(--gold)" }} />
              <strong>Easy Returns</strong>
              <span>30-Day Unworn Guarantee</span>
            </div>
            <div className="pdp-trust-box">
              <ShieldCheck size={16} style={{ color: "var(--gold)" }} />
              <strong>Secure Payments</strong>
              <span>Razorpay &amp; Insured COD</span>
            </div>
          </div>

          {whatsappUrl && (
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-line btn-sm" style={{ width: "fit-content" }}>
              <MessageCircle size={14} /> Ask Concierge on WhatsApp
            </a>
          )}

          {/* Tabbed Details */}
          <div style={{ marginTop: 10 }}>
            <div className="pill-tabs" style={{ marginBottom: 14 }}>
              {[
                ["description", "Description"],
                ["specs", "Specifications"],
                ["care", "Shipping & Care"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`pill-tab${detailTab === key ? " is-active" : ""}`}
                  onClick={() => setDetailTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            {detailTab === "description" && (
              <p style={{ color: "var(--muted)", lineHeight: 1.75, fontSize: 14.5 }}>{product.description}</p>
            )}

            {detailTab === "specs" && (
              <dl className="pdp-specs">
                {(product.specs || []).map((s) => (
                  <div key={s.label}>
                    <dt>{s.label}</dt>
                    <dd style={{ margin: 0, textAlign: "right", fontWeight: 500, color: "var(--ink)" }}>{s.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {detailTab === "care" && (
              <p style={{ color: "var(--muted)", lineHeight: 1.75, fontSize: 14.5 }}>
                Dispatched in our lacquered presentation box with transit insurance across India. Return unworn within
                30 days with protective seals intact.
              </p>
            )}
          </div>
        </div>
      </div>
        </div>
      </div>

      {(related.length > 0 || otherRecent.length > 0) && (
        <section className="section-pad" style={{ background: "var(--bg)" }}>
          <div className="container">
            {related.length > 0 && (
              <div>
                <div className="section-head">
                  <div>
                    <p className="eyebrow">You may also admire</p>
                    <h2 className="display-title" style={{ fontSize: "clamp(30px, 3.8vw, 44px)" }}>
                      Related Timepieces
                    </h2>
                  </div>
                </div>
                <div className="product-grid">
                  {related.map((p) => (
                    <ProductCard key={p._id} product={p} />
                  ))}
                </div>
              </div>
            )}

            {otherRecent.length > 0 && (
              <div style={{ marginTop: related.length > 0 ? 56 : 0 }}>
                <div className="section-head">
                  <h2 className="display-title" style={{ fontSize: "clamp(26px, 3vw, 36px)" }}>
                    Recently Viewed
                  </h2>
                </div>
                <div className="product-grid">
                  {otherRecent.map((p) => (
                    <ProductCard key={p._id} product={p} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {sizeGuideOpen && (
        <div className="modal-backdrop" onClick={() => setSizeGuideOpen(false)}>
          <div className="modal-card" style={{ maxWidth: 520, position: "relative" }} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="icon-btn"
              style={{ position: "absolute", top: 12, right: 12 }}
              onClick={() => setSizeGuideOpen(false)}
              aria-label="Close guide"
            >
              <X size={20} />
            </button>
            <p className="eyebrow">Sizing &amp; Fit</p>
            <h3 style={{ fontFamily: "var(--display)", fontSize: 32, fontWeight: 400 }}>Case &amp; Wrist Proportions</h3>
            <p style={{ fontSize: 14, color: "var(--muted)" }}>
              <strong>36–38 mm:</strong> Classic tailored dress proportion suited for slender and mid-sized wrists.
            </p>
            <p style={{ fontSize: 14, color: "var(--muted)" }}>
              <strong>39–40 mm:</strong> Balanced everyday proportion with refined lug drape.
            </p>
            <p style={{ fontSize: 14, color: "var(--muted)" }}>
              <strong>41–42 mm:</strong> Bold contemporary presence for open-worked dials and chronographs.
            </p>
          </div>
        </div>
      )}
    </>
  );
}

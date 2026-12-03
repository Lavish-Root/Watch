import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Heart, ShoppingBag, X } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatINR, getPrimaryImage } from "../services/format";

export function QuickViewModal({ product, onClose }) {
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const [selectedVariant, setSelectedVariant] = useState("");

  useEffect(() => {
    if (!product) return;
    setSelectedVariant(product.variants?.[0]?.name || "");
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [product, onClose]);

  if (!product) return null;

  const saved = wishlistIds.includes(String(product._id));
  const activeVariant = product.variants?.find((v) => v.name === selectedVariant);
  const price = Math.max(1, product.sellingPrice + (activeVariant?.priceDelta || 0));

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={product.name} onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ position: "relative" }}>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="Close quick view"
          style={{ position: "absolute", top: 12, right: 12 }}
        >
          <X size={20} />
        </button>

        <div className="pdp-grid" style={{ gap: 28 }}>
          <div className="pdp-main-img" style={{ aspectRatio: "1 / 1", padding: 18 }}>
            <img src={getPrimaryImage(product)} alt={product.name} />
          </div>

          <div className="pdp-info">
            <p className="eyebrow">
              {product.brand || "Minutes2Style"} ·{" "}
              {product.gender === "mens" ? "Men's Collection" : "Women's Collection"}
            </p>
            <h2 className="pdp-title" style={{ fontSize: "clamp(32px, 4vw, 48px)" }}>
              {product.name}
            </h2>
            <div className="price-row">
              <span className="price-sell" style={{ fontSize: 22 }}>
                {formatINR(price)}
              </span>
              {product.originalPrice > price && <span className="price-orig">{formatINR(product.originalPrice)}</span>}
              {product.discountPercent > 0 && <span className="badge-discount">{product.discountPercent}% OFF</span>}
            </div>
            <p style={{ fontSize: 14, color: "var(--muted)" }}>{product.description}</p>

            {product.variants?.length > 0 && (
              <div>
                <p className="field-label" style={{ marginBottom: 8 }}>
                  Strap / Finish
                </p>
                <div className="variant-list">
                  {product.variants.map((v) => (
                    <button
                      key={v.name}
                      type="button"
                      className={`variant-chip${selectedVariant === v.name ? " is-active" : ""}`}
                      onClick={() => setSelectedVariant(v.name)}
                    >
                      <span className="variant-swatch" style={{ backgroundColor: v.colorHex || "#9C7B47" }} />
                      {v.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 4 }}>
              <button
                type="button"
                className="btn btn-dark"
                style={{ flex: 1 }}
                disabled={product.stock <= 0}
                onClick={() => {
                  addToCart(product, 1, selectedVariant);
                  onClose();
                }}
              >
                <ShoppingBag size={16} />
                {product.stock <= 0 ? "Out of stock" : "Add to bag"}
              </button>
              <button
                type="button"
                className="btn btn-line"
                onClick={() => toggleWishlist(product._id, product.name)}
                aria-label="Wishlist"
              >
                <Heart size={16} fill={saved ? "currentColor" : "none"} />
              </button>
            </div>

            <Link to={`/products/${product.slug}`} className="btn btn-line btn-sm" onClick={onClose}>
              View full specifications &amp; gallery <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

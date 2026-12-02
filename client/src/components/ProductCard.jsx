import { Link } from "react-router-dom";
import { Eye, Heart, ShoppingBag } from "lucide-react";
import { motion } from "framer-motion";
import { useCart } from "../context/CartContext";
import { formatINR, getPrimaryImage } from "../services/format";

export function ProductCard({ product, onQuickView }) {
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const saved = wishlistIds.includes(String(product._id));
  const outOfStock = product.stock <= 0;
  const primary = getPrimaryImage(product);

  return (
    <motion.article
      className="p-card"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="p-card-badges">
        {product.discountPercent > 0 && <span className="badge-discount">{product.discountPercent}% OFF</span>}
        {outOfStock && <span className="badge-stock-out">Sold Out</span>}
      </div>

      <div className="p-card-actions-float">
        <button
          type="button"
          className={`float-icon${saved ? " is-saved" : ""}`}
          onClick={() => toggleWishlist(product._id, product.name)}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          title="Save to wishlist"
        >
          <Heart size={15} fill={saved ? "currentColor" : "none"} />
        </button>
        {onQuickView && (
          <button
            type="button"
            className="float-icon"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            title="Quick view"
          >
            <Eye size={15} />
          </button>
        )}
      </div>

      <Link to={`/products/${product.slug}`} className="p-card-media">
        <img
          src={primary}
          alt={product.images?.[0]?.alt || product.name}
          className={primary.includes("mens_chronograph") ? "is-framed-photo" : ""}
          loading="lazy"
          decoding="async"
        />
      </Link>

      <div className="p-card-body">
        <span className="p-card-kicker">
          {product.brand || "MS WATCHES"} ·{" "}
          {product.gender === "mens" ? "Men's" : product.gender === "womens" ? "Women's" : "Unisex"}
        </span>
        <Link to={`/products/${product.slug}`} className="p-card-title">
          {product.name}
        </Link>
        {product.tagline && <p style={{ fontSize: 13, color: "var(--muted)" }}>{product.tagline}</p>}
        <div className="price-row" style={{ marginTop: 4 }}>
          <span className="price-sell">{formatINR(product.sellingPrice)}</span>
          {product.originalPrice > product.sellingPrice && (
            <span className="price-orig">{formatINR(product.originalPrice)}</span>
          )}
        </div>
        <p style={{ fontSize: 11.5, color: outOfStock ? "#8a2b25" : "var(--muted)" }}>
          {outOfStock ? "Currently unavailable" : product.stock <= 3 ? `Only ${product.stock} left` : "In stock · Ready to ship"}
        </p>
      </div>

      <button
        type="button"
        className="btn btn-line btn-sm"
        disabled={outOfStock}
        onClick={() => addToCart(product, 1)}
      >
        <ShoppingBag size={14} />
        {outOfStock ? "Out of stock" : "Add to bag"}
      </button>
    </motion.article>
  );
}

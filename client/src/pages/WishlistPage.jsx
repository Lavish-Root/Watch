import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ProductCard } from "../components/ProductCard";
import { QuickViewModal } from "../components/QuickViewModal";
import { useCart } from "../context/CartContext";
import { useDocumentSeo } from "../hooks/useDocumentSeo";
import { FALLBACK_PRODUCTS } from "../data/catalogFallback";
import { apiRequest } from "../services/api";

export function WishlistPage() {
  const { wishlistIds } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickProduct, setQuickProduct] = useState(null);

  useDocumentSeo({
    title: "Saved Wishlist · Minutes2Style",
    description: "Your saved luxury timepieces from Minutes2Style.",
    canonicalPath: "/wishlist",
  });

  useEffect(() => {
    let active = true;
    apiRequest("/api/products?limit=48")
      .then((res) => {
        if (!active) return;
        const all = res.products || [];
        setProducts(all.filter((p) => wishlistIds.includes(String(p._id))));
      })
      .catch((err) => {
        if (active && err?.isBackendUnavailable) {
          setProducts(FALLBACK_PRODUCTS.filter((p) => wishlistIds.includes(String(p._id))));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [wishlistIds]);

  return (
    <div className="page-shell container">
      <div className="section-head">
        <div>
          <p className="eyebrow">Private Shortlist</p>
          <h1 className="display-title">Saved Timepieces</h1>
        </div>
        <Link to="/collections" className="btn btn-line">
          Continue Browsing
        </Link>
      </div>

      {loading ? (
        <p style={{ color: "var(--muted)" }}>Loading your saved watches...</p>
      ) : products.length === 0 ? (
        <div className="panel-box empty-panel">
          <h2 style={{ fontFamily: "var(--display)", fontSize: 32, fontWeight: 300 }}>Your wishlist is empty</h2>
          <p style={{ color: "var(--muted)" }}>
            Tap the heart icon on any Minutes2Style timepiece to compare favourites here.
          </p>
          <div>
            <Link to="/collections" className="btn btn-dark">
              Explore Watches
            </Link>
          </div>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} onQuickView={setQuickProduct} />
          ))}
        </div>
      )}

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </div>
  );
}

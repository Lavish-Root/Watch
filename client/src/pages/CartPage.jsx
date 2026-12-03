import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Minus, Plus, ShieldCheck, Tag, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useSettings } from "../context/SettingsContext";
import { useToast } from "../context/ToastContext";
import { useDocumentSeo } from "../hooks/useDocumentSeo";
import { apiRequest } from "../services/api";
import { formatINR } from "../services/format";

export function CartPage() {
  const { items, totals, updateQuantity, removeFromCart } = useCart();
  const { settings } = useSettings();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [appliedCode, setAppliedCode] = useState("");

  useDocumentSeo({
    title: "Your Cart · Minutes2Style",
    description: "Review your selected Minutes2Style timepieces before insured checkout.",
    canonicalPath: "/cart",
  });

  const applyCoupon = async (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    try {
      const res = await apiRequest("/api/coupons/validate", {
        method: "POST",
        body: { code, subtotal: totals.subtotal },
      });
      setAppliedCode(res.code);
      setCouponDiscount(res.discountAmount);
      showToast(`Coupon ${res.code} applied!`);
    } catch (err) {
      setAppliedCode("");
      setCouponDiscount(0);
      showToast(err.message || "Invalid coupon code.");
    }
  };

  const finalTotal = Math.max(0, totals.subtotal - couponDiscount) + totals.shippingFee;

  return (
    <div className="page-shell container">
      <div className="section-head">
        <div>
          <p className="eyebrow">Minutes2Style · Shopping Bag</p>
          <h1 className="display-title">
            Your Cart <span style={{ color: "var(--gold)", fontSize: "0.65em" }}>({totals.count} Items)</span>
          </h1>
        </div>
        <Link to="/collections" className="btn btn-line btn-sm">
          Continue Shopping &rarr;
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="panel-box empty-panel">
          <h2 style={{ fontFamily: "var(--display)", fontSize: 34, fontWeight: 300 }}>Your bag is empty</h2>
          <p style={{ color: "var(--muted)" }}>Discover men&apos;s and women&apos;s luxury watches from our boutique.</p>
          <div>
            <Link to="/collections" className="btn btn-gold">
              Explore Timepieces
            </Link>
          </div>
        </div>
      ) : (
        <div className="checkout-grid">
          <div style={{ display: "grid", gap: 14 }}>
            {items.map((item) => (
              <div key={item.key} className="panel-box cart-item-row">
                <Link to={`/products/${item.slug}`} className="cart-item-thumb">
                  <img src={item.image} alt={item.name} />
                </Link>

                <div style={{ minWidth: 0 }}>
                  <Link
                    to={`/products/${item.slug}`}
                    style={{ fontFamily: "var(--display)", fontSize: 24, textDecoration: "none", color: "var(--ink)" }}
                  >
                    {item.name}
                  </Link>
                  {item.variantName && <p style={{ fontSize: 12.5, color: "var(--muted)" }}>{item.variantName}</p>}
                  <div className="price-row" style={{ marginTop: 6 }}>
                    <span className="price-sell">{formatINR(item.unitPrice)}</span>
                    {item.originalPrice > item.unitPrice && (
                      <span className="price-orig">{formatINR(item.originalPrice)}</span>
                    )}
                  </div>
                </div>

                <div className="cart-item-actions">
                  <div className="qty">
                    <button type="button" onClick={() => updateQuantity(item.key, -1)} aria-label="Decrease">
                      <Minus size={14} style={{ margin: "auto" }} />
                    </button>
                    <span>{item.quantity}</span>
                    <button type="button" onClick={() => updateQuantity(item.key, 1)} aria-label="Increase">
                      <Plus size={14} style={{ margin: "auto" }} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => removeFromCart(item.key)}
                    aria-label={`Remove ${item.name}`}
                    style={{ color: "var(--muted)" }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="panel-box">
            <h2 style={{ fontFamily: "var(--display)", fontSize: 28, fontWeight: 500, color: "var(--ink)" }}>
              Order Summary
            </h2>
            <div style={{ display: "grid", gap: 10, fontSize: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--muted)" }}>Subtotal</span>
                <span>{formatINR(totals.subtotal)}</span>
              </div>
              {totals.savings > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", color: "var(--gold-deep)", fontWeight: 500 }}>
                  <span>Boutique Savings</span>
                  <span>-{formatINR(totals.savings)}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", color: "var(--gold-deep)", fontWeight: 500 }}>
                  <span>Coupon ({appliedCode})</span>
                  <span>-{formatINR(couponDiscount)}</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--muted)" }}>Insured Shipping</span>
                <span>{totals.shippingFee === 0 ? "FREE" : formatINR(totals.shippingFee)}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 20,
                  fontWeight: 700,
                  borderTop: "1px solid var(--line)",
                  paddingTop: 12,
                }}
              >
                <span>Total</span>
                <span style={{ color: "var(--ink)" }}>{formatINR(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-gold btn-wide"
              onClick={() => navigate("/checkout", { state: { prefillCoupon: appliedCode } })}
            >
              Proceed to Checkout <ArrowRight size={15} />
            </button>

            <form onSubmit={applyCoupon} className="coupon-inline-form">
              <input
                type="text"
                className="field-input"
                style={{ textTransform: "uppercase" }}
                placeholder="Apply Coupon (e.g. MS10)"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
              />
              <button type="submit" className="btn btn-line btn-sm">
                <Tag size={13} /> Apply
              </button>
            </form>

            <p style={{ fontSize: 12, color: "var(--muted)", display: "flex", alignItems: "center", gap: 6 }}>
              <ShieldCheck size={15} style={{ color: "var(--gold)" }} />
              Free insured shipping on orders above {formatINR(settings?.freeShippingThreshold ?? 5000)}.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}

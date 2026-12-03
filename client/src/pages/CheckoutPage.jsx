import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, CreditCard, Lock, ShieldCheck, Tag, Truck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useSettings } from "../context/SettingsContext";
import { useToast } from "../context/ToastContext";
import { useDocumentSeo } from "../hooks/useDocumentSeo";
import { apiRequest } from "../services/api";
import { formatINR } from "../services/format";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutPage() {
  const { user } = useAuth();
  const { items, totals, clearCart } = useCart();
  const { paymentConfig } = useSettings();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useDocumentSeo({
    title: "Checkout · Minutes2Style",
    description: "Complete your Minutes2Style order with insured boutique delivery.",
    canonicalPath: "/checkout",
  });

  const [customer, setCustomer] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });
  const [address, setAddress] = useState({
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
  });
  const [notes, setNotes] = useState("");
  const [couponInput, setCouponInput] = useState(location.state?.prefillCoupon || "");
  const [appliedCoupon, setAppliedCoupon] = useState(location.state?.prefillCoupon || "");
  const [couponMessage, setCouponMessage] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [quote, setQuote] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      setCustomer((prev) => ({
        name: prev.name || user.name || "",
        email: prev.email || user.email || "",
        phone: prev.phone || user.phone || "",
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!items.length) {
      setQuote(null);
      return;
    }
    const payloadItems = items
      .filter((i) => /^[0-9a-fA-F]{24}$/.test(String(i.productId)))
      .map((i) => ({ productId: i.productId, quantity: i.quantity, variantName: i.variantName || "" }));

    if (!payloadItems.length) return;
    apiRequest("/api/orders/quote", {
      method: "POST",
      body: { items: payloadItems, couponCode: appliedCoupon },
    })
      .then((res) => setQuote(res))
      .catch(() => {});
  }, [items, appliedCoupon]);

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponMessage("");
    try {
      const res = await apiRequest("/api/coupons/validate", {
        method: "POST",
        body: { code, subtotal: quote?.subtotal ?? totals.subtotal },
      });
      setAppliedCoupon(res.code);
      setCouponMessage(`Applied ${res.code}: -${formatINR(res.discountAmount)}`);
      showToast(`Coupon ${res.code} applied.`);
    } catch (err) {
      setAppliedCoupon("");
      setCouponMessage(err.message || "Invalid coupon code.");
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError("");
    const payloadItems = items.map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
      variantName: i.variantName || "",
    }));

    if (!payloadItems.length) {
      setError("Your bag is empty.");
      return;
    }

    setSubmitting(true);
    try {
      if (paymentMethod === "cod") {
        const res = await apiRequest("/api/orders", {
          method: "POST",
          body: {
            items: payloadItems,
            couponCode: appliedCoupon,
            customer,
            shippingAddress: address,
            notes,
          },
        });
        clearCart();
        showToast("Order confirmed!");
        navigate(`/orders/${res.order.orderNumber}`, { state: { order: res.order, justPlaced: true } });
        return;
      }

      if (!paymentConfig?.razorpayEnabled) {
        throw new Error(
          "Online Razorpay payment is not configured on the server yet. Select Cash on Delivery or configure Razorpay keys in server/.env."
        );
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) throw new Error("Unable to load Razorpay Checkout SDK. Check your connection.");

      const orderSession = await apiRequest("/api/payments/razorpay/order", {
        method: "POST",
        body: {
          items: payloadItems,
          couponCode: appliedCoupon,
          customer,
          shippingAddress: address,
          notes,
        },
      });

      const rzp = new window.Razorpay({
        key: orderSession.keyId,
        amount: orderSession.amount,
        currency: orderSession.currency,
        name: "Minutes2Style",
        description: `Order ${orderSession.orderNumber}`,
        order_id: orderSession.razorpayOrderId,
        prefill: { name: customer.name, email: customer.email, contact: customer.phone },
        theme: { color: "#AA9477" },
        handler: async (response) => {
          try {
            const verified = await apiRequest("/api/payments/razorpay/verify", {
              method: "POST",
              body: {
                orderNumber: orderSession.orderNumber,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
            });
            clearCart();
            showToast("Payment verified & order confirmed!");
            navigate(`/orders/${verified.order.orderNumber}`, { state: { order: verified.order, justPlaced: true } });
          } catch (verifyErr) {
            setError(verifyErr.message || "Payment verification failed.");
          }
        },
      });
      rzp.open();
    } catch (err) {
      setError(err.message || "Could not complete checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="page-shell container" style={{ textAlign: "center", paddingBlock: 120 }}>
        <h1 className="display-title">Your Bag is Empty</h1>
        <p style={{ color: "var(--muted)", marginBlock: 16 }}>
          Add a watch from our men&apos;s or women&apos;s collection before checking out.
        </p>
        <Link to="/collections" className="btn btn-gold">
          Explore Timepieces
        </Link>
      </div>
    );
  }

  const displaySubtotal = quote?.subtotal ?? totals.subtotal;
  const displaySavings = quote?.productSavings ?? totals.savings;
  const displayCoupon = quote?.couponDiscount ?? 0;
  const displayShipping = quote?.shippingFee ?? totals.shippingFee;
  const displayTotal = quote?.totalAmount ?? totals.total;

  return (
    <div className="page-shell container">
      <div className="section-head">
        <div>
          <p className="eyebrow">Minutes2Style · Private Checkout</p>
          <h1 className="display-title">Checkout</h1>
        </div>
      </div>

      <form className="checkout-grid" onSubmit={handlePlaceOrder}>
        <div style={{ display: "grid", gap: 22 }}>
          <div className="checkout-paper">
            <h2 style={{ fontFamily: "var(--display)", fontSize: 28, fontWeight: 500 }}>Shipping &amp; Contact Details</h2>
            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="c-name">Full Name</label>
                <input
                  id="c-name"
                  className="field-input"
                  required
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="c-phone">Phone / WhatsApp</label>
                <input
                  id="c-phone"
                  className="field-input"
                  required
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="c-email">Email Address</label>
              <input
                id="c-email"
                type="email"
                className="field-input"
                required
                value={customer.email}
                onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="a-line1">Street Address</label>
              <input
                id="a-line1"
                className="field-input"
                required
                value={address.line1}
                onChange={(e) => setAddress({ ...address, line1: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="a-line2">Apartment / Landmark (Optional)</label>
              <input
                id="a-line2"
                className="field-input"
                value={address.line2}
                onChange={(e) => setAddress({ ...address, line2: e.target.value })}
              />
            </div>
            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="a-city">City</label>
                <input
                  id="a-city"
                  className="field-input"
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="a-state">State</label>
                <input
                  id="a-state"
                  className="field-input"
                  required
                  value={address.state}
                  onChange={(e) => setAddress({ ...address, state: e.target.value })}
                />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="a-pin">PIN / Postal Code</label>
                <input
                  id="a-pin"
                  className="field-input"
                  required
                  value={address.postalCode}
                  onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="a-notes">Engraving / Delivery Note (Optional)</label>
                <input
                  id="a-notes"
                  className="field-input"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="checkout-paper">
            <h2 style={{ fontFamily: "var(--display)", fontSize: 28, fontWeight: 500 }}>Payment Method</h2>
            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
                padding: 14,
                borderRadius: 6,
                border: `1.5px solid ${paymentMethod === "cod" ? "var(--gold)" : "var(--line)"}`,
                background: "var(--bg)",
                cursor: "pointer",
              }}
            >
              <input
                type="radio"
                name="pay"
                checked={paymentMethod === "cod"}
                onChange={() => setPaymentMethod("cod")}
                style={{ marginTop: 4 }}
              />
              <div>
                <p style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 8, color: "var(--ink)" }}>
                  <Truck size={16} style={{ color: "var(--gold-deep)" }} />
                  Cash on Delivery / Insured Boutique Dispatch
                </p>
                <p style={{ fontSize: 13, color: "var(--muted)" }}>
                  Pay by cash or UPI upon signed delivery of your presentation box.
                </p>
              </div>
            </label>

            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
                padding: 14,
                borderRadius: 6,
                border: `1.5px solid ${paymentMethod === "razorpay" ? "var(--gold)" : "var(--line)"}`,
                background: "var(--bg)",
                opacity: paymentConfig?.razorpayEnabled ? 1 : 0.72,
                cursor: "pointer",
              }}
            >
              <input
                type="radio"
                name="pay"
                checked={paymentMethod === "razorpay"}
                onChange={() => setPaymentMethod("razorpay")}
                style={{ marginTop: 4 }}
              />
              <div>
                <p style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 8, color: "var(--ink)" }}>
                  <CreditCard size={16} style={{ color: "var(--gold-deep)" }} />
                  UPI / Cards / NetBanking (Razorpay)
                </p>
                <p style={{ fontSize: 13, color: "var(--muted)" }}>
                  {paymentConfig?.razorpayEnabled
                    ? "Verified server-side via Razorpay HMAC signature."
                    : "Awaiting Razorpay API keys in server/.env. Choose Cash on Delivery for immediate order placement."}
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* High-Contrast Warm Summary */}
        <aside className="checkout-paper checkout-summary-sticky">
          <h2 style={{ fontFamily: "var(--display)", fontSize: 28, fontWeight: 500 }}>Order Summary</h2>

          <ul style={{ display: "grid", gap: 12 }}>
            {items.map((item) => (
              <li key={item.key} className="checkout-summary-item">
                <img
                  src={item.image}
                  alt={item.name}
                  style={{ width: 56, height: 56, objectFit: "contain", background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 4, padding: 4 }}
                />
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontFamily: "var(--display)", fontSize: 19, fontWeight: 500, color: "var(--ink)" }}>{item.name}</p>
                  <p style={{ fontSize: 12, color: "var(--muted)" }}>
                    Qty {item.quantity} {item.variantName ? `· ${item.variantName}` : ""}
                  </p>
                </div>
                <strong style={{ fontSize: 14, color: "var(--ink)" }}>{formatINR(item.unitPrice * item.quantity)}</strong>
              </li>
            ))}
          </ul>

          <div className="coupon-inline-form">
            <input
              type="text"
              className="field-input"
              style={{ textTransform: "uppercase" }}
              placeholder="Coupon (e.g. MS10)"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              aria-label="Coupon code"
            />
            <button type="button" className="btn btn-dark btn-sm" onClick={applyCoupon}>
              <Tag size={13} /> Apply
            </button>
          </div>
          {couponMessage && (
            <p style={{ fontSize: 12.5, color: appliedCoupon ? "var(--gold-deep)" : "#8e3b2e" }}>{couponMessage}</p>
          )}

          <div style={{ display: "grid", gap: 8, fontSize: 14, borderTop: "1px solid var(--line)", paddingTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Subtotal</span>
              <span>{formatINR(displaySubtotal)}</span>
            </div>
            {displaySavings > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--gold-deep)" }}>
                <span>Boutique Savings</span>
                <span>-{formatINR(displaySavings)}</span>
              </div>
            )}
            {displayCoupon > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--gold-deep)" }}>
                <span>Coupon ({appliedCoupon})</span>
                <span>-{formatINR(displayCoupon)}</span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Shipping</span>
              <span>{displayShipping === 0 ? "FREE" : formatINR(displayShipping)}</span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontWeight: 700,
                fontSize: 19,
                color: "var(--ink)",
                borderTop: "1px solid var(--line)",
                paddingTop: 12,
                marginTop: 4,
              }}
            >
              <span>Total</span>
              <span>{formatINR(displayTotal)}</span>
            </div>
          </div>

          {error && <p style={{ fontSize: 13, color: "#8e3b2e", fontWeight: 500 }}>{error}</p>}

          <button type="submit" className="btn btn-gold btn-wide" disabled={submitting}>
            <Lock size={15} />
            {submitting
              ? "Securing Order..."
              : paymentMethod === "razorpay"
                ? `Pay ${formatINR(displayTotal)} with Razorpay`
                : `Place Order · ${formatINR(displayTotal)}`}
          </button>

          <p style={{ fontSize: 12, color: "var(--muted)", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <CheckCircle2 size={14} style={{ color: "var(--gold-deep)" }} />
            <ShieldCheck size={14} style={{ color: "var(--gold-deep)" }} />
            100% Secure &amp; Server-Verified Totals
          </p>
        </aside>
      </form>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Heart, LogOut, Package, Search, ShoppingBag, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useDocumentSeo } from "../hooks/useDocumentSeo";
import { apiRequest } from "../services/api";
import { formatINR } from "../services/format";

const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];

function statusTone(status) {
  if (status === "delivered" || status === "confirmed") return "is-good";
  if (status === "cancelled" || status === "failed") return "is-bad";
  return "is-warn";
}

export function OrderTrackingPage() {
  const { orderNumber: routeOrderNo } = useParams();
  const location = useLocation();
  const { user, logout } = useAuth();

  const [orderNumber, setOrderNumber] = useState(routeOrderNo || "");
  const [contact, setContact] = useState("");
  const [order, setOrder] = useState(location.state?.order || null);
  const [myOrders, setMyOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useDocumentSeo({
    title: routeOrderNo ? `Order ${routeOrderNo} · Minutes2Style` : "My Orders & Tracking · Minutes2Style",
    description: "Track your Minutes2Style order status and insured shipment details.",
    canonicalPath: routeOrderNo ? `/orders/${routeOrderNo}` : "/orders",
  });

  useEffect(() => {
    if (!user) return;
    apiRequest("/api/orders/my")
      .then((res) => setMyOrders(res.orders || []))
      .catch(() => {});
  }, [user]);

  const handleLookup = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiRequest(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber.trim())}&contact=${encodeURIComponent(contact.trim())}`
      );
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err.message || "Could not locate order.");
    } finally {
      setLoading(false);
    }
  };

  const activeStepIdx = order ? STEPS.indexOf(order.orderStatus) : -1;
  const initials = (user?.name || "MS")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="page-shell container">
      <div className="section-head">
        <div>
          <p className="eyebrow">Minutes2Style · Client Concierge</p>
          <h1 className="display-title">
            {location.state?.justPlaced ? "Order Confirmed" : "My Orders"}
          </h1>
        </div>
        <Link to="/collections" className="btn btn-line btn-sm">
          Continue Shopping
        </Link>
      </div>

      {location.state?.justPlaced && order && (
        <div
          className="panel-box"
          style={{ marginBottom: 28, borderColor: "var(--gold)", background: "rgba(170, 148, 119, 0.14)" }}
        >
          <p style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 600, color: "var(--gold-deep)" }}>
            <CheckCircle2 size={20} />
            Thank you, {order.customer?.name}. Your order <strong>{order.orderNumber}</strong> is confirmed.
          </p>
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            Save your order number above to track live dispatch status anytime.
          </p>
        </div>
      )}

      <div className={user ? "account-split" : ""}>
        {user && (
          <aside className="account-sidebar">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div className="avatar-badge">{initials}</div>
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: "block", fontSize: 15 }}>{user.name}</strong>
                <span style={{ fontSize: 12, color: "var(--muted)", wordBreak: "break-all" }}>{user.email}</span>
              </div>
            </div>

            <nav style={{ display: "grid", gap: 6 }}>
              <Link to="/orders" className="pill-tab is-active" style={{ justifyContent: "flex-start" }}>
                <Package size={14} /> My Orders
              </Link>
              <Link to="/wishlist" className="pill-tab" style={{ justifyContent: "flex-start" }}>
                <Heart size={14} /> Wishlist
              </Link>
              <Link to="/cart" className="pill-tab" style={{ justifyContent: "flex-start" }}>
                <ShoppingBag size={14} /> My Bag
              </Link>
              <Link to="/account" className="pill-tab" style={{ justifyContent: "flex-start" }}>
                <User size={14} /> Account Settings
              </Link>
              <button
                type="button"
                className="pill-tab"
                style={{ justifyContent: "flex-start" }}
                onClick={() => logout()}
              >
                <LogOut size={14} /> Logout
              </button>
            </nav>
          </aside>
        )}

        <div style={{ display: "grid", gap: 24 }}>
          {myOrders.length > 0 && (
            <div style={{ display: "grid", gap: 12 }}>
              {myOrders.map((o) => (
                <div
                  key={o._id}
                  className="panel-box"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 16,
                    padding: 20,
                  }}
                >
                  <div>
                    <p style={{ fontFamily: "var(--display)", fontSize: 24, color: "var(--ink)" }}>
                      #{o.orderNumber}
                    </p>
                    <p style={{ fontSize: 12.5, color: "var(--muted)" }}>
                      Placed on {new Date(o.createdAt).toLocaleDateString("en-IN")} · {o.items?.length || 1} item(s)
                    </p>
                  </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                    <span className={`status-pill ${statusTone(o.orderStatus)}`}>{o.orderStatus}</span>
                    <strong style={{ color: "var(--ink)", fontSize: 17 }}>{formatINR(o.totalAmount)}</strong>
                    <button type="button" className="btn btn-line btn-sm" onClick={() => setOrder(o)}>
                      View Details <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {order && (
            <div className="panel-box">
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                <div>
                  <p className="eyebrow">Order #{order.orderNumber}</p>
                  <h2 style={{ fontFamily: "var(--display)", fontSize: 32, fontWeight: 400 }}>
                    Status: <span style={{ textTransform: "capitalize", color: "var(--gold-deep)" }}>{order.orderStatus}</span>
                  </h2>
                  <p style={{ fontSize: 13, color: "var(--muted)" }}>
                    Payment: {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
                    {order.trackingNumber ? ` · Tracking #${order.trackingNumber}` : ""}
                  </p>
                </div>
                <div className="order-total-col">
                  <p className="field-label">Total</p>
                  <strong style={{ fontSize: 22, color: "var(--ink)" }}>{formatINR(order.totalAmount)}</strong>
                </div>
              </div>

              {order.orderStatus !== "cancelled" && (
                <div className="timeline">
                  {STEPS.map((st, idx) => (
                    <div key={st} className={`timeline-step${idx <= activeStepIdx ? " is-done" : ""}`}>
                      <p style={{ textTransform: "capitalize" }}>{st}</p>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
                <p className="field-label" style={{ marginBottom: 10 }}>Timepieces</p>
                <ul style={{ display: "grid", gap: 10 }}>
                  {order.items.map((it, idx) => (
                    <li key={idx} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px 14px", fontSize: 14 }}>
                      <span>
                        {it.name} &times; {it.quantity} {it.variantName ? `(${it.variantName})` : ""}
                      </span>
                      <strong style={{ color: "var(--ink)" }}>{formatINR(it.lineTotal)}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <form className="panel-box" onSubmit={handleLookup}>
            <h2 style={{ fontFamily: "var(--display)", fontSize: 26, fontWeight: 400 }}>Track Order by Reference</h2>
            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="track-no">Order Number</label>
                <input
                  id="track-no"
                  className="field-input"
                  placeholder="e.g. MSW-20261202-A1B2"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  required
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="track-contact">Email or Phone Number</label>
                <input
                  id="track-contact"
                  className="field-input"
                  placeholder="Used at checkout"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  required
                />
              </div>
            </div>
            {error && <p style={{ color: "#8e3b2e", fontSize: 13 }}>{error}</p>}
            <div>
              <button type="submit" className="btn btn-gold" disabled={loading}>
                <Search size={15} />
                {loading ? "Locating..." : "Check Status"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

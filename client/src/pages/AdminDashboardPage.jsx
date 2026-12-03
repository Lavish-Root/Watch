import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Star,
  Trash2,
  Upload,
  Watch,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useToast } from "../context/ToastContext";
import { useDocumentSeo } from "../hooks/useDocumentSeo";
import { apiRequest } from "../services/api";
import { calcDiscountPercent, formatINR, getPrimaryImage } from "../services/format";

const EMPTY_PRODUCT = {
  name: "",
  slug: "",
  sku: "",
  brand: "Minutes2Style",
  gender: "mens",
  collections: ["mens"],
  tagline: "",
  description: "",
  originalPrice: 10000,
  sellingPrice: 7500,
  discountPercent: 25,
  stock: 10,
  images: [],
  specs: [{ label: "Case", value: "Steel, 40 mm" }],
  variants: [{ name: "Black Calfskin", colorHex: "#1E1B18", strap: "20 mm Leather", stock: 10, priceDelta: 0 }],
  isFeatured: false,
  isBestSeller: false,
  isNewArrival: true,
  isActive: true,
  sortOrder: 50,
};

export function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { settings, refreshSettings } = useSettings();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useDocumentSeo({
    title: "Admin CMS Dashboard · Minutes2Style",
    description: "Manage watches, pricing, discounts, orders, and boutique settings.",
    canonicalPath: "/admin",
  });

  const [tab, setTab] = useState("overview");
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [cmsForm, setCmsForm] = useState(settings);

  const [editingProduct, setEditingProduct] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [newCategory, setNewCategory] = useState({ name: "", description: "", kind: "custom" });
  const [newCoupon, setNewCoupon] = useState({ code: "", type: "percent", value: 10, minOrderAmount: 5000, maxDiscount: 2500 });

  const loadAll = useCallback(async () => {
    const [d, p, o, c, cp, sub, s] = await Promise.all([
      apiRequest("/api/admin/dashboard"),
      apiRequest("/api/admin/products"),
      apiRequest("/api/admin/orders"),
      apiRequest("/api/admin/categories"),
      apiRequest("/api/admin/coupons"),
      apiRequest("/api/admin/subscribers"),
      apiRequest("/api/settings"),
    ]);
    setDashboard(d);
    setProducts(p.products || []);
    setOrders(o.orders || []);
    setCategories(c.categories || []);
    setCoupons(cp.coupons || []);
    setSubscribers(sub.subscribers || []);
    if (s.settings) setCmsForm(s.settings);
  }, []);

  useEffect(() => {
    loadAll().catch((err) => showToast(err.message || "Unable to load dashboard data."));
  }, [loadAll, showToast]);

  const handleUploadProductFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingImages(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append("images", f));
      const res = await apiRequest("/api/admin/upload?folder=products", { method: "POST", body: fd });
      const uploaded = (res.images || []).map((im, idx) => ({
        url: im.url,
        publicId: im.publicId,
        alt: editingProduct?.name || "Minutes2Style timepiece",
        isPrimary: (editingProduct?.images?.length || 0) === 0 && idx === 0,
      }));
      setEditingProduct((prev) => ({
        ...prev,
        images: [...(prev.images || []), ...uploaded],
      }));
      showToast(`Uploaded ${uploaded.length} optimized WebP image(s).`);
    } catch (err) {
      showToast(err.message || "Image upload failed.");
    } finally {
      setUploadingImages(false);
      e.target.value = "";
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload = {
        ...editingProduct,
        originalPrice: Number(editingProduct.originalPrice),
        sellingPrice: Number(editingProduct.sellingPrice),
        discountPercent: Number(editingProduct.discountPercent),
        stock: Number(editingProduct.stock),
        sortOrder: Number(editingProduct.sortOrder || 100),
        specs: (editingProduct.specs || []).filter((s) => s.label?.trim() && s.value?.trim()),
        variants: (editingProduct.variants || []).filter((v) => v.name?.trim()),
      };
      if (editingProduct._id) {
        await apiRequest(`/api/admin/products/${editingProduct._id}`, { method: "PUT", body: payload });
        showToast(`Updated ${payload.name}.`);
      } else {
        await apiRequest("/api/admin/products", { method: "POST", body: payload });
        showToast(`Created ${payload.name}.`);
      }
      setEditingProduct(null);
      await loadAll();
      await refreshSettings();
    } catch (err) {
      showToast(err.message || "Failed to save watch.");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Delete "${prod.name}" permanently from catalog?`)) return;
    try {
      await apiRequest(`/api/admin/products/${prod._id}`, { method: "DELETE" });
      showToast(`Deleted ${prod.name}.`);
      await loadAll();
    } catch (err) {
      showToast(err.message || "Delete failed.");
    }
  };

  const handlePriceField = (field, raw) => {
    const val = raw === "" ? "" : Number(raw);
    setEditingProduct((prev) => {
      const next = { ...prev, [field]: val };
      const orig = Number(next.originalPrice) || 0;
      if (field === "originalPrice" || field === "sellingPrice") {
        const sell = Number(next.sellingPrice) || 0;
        next.discountPercent = orig > sell && sell > 0 ? calcDiscountPercent(orig, sell) : 0;
      } else if (field === "discountPercent") {
        const pct = Math.min(95, Math.max(0, Number(val) || 0));
        if (orig > 0) next.sellingPrice = Math.round(orig * (1 - pct / 100));
      }
      return next;
    });
  };

  const handleOrderUpdate = async (orderId, orderStatus, paymentStatus, trackingNumber) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        body: { orderStatus, paymentStatus, trackingNumber },
      });
      showToast("Order status updated.");
      await loadAll();
    } catch (err) {
      showToast(err.message || "Failed to update order.");
    }
  };

  const handleUploadDollyPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append("images", file);
      const res = await apiRequest("/api/admin/upload?folder=cms", { method: "POST", body: fd });
      const img = res.images?.[0];
      if (img) {
        setCmsForm((prev) => ({
          ...prev,
          dollyVisit: { ...prev.dollyVisit, imageUrl: img.url, imagePublicId: img.publicId },
        }));
        showToast("Visit photograph uploaded. Save Boutique Settings to publish.");
      }
    } catch (err) {
      showToast(err.message || "Upload failed.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await apiRequest("/api/admin/settings", { method: "PUT", body: cmsForm });
      await refreshSettings();
      showToast("Boutique CMS settings published.");
    } catch (err) {
      showToast(err.message || "Unable to save settings.");
    }
  };

  const stats = dashboard?.stats || {};

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div>
          <p className="eyebrow" style={{ color: "var(--gold-light)" }}>Minutes2Style</p>
          <h1 style={{ fontFamily: "var(--display)", fontSize: 28, fontWeight: 400, marginTop: 4 }}>
            Boutique CMS
          </h1>
          <p style={{ fontSize: 12, color: "rgba(241, 234, 221, 0.6)" }}>{user?.email}</p>
        </div>

        <nav className="admin-nav" aria-label="Admin sections">
          <button type="button" className={tab === "overview" ? "is-active" : ""} onClick={() => setTab("overview")}>
            <LayoutDashboard size={17} /> Overview
          </button>
          <button type="button" className={tab === "products" ? "is-active" : ""} onClick={() => setTab("products")}>
            <Watch size={17} /> Watches ({products.length})
          </button>
          <button type="button" className={tab === "orders" ? "is-active" : ""} onClick={() => setTab("orders")}>
            <ShoppingBag size={17} /> Orders ({orders.length})
          </button>
          <button type="button" className={tab === "collections" ? "is-active" : ""} onClick={() => setTab("collections")}>
            <FolderKanban size={17} /> Collections &amp; Coupons
          </button>
          <button type="button" className={tab === "settings" ? "is-active" : ""} onClick={() => setTab("settings")}>
            <Settings size={17} /> Store &amp; Dolly Visit
          </button>
        </nav>

        <div className="admin-sidebar-foot">
          <Link to="/" className="btn btn-light-line btn-sm">
            <ExternalLink size={14} /> View Live Store
          </Link>
          <button
            type="button"
            className="btn btn-light-line btn-sm"
            onClick={async () => {
              await logout();
              navigate("/admin/login");
            }}
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        {tab === "overview" && (
          <div style={{ display: "grid", gap: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <h2 style={{ fontFamily: "var(--display)", fontSize: 38, fontWeight: 400 }}>Executive Overview</h2>
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={() => {
                  setTab("products");
                  setEditingProduct({ ...EMPTY_PRODUCT });
                }}
              >
                <Plus size={15} /> Add Watch
              </button>
            </div>

            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="field-label">Total Products</span>
                <strong className="kpi-val">{stats.totalProducts ?? 0}</strong>
              </div>
              <div className="kpi-card">
                <span className="field-label">Total Orders</span>
                <strong className="kpi-val">{stats.totalOrders ?? 0}</strong>
              </div>
              <div className="kpi-card">
                <span className="field-label">Total Revenue</span>
                <strong className="kpi-val">{formatINR(stats.totalRevenue ?? 0)}</strong>
              </div>
              <div className="kpi-card">
                <span className="field-label">Pending Orders</span>
                <strong className="kpi-val">{stats.pendingOrders ?? 0}</strong>
              </div>
              <div className="kpi-card">
                <span className="field-label">Out of Stock</span>
                <strong className="kpi-val" style={{ color: stats.outOfStockCount ? "#8e3b2e" : "var(--gold-deep)" }}>
                  {stats.outOfStockCount ?? 0}
                </strong>
              </div>
            </div>

            <SalesOverviewChart orders={orders} />

            <div className="checkout-grid">
              <div className="data-table-wrap">
                <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--line)" }}>
                  <h3 style={{ fontFamily: "var(--display)", fontSize: 24 }}>Recent Orders</h3>
                </div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Status</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(dashboard?.recentOrders || []).map((o) => (
                      <tr key={o._id}>
                        <td><strong>{o.orderNumber}</strong></td>
                        <td>{o.customer?.name}</td>
                        <td style={{ textTransform: "capitalize" }}>{o.orderStatus}</td>
                        <td>{formatINR(o.totalAmount)}</td>
                      </tr>
                    ))}
                    {!dashboard?.recentOrders?.length && (
                      <tr>
                        <td colSpan={4} style={{ color: "var(--muted)" }}>No orders placed yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="data-table-wrap">
                <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--line)" }}>
                  <h3 style={{ fontFamily: "var(--display)", fontSize: 24 }}>Low Stock Alerts</h3>
                </div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Watch</th>
                      <th>SKU</th>
                      <th>Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(dashboard?.lowStockProducts || []).map((p) => (
                      <tr key={p._id}>
                        <td>{p.name}</td>
                        <td>{p.sku}</td>
                        <td style={{ fontWeight: 600, color: p.stock === 0 ? "#8a2b25" : "var(--gold)" }}>{p.stock}</td>
                      </tr>
                    ))}
                    {!dashboard?.lowStockProducts?.length && (
                      <tr>
                        <td colSpan={3} style={{ color: "var(--muted)" }}>All inventory levels healthy.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === "products" && (
          <div style={{ display: "grid", gap: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <h2 style={{ fontFamily: "var(--display)", fontSize: 38, fontWeight: 400 }}>Watch Catalog CMS</h2>
              <button type="button" className="btn btn-dark" onClick={() => setEditingProduct({ ...EMPTY_PRODUCT })}>
                <Plus size={16} /> Add New Watch
              </button>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Watch</th>
                    <th>Gender</th>
                    <th>Pricing</th>
                    <th>Stock</th>
                    <th>Flags</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <img
                            src={getPrimaryImage(p)}
                            alt={p.name}
                            style={{ width: 46, height: 46, objectFit: "contain", background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 4, padding: 3 }}
                          />
                          <div>
                            <strong>{p.name}</strong>
                            <p style={{ fontSize: 12, color: "var(--muted)" }}>{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td style={{ textTransform: "capitalize" }}>{p.gender}</td>
                      <td>
                        <strong>{formatINR(p.sellingPrice)}</strong>
                        {p.originalPrice > p.sellingPrice && (
                          <div style={{ fontSize: 12, color: "var(--muted)" }}>
                            <span style={{ textDecoration: "line-through" }}>{formatINR(p.originalPrice)}</span> ({p.discountPercent}% OFF)
                          </div>
                        )}
                      </td>
                      <td>{p.stock}</td>
                      <td style={{ fontSize: 12 }}>
                        {[
                          p.isFeatured && "Featured",
                          p.isBestSeller && "Best Seller",
                          p.isNewArrival && "New",
                          !p.isActive && "Hidden",
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Standard"}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() => setEditingProduct({ ...p })}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() => handleDeleteProduct(p)}
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div style={{ display: "grid", gap: 20 }}>
            <h2 style={{ fontFamily: "var(--display)", fontSize: 38, fontWeight: 400 }}>Orders &amp; Fulfillment</h2>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Client</th>
                    <th>Items &amp; Total</th>
                    <th>Payment</th>
                    <th>Status &amp; Tracking</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <OrderAdminRow key={o._id} order={o} onSave={handleOrderUpdate} />
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ color: "var(--muted)" }}>No orders yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "collections" && (
          <div className="checkout-grid">
            <div className="panel-box">
              <h2 style={{ fontFamily: "var(--display)", fontSize: 28, fontWeight: 400 }}>Collections</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiRequest("/api/admin/categories", { method: "POST", body: newCategory });
                    setNewCategory({ name: "", description: "", kind: "custom" });
                    await loadAll();
                    await refreshSettings();
                    showToast("Collection created.");
                  } catch (err) {
                    showToast(err.message);
                  }
                }}
                style={{ display: "grid", gap: 10 }}
              >
                <input
                  className="field-input"
                  placeholder="Collection name (e.g. Heritage Gold)"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                  required
                />
                <input
                  className="field-input"
                  placeholder="Short editorial description"
                  value={newCategory.description}
                  onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                />
                <button type="submit" className="btn btn-dark btn-sm">Add Collection</button>
              </form>

              <ul style={{ display: "grid", gap: 8 }}>
                {categories.map((c) => (
                  <li
                    key={c._id}
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: 10, background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 6 }}
                  >
                    <div>
                      <strong>{c.name}</strong>
                      <p style={{ fontSize: 12, color: "var(--muted)" }}>/collections/{c.slug}</p>
                    </div>
                    {c.kind !== "gender" && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={async () => {
                          await apiRequest(`/api/admin/categories/${c._id}`, { method: "DELETE" });
                          await loadAll();
                          await refreshSettings();
                        }}
                        aria-label={`Delete ${c.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="panel-box">
              <h2 style={{ fontFamily: "var(--display)", fontSize: 28, fontWeight: 400 }}>Promo Coupons</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiRequest("/api/admin/coupons", { method: "POST", body: newCoupon });
                    setNewCoupon({ code: "", type: "percent", value: 10, minOrderAmount: 5000, maxDiscount: 2500 });
                    await loadAll();
                    showToast("Coupon saved.");
                  } catch (err) {
                    showToast(err.message);
                  }
                }}
                style={{ display: "grid", gap: 10 }}
              >
                <div className="form-grid-2">
                  <input
                    className="field-input"
                    placeholder="CODE (e.g. LUXURY15)"
                    value={newCoupon.code}
                    onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                    required
                  />
                  <select
                    className="field-select"
                    value={newCoupon.type}
                    onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })}
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>
                <div className="form-grid-2">
                  <input
                    type="number"
                    className="field-input"
                    placeholder="Value"
                    value={newCoupon.value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                    required
                  />
                  <input
                    type="number"
                    className="field-input"
                    placeholder="Min order ₹"
                    value={newCoupon.minOrderAmount}
                    onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: Number(e.target.value) })}
                  />
                </div>
                <button type="submit" className="btn btn-dark btn-sm">Create Coupon</button>
              </form>

              <ul style={{ display: "grid", gap: 8 }}>
                {coupons.map((cp) => (
                  <li
                    key={cp._id}
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: 10, background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 6 }}
                  >
                    <div>
                      <strong>{cp.code}</strong> · {cp.type === "percent" ? `${cp.value}% OFF` : formatINR(cp.value)}
                      <p style={{ fontSize: 12, color: "var(--muted)" }}>
                        Min {formatINR(cp.minOrderAmount)} · Used {cp.usedCount}x
                      </p>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={async () => {
                        await apiRequest(`/api/admin/coupons/${cp._id}`, { method: "DELETE" });
                        await loadAll();
                      }}
                      aria-label={`Delete ${cp.code}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "settings" && cmsForm && (
          <form onSubmit={handleSaveSettings} style={{ display: "grid", gap: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <h2 style={{ fontFamily: "var(--display)", fontSize: 38, fontWeight: 400 }}>
                Store Settings &amp; Dolly Chai Wala Section
              </h2>
              <button type="submit" className="btn btn-dark">Publish Changes</button>
            </div>

            <div className="checkout-grid">
              <div className="panel-box">
                <h3 style={{ fontFamily: "var(--display)", fontSize: 26 }}>Boutique &amp; Shipping</h3>
                <div className="field-group">
                  <label className="field-label">Announcement Bar</label>
                  <input
                    className="field-input"
                    value={cmsForm.announcement || ""}
                    onChange={(e) => setCmsForm({ ...cmsForm, announcement: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Store Name</label>
                  <input
                    className="field-input"
                    value={cmsForm.storeName || ""}
                    onChange={(e) => setCmsForm({ ...cmsForm, storeName: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Store Street Address</label>
                  <textarea
                    rows={2}
                    className="field-textarea"
                    value={cmsForm.storeAddress || ""}
                    onChange={(e) => setCmsForm({ ...cmsForm, storeAddress: e.target.value })}
                  />
                </div>
                <div className="form-grid-2">
                  <div className="field-group">
                    <label className="field-label">WhatsApp Number</label>
                    <input
                      className="field-input"
                      placeholder="+91..."
                      value={cmsForm.whatsappNumber || ""}
                      onChange={(e) => setCmsForm({ ...cmsForm, whatsappNumber: e.target.value })}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Support Email</label>
                    <input
                      className="field-input"
                      value={cmsForm.supportEmail || ""}
                      onChange={(e) => setCmsForm({ ...cmsForm, supportEmail: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="field-group">
                    <label className="field-label">Free Shipping Above (₹)</label>
                    <input
                      type="number"
                      className="field-input"
                      value={cmsForm.freeShippingThreshold ?? 5000}
                      onChange={(e) => setCmsForm({ ...cmsForm, freeShippingThreshold: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Standard Shipping Fee (₹)</label>
                    <input
                      type="number"
                      className="field-input"
                      value={cmsForm.shippingFee ?? 250}
                      onChange={(e) => setCmsForm({ ...cmsForm, shippingFee: Number(e.target.value) })}
                    />
                  </div>
                </div>
              </div>

              <div className="panel-box">
                <h3 style={{ fontFamily: "var(--display)", fontSize: 26 }}>Seen at Minutes2Style (Dolly Chai Wala)</h3>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>
                  <input
                    type="checkbox"
                    checked={cmsForm.dollyVisit?.enabled !== false}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, dollyVisit: { ...cmsForm.dollyVisit, enabled: e.target.checked } })
                    }
                  />
                  Show section on Homepage &amp; Boutique page
                </label>

                <div className="field-group">
                  <label className="field-label">Badge Text</label>
                  <input
                    className="field-input"
                    value={cmsForm.dollyVisit?.badge || ""}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, dollyVisit: { ...cmsForm.dollyVisit, badge: e.target.value } })
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Section Heading</label>
                  <input
                    className="field-input"
                    value={cmsForm.dollyVisit?.title || ""}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, dollyVisit: { ...cmsForm.dollyVisit, title: e.target.value } })
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Subtitle</label>
                  <input
                    className="field-input"
                    value={cmsForm.dollyVisit?.subtitle || ""}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, dollyVisit: { ...cmsForm.dollyVisit, subtitle: e.target.value } })
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Editorial Story</label>
                  <textarea
                    rows={3}
                    className="field-textarea"
                    value={cmsForm.dollyVisit?.story || ""}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, dollyVisit: { ...cmsForm.dollyVisit, story: e.target.value } })
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Authorized Store Visit Photo</label>
                  <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <label className="btn btn-line btn-sm" style={{ cursor: "pointer" }}>
                      <Upload size={14} /> Upload Photo
                      <input type="file" accept="image/*" hidden onChange={handleUploadDollyPhoto} />
                    </label>
                    {cmsForm.dollyVisit?.imageUrl && (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() =>
                          setCmsForm({ ...cmsForm, dollyVisit: { ...cmsForm.dollyVisit, imageUrl: "", imagePublicId: "" } })
                        }
                      >
                        Clear Photo
                      </button>
                    )}
                  </div>
                  {cmsForm.dollyVisit?.imageUrl && (
                    <img
                      src={cmsForm.dollyVisit.imageUrl}
                      alt="Visit preview"
                      style={{ maxHeight: 140, width: "auto", marginTop: 8, border: "1px solid var(--line)" }}
                    />
                  )}
                </div>
                <div className="field-group">
                  <label className="field-label">Official YouTube Video URL (Optional)</label>
                  <input
                    className="field-input"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={cmsForm.dollyVisit?.youtubeUrl || ""}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, dollyVisit: { ...cmsForm.dollyVisit, youtubeUrl: e.target.value } })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="panel-box">
              <h3 style={{ fontFamily: "var(--display)", fontSize: 24 }}>
                Newsletter Subscribers ({subscribers.length})
              </h3>
              <p style={{ fontSize: 13, color: "var(--muted)" }}>
                {subscribers.map((s) => s.email).join(" · ") || "No subscribers yet."}
              </p>
            </div>
          </form>
        )}
      </main>

      {/* Product Editor Modal */}
      {editingProduct && (
        <div className="modal-backdrop" onClick={() => setEditingProduct(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontFamily: "var(--display)", fontSize: 32, fontWeight: 400 }}>
                {editingProduct._id ? `Edit ${editingProduct.name}` : "Add New Watch"}
              </h2>
              <button type="button" className="icon-btn" onClick={() => setEditingProduct(null)} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} style={{ display: "grid", gap: 16 }}>
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label">Watch Name</label>
                  <input
                    className="field-input"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Category / Gender</label>
                  <select
                    className="field-select"
                    value={editingProduct.gender}
                    onChange={(e) => setEditingProduct({ ...editingProduct, gender: e.target.value })}
                  >
                    <option value="mens">Men&apos;s Watch</option>
                    <option value="womens">Women&apos;s Watch</option>
                    <option value="unisex">Unisex</option>
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label">SKU</label>
                  <input
                    className="field-input"
                    value={editingProduct.sku || ""}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Short Tagline</label>
                  <input
                    className="field-input"
                    placeholder="e.g. Open-worked · Sapphire"
                    value={editingProduct.tagline || ""}
                    onChange={(e) => setEditingProduct({ ...editingProduct, tagline: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-4">
                <div className="field-group">
                  <label className="field-label">Original Price (₹)</label>
                  <input
                    type="number"
                    className="field-input"
                    required
                    min={0}
                    value={editingProduct.originalPrice}
                    onChange={(e) => handlePriceField("originalPrice", e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Selling Price (₹)</label>
                  <input
                    type="number"
                    className="field-input"
                    required
                    min={1}
                    value={editingProduct.sellingPrice}
                    onChange={(e) => handlePriceField("sellingPrice", e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Discount (%)</label>
                  <input
                    type="number"
                    className="field-input"
                    min={0}
                    max={95}
                    value={editingProduct.discountPercent}
                    onChange={(e) => handlePriceField("discountPercent", e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Stock Units</label>
                  <input
                    type="number"
                    className="field-input"
                    required
                    min={0}
                    value={editingProduct.stock}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock: e.target.value })}
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="field-label">Description</label>
                <textarea
                  rows={3}
                  className="field-textarea"
                  value={editingProduct.description || ""}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                />
              </div>

              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13.5 }}>
                {[
                  ["isFeatured", "Featured"],
                  ["isBestSeller", "Best Seller"],
                  ["isNewArrival", "New Arrival"],
                  ["isActive", "Published Live"],
                ].map(([key, label]) => (
                  <label key={key} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct[key])}
                      onChange={(e) => setEditingProduct({ ...editingProduct, [key]: e.target.checked })}
                    />
                    {label}
                  </label>
                ))}
              </div>

              {/* Image Manager */}
              <div className="field-group">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label className="field-label">Product Images (Auto-optimized WebP)</label>
                  <label className="btn btn-line btn-sm" style={{ cursor: "pointer" }}>
                    <Upload size={14} /> {uploadingImages ? "Uploading..." : "Upload Images"}
                    <input type="file" multiple accept="image/*" hidden onChange={handleUploadProductFiles} />
                  </label>
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 6 }}>
                  {(editingProduct.images || []).map((im, idx) => (
                    <div
                      key={`${im.url}-${idx}`}
                      style={{
                        width: 112,
                        padding: 6,
                        background: "var(--bg)",
                        border: `1px solid ${im.isPrimary ? "var(--gold)" : "var(--line-subtle)"}`,
                        borderRadius: 6,
                        display: "grid",
                        gap: 6,
                      }}
                    >
                      <img src={im.url} alt={im.alt || "Watch"} style={{ width: "100%", height: 84, objectFit: "contain" }} />
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <button
                          type="button"
                          title="Set as primary"
                          onClick={() =>
                            setEditingProduct((prev) => ({
                              ...prev,
                              images: prev.images.map((item, k) => ({ ...item, isPrimary: k === idx })),
                            }))
                          }
                          style={{ fontSize: 11, color: im.isPrimary ? "var(--gold)" : "var(--muted)" }}
                        >
                          <Star size={13} fill={im.isPrimary ? "currentColor" : "none"} />
                        </button>
                        <button
                          type="button"
                          title="Remove image"
                          onClick={() =>
                            setEditingProduct((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, k) => k !== idx),
                            }))
                          }
                          style={{ color: "#8a2b25" }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="btn btn-line" onClick={() => setEditingProduct(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-dark" disabled={savingProduct}>
                  {savingProduct ? "Saving..." : "Save Watch to MongoDB"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SalesOverviewChart({ orders = [] }) {
  const validOrders = [...orders].filter((o) => o.orderStatus !== "cancelled").slice(0, 12).reverse();
  const points = validOrders.length
    ? validOrders.map((o) => o.totalAmount || 0)
    : [0, 0, 0, 0, 0, 0];
  const maxVal = Math.max(10000, ...points);
  const w = 640;
  const h = 150;
  const padX = 16;
  const padY = 18;

  const coords = points.map((v, i) => {
    const x = points.length === 1 ? w / 2 : padX + (i / (points.length - 1)) * (w - padX * 2);
    const y = h - padY - (v / maxVal) * (h - padY * 2);
    return { x, y, v };
  });

  const linePath = coords.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${h - padY} L${coords[0].x.toFixed(1)},${h - padY} Z`;

  return (
    <div className="panel-box" style={{ gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ fontFamily: "var(--display)", fontSize: 24 }}>Sales Overview</h3>
        <span className="field-label">
          {validOrders.length ? `Latest ${validOrders.length} active order(s)` : "Awaiting first order"}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: 160, overflow: "visible" }} aria-label="Sales trend">
        <defs>
          <linearGradient id="msSalesGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#AA9477" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#AA9477" stopOpacity="0.04" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#msSalesGrad)" />
        <path d={linePath} fill="none" stroke="#8C7659" strokeWidth="2.2" />
        {coords.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="4" fill="#AA9477" stroke="#2E2110" strokeWidth="1.5" />
        ))}
      </svg>
    </div>
  );
}

function OrderAdminRow({ order, onSave }) {
  const [orderStatus, setOrderStatus] = useState(order.orderStatus);
  const [paymentStatus, setPaymentStatus] = useState(order.paymentStatus);
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber || "");

  return (
    <tr>
      <td>
        <strong>{order.orderNumber}</strong>
        <p style={{ fontSize: 11.5, color: "var(--muted)" }}>
          {new Date(order.createdAt).toLocaleString("en-IN")}
        </p>
      </td>
      <td>
        {order.customer?.name}
        <p style={{ fontSize: 12, color: "var(--muted)" }}>{order.customer?.email} · {order.customer?.phone}</p>
      </td>
      <td>
        <strong>{formatINR(order.totalAmount)}</strong>
        <p style={{ fontSize: 12, color: "var(--muted)" }}>
          {order.items?.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
        </p>
      </td>
      <td>
        <select className="field-select" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
          <option value="pending">Pending ({order.paymentMethod.toUpperCase()})</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </td>
      <td>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <select className="field-select" value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)}>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <input
            className="field-input"
            style={{ width: 130 }}
            placeholder="Tracking #"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-dark btn-sm"
            onClick={() => onSave(order._id, orderStatus, paymentStatus, trackingNumber)}
          >
            <Package size={13} /> Save
          </button>
        </div>
      </td>
    </tr>
  );
}

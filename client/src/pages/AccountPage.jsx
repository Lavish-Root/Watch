import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDocumentSeo } from "../hooks/useDocumentSeo";

export function AccountPage() {
  const { user, login, register, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useDocumentSeo({
    title: "Client Account · Minutes2Style",
    description: "Sign in or create your Minutes2Style client profile.",
    canonicalPath: "/account",
  });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        const loggedUser = await login(form.email, form.password);
        showToast(`Welcome back, ${loggedUser.name}.`);
        if (loggedUser.role === "admin") navigate("/admin");
      } else {
        const created = await register(form);
        showToast(`Welcome to Minutes2Style, ${created.name}.`);
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    return (
      <div className="page-shell container">
        <div className="panel-box" style={{ maxWidth: 640, marginInline: "auto" }}>
          <p className="eyebrow">Client Profile</p>
          <h1 className="display-title" style={{ fontSize: 42 }}>{user.name}</h1>
          <p style={{ color: "var(--muted)" }}>{user.email}</p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
            <Link to="/orders" className="btn btn-dark">
              View Order History
            </Link>
            <Link to="/wishlist" className="btn btn-line">
              Saved Wishlist
            </Link>
            {user.role === "admin" && (
              <Link to="/admin" className="btn btn-gold">
                <ShieldCheck size={15} /> Open Admin CMS
              </Link>
            )}
            <button
              type="button"
              className="btn btn-line"
              onClick={async () => {
                await logout();
                showToast("Signed out.");
              }}
            >
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell container">
      <div className="panel-box" style={{ maxWidth: 480, marginInline: "auto" }}>
        <p className="eyebrow">Minutes2Style · Client Circle</p>
        <h1 className="display-title" style={{ fontSize: 42 }}>
          {mode === "login" ? "Sign In" : "Create Account"}
        </h1>

        <div className="pill-tabs">
          <button
            type="button"
            className={`pill-tab${mode === "login" ? " is-active" : ""}`}
            onClick={() => setMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`pill-tab${mode === "register" ? " is-active" : ""}`}
            onClick={() => setMode("register")}
          >
            Register
          </button>
        </div>

        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          {mode === "register" && (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="u-name">Full Name</label>
                <input
                  id="u-name"
                  className="field-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="u-phone">Phone (Optional)</label>
                <input
                  id="u-phone"
                  className="field-input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </>
          )}
          <div className="field-group">
            <label className="field-label" htmlFor="u-email">Email</label>
            <input
              id="u-email"
              type="email"
              className="field-input"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="u-pass">Password</label>
            <input
              id="u-pass"
              type="password"
              className="field-input"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          {error && <p style={{ color: "#8a2b25", fontSize: 13 }}>{error}</p>}
          <button type="submit" className="btn btn-dark btn-wide" disabled={busy}>
            {busy ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <p style={{ fontSize: 12.5, color: "var(--muted)" }}>
          Store administrator? <Link to="/admin/login">Sign in via the Admin CMS Portal</Link>.
        </p>
      </div>
    </div>
  );
}

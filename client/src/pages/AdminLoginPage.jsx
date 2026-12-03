import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDocumentSeo } from "../hooks/useDocumentSeo";

export function AdminLoginPage() {
  const { login, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useDocumentSeo({
    title: "Admin CMS Login · Minutes2Style",
    description: "Protected boutique administration login for Minutes2Style.",
    canonicalPath: "/admin/login",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = await login(email, password);
      if (user.role !== "admin") {
        await logout();
        setError("This account does not have administrator privileges.");
        return;
      }
      showToast("Authenticated as Minutes2Style Administrator.");
      navigate(location.state?.from || "/admin", { replace: true });
    } catch (err) {
      setError(err.message || "Invalid credentials.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-shell container" style={{ display: "grid", placeItems: "center" }}>
      <div className="panel-box" style={{ width: "min(460px, 100%)" }}>
        <p className="eyebrow">Minutes2Style · Restricted</p>
        <h1 className="display-title" style={{ fontSize: 40 }}>
          Boutique CMS Login
        </h1>
        <p style={{ fontSize: 13.5, color: "var(--muted)" }}>
          Sign in with an authorized administrator account configured in the database.
        </p>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
          <div className="field-group">
            <label className="field-label" htmlFor="adm-email">Administrator Email</label>
            <input
              id="adm-email"
              type="email"
              className="field-input"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="adm-pass">Password</label>
            <input
              id="adm-pass"
              type="password"
              className="field-input"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p style={{ color: "#8a2b25", fontSize: 13 }}>{error}</p>}
          <button type="submit" className="btn btn-dark btn-wide" disabled={busy}>
            <Lock size={15} />
            {busy ? "Verifying..." : "Enter Dashboard"}
          </button>
        </form>

        <Link to="/" style={{ fontSize: 12.5, color: "var(--muted)" }}>
          &larr; Return to Minutes2Style Storefront
        </Link>
      </div>
    </div>
  );
}

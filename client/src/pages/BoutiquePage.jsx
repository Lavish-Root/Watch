import { Link } from "react-router-dom";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { DollyVisitSection } from "../components/DollyVisitSection";
import { useSettings } from "../context/SettingsContext";
import { useDocumentSeo } from "../hooks/useDocumentSeo";

export function BoutiquePage() {
  const { settings } = useSettings();

  useDocumentSeo({
    title: "The Boutique & Concierge · Minutes2Style",
    description: "Visit the Minutes2Style boutique, explore our craftsmanship ethos, or contact our horology concierge.",
    canonicalPath: "/about",
  });

  const whatsappUrl = settings?.whatsappNumber
    ? `https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}`
    : null;

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-head">
          <div>
            <p className="eyebrow">Maison Minutes2Style</p>
            <h1 className="display-title">
              Built for Collectors, <span className="it" style={{ color: "var(--gold)" }}>Styled for Today</span>
            </h1>
            <p className="section-sub" style={{ marginTop: 12 }}>
              Minutes2Style brings together architectural watchmaking, high-fashion editorial discipline, and trustworthy
              client service for men and women.
            </p>
          </div>
          <Link to="/collections" className="btn btn-dark">
            Explore Watches
          </Link>
        </div>

        <div className="checkout-grid" style={{ marginBottom: 56 }}>
          <div className="panel-box">
            <h2 style={{ fontFamily: "var(--display)", fontSize: 32, fontWeight: 400 }}>
              {settings?.storeName || "Minutes2Style Flagship Boutique"}
            </h2>
            <p style={{ display: "flex", alignItems: "flex-start", gap: 10, color: "var(--muted)" }}>
              <MapPin size={18} style={{ color: "var(--gold)", flex: "none", marginTop: 3 }} />
              <span>{settings?.storeAddress}</span>
            </p>
            <p style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--muted)" }}>
              <Clock size={18} style={{ color: "var(--gold)" }} />
              <span>{settings?.storeHours}</span>
            </p>
            <p style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--muted)" }}>
              <Mail size={18} style={{ color: "var(--gold)" }} />
              <a href={`mailto:${settings?.supportEmail}`}>{settings?.supportEmail}</a>
            </p>
            {settings?.supportPhone && (
              <p style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--muted)" }}>
                <Phone size={18} style={{ color: "var(--gold)" }} />
                <span>{settings.supportPhone}</span>
              </p>
            )}
            {whatsappUrl && (
              <a href={whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-gold" style={{ width: "fit-content" }}>
                <MessageCircle size={16} /> Message on WhatsApp
              </a>
            )}
          </div>

          <div className="panel-box">
            <h2 style={{ fontFamily: "var(--display)", fontSize: 32, fontWeight: 400 }}>Delivery &amp; Returns</h2>
            <p style={{ fontSize: 14.5, color: "var(--muted)" }}>
              Every Minutes2Style timepiece ships in our lacquered presentation box with full transit insurance and
              tamper-evident sealing.
            </p>
            <p style={{ fontSize: 14.5, color: "var(--muted)" }}>
              Enjoy 30 days to return any unworn timepiece with original protective films and box intact, backed by
              workshop servicing and authentication.
            </p>
            <Link to="/orders" className="btn btn-line" style={{ width: "fit-content" }}>
              Track an Existing Order
            </Link>
          </div>
        </div>
      </div>

      <DollyVisitSection />
    </div>
  );
}

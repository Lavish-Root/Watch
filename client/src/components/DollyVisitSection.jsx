import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Camera, MapPin, Play, Sparkles, X } from "lucide-react";
import { motion } from "framer-motion";
import { useSettings } from "../context/SettingsContext";
import { extractYouTubeEmbedUrl, resolveMediaUrl } from "../services/format";

export function DollyVisitSection() {
  const { settings } = useSettings();
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const visit = settings?.dollyVisit;

  if (visit && visit.enabled === false) return null;

  const embedUrl = extractYouTubeEmbedUrl(visit?.youtubeUrl);
  const resolvedPhotoUrl = resolveMediaUrl(visit?.imageUrl?.trim());
  const hasPhoto = Boolean(resolvedPhotoUrl);

  return (
    <section className="dolly-section section-pad" aria-labelledby="seen-at-ms-heading">
      <div className="container">
        <motion.div
          className="dolly-card"
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={`dolly-media${embedUrl ? " is-video" : ""}`}>
            {embedUrl ? (
              <iframe
                src={embedUrl}
                title={visit?.subtitle || "Seen at Minutes2Style"}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            ) : hasPhoto ? (
              <img src={resolvedPhotoUrl} alt={visit.imageAlt || "Boutique visit at Minutes2Style"} decoding="async" />
            ) : (
              <div className="dolly-placeholder">
                <div className="dolly-placeholder-inner">
                  <Camera size={28} strokeWidth={1.3} style={{ color: "var(--gold-deep)" }} />
                  <p className="eyebrow" style={{ color: "var(--gold-deep)" }}>
                    {visit?.visitDate || "Store Visit Archive"}
                  </p>
                  <p style={{ fontFamily: "var(--display)", fontSize: 25, lineHeight: 1.15, color: "var(--ink)" }}>
                    Authorized Visit Photo &amp; Video Slot
                  </p>
                  <p style={{ fontSize: 13, color: "var(--muted)" }}>
                    Upload the verified store-visit photo of Dolly Chai Wala or link an official YouTube video in Admin
                    CMS &rarr; Store &amp; Dolly Visit.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="dolly-copy">
            <span className="dolly-badge">
              <Sparkles size={13} />
              {visit?.badge || "Seen at Minutes2Style"}
            </span>
            <h2 id="seen-at-ms-heading">Dolly Chai Wala</h2>
            <p className="dolly-subtitle">{visit?.title || "A store worth visiting!"}</p>
            <p className="dolly-story">{visit?.story}</p>

            <div className="dolly-meta">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <MapPin size={14} style={{ color: "var(--gold)" }} />
                {settings?.storeName || "Minutes2Style Flagship Boutique"}
              </span>
              <span>{settings?.storeHours}</span>
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 4 }}>
              <button type="button" className="btn btn-gold" onClick={() => setVideoModalOpen(true)}>
                <Play size={14} /> {embedUrl ? "Watch Full Video" : "Visit Media & Story"}
              </button>
              <Link to="/collections" className="btn btn-line">
                Explore Collection <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>

      {videoModalOpen && (
        <div className="modal-backdrop" onClick={() => setVideoModalOpen(false)}>
          <div className="modal-card" style={{ maxWidth: 760, position: "relative" }} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="icon-btn"
              style={{ position: "absolute", top: 12, right: 12 }}
              onClick={() => setVideoModalOpen(false)}
              aria-label="Close"
            >
              <X size={20} />
            </button>
            <p className="eyebrow">{visit?.badge || "Seen at Minutes2Style"}</p>
            <h3 style={{ fontFamily: "var(--display)", fontSize: 32, fontWeight: 400 }}>
              Dolly Chai Wala · Minutes2Style Boutique
            </h3>
            {embedUrl ? (
              <div style={{ aspectRatio: "16/9", width: "100%", overflow: "hidden", borderRadius: 8, border: "1px solid var(--line)" }}>
                <iframe
                  src={embedUrl}
                  title="Minutes2Style Store Visit"
                  style={{ width: "100%", height: "100%", border: 0 }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                {hasPhoto && (
                  <img
                    src={resolvedPhotoUrl}
                    alt={visit.imageAlt || "Minutes2Style visit"}
                    style={{ maxHeight: 460, width: "100%", objectFit: "contain", background: "var(--bg-deep)", borderRadius: 8 }}
                  />
                )}
                <p style={{ color: "var(--muted)", fontSize: 14.5 }}>
                  No official YouTube video URL has been linked yet. Store owners can add the verified YouTube visit
                  link and photograph from the Admin CMS.
                </p>
                <div style={{ display: "flex", gap: 10 }}>
                  <Link to="/about" className="btn btn-gold btn-sm" onClick={() => setVideoModalOpen(false)}>
                    Visit Store Info
                  </Link>
                  <Link to="/admin" className="btn btn-line btn-sm" onClick={() => setVideoModalOpen(false)}>
                    Configure in Admin CMS
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

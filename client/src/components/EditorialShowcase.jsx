import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

export function EditorialShowcase() {
  return (
    <section className="editorial-campaign section-pad" aria-labelledby="campaign-heading">
      <div className="container">
        <div className="campaign-grid">
          <motion.div
            className="campaign-media"
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <img
              src="/assets/img/editorial_marble.webp"
              alt="Minutes2Style men's rose-gold open-worked chronograph and women's champagne dress watch resting on Nero Marquina marble"
              decoding="async"
            />
          </motion.div>

          <motion.div
            className="campaign-copy"
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="eyebrow" style={{ color: "var(--gold-deep)" }}>
              Minutes2Style · Editorial Campaign
            </p>
            <h2 id="campaign-heading">
              Architecture on the wrist, <span className="it" style={{ color: "var(--gold-deep)" }}>for him &amp; her.</span>
            </h2>
            <p>
              From bold 42 mm open-worked chronographs to luminous 38 mm fired-enamel silhouettes, every Minutes2Style
              reference balances weight, proportion, and quiet confidence.
            </p>
            <div className="campaign-actions">
              <Link to="/collections/mens" className="btn btn-gold">
                Men&apos;s Watches <ArrowRight size={15} />
              </Link>
              <Link to="/collections/womens" className="btn btn-line">
                Women&apos;s Watches <ArrowRight size={15} />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

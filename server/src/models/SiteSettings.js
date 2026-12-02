import mongoose from "mongoose";

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true },
    brandName: { type: String, default: "MS WATCHES" },
    announcement: {
      type: String,
      default: "Insured signature box delivery across India · 30-day unworn return guarantee",
    },
    storeName: { type: String, default: "MS WATCHES Flagship Boutique" },
    storeAddress: {
      type: String,
      default: "Boutique address configurable in Admin CMS · Private appointments & walk-ins welcome",
    },
    storeHours: { type: String, default: "Monday – Sunday · 11:00 AM – 8:30 PM IST" },
    supportPhone: { type: String, default: "" },
    whatsappNumber: { type: String, default: "" },
    supportEmail: { type: String, default: "concierge@mswatches.in" },
    freeShippingThreshold: { type: Number, default: 5000 },
    shippingFee: { type: Number, default: 250 },
    dollyVisit: {
      enabled: { type: Boolean, default: true },
      badge: { type: String, default: "Featured Store Visit" },
      title: { type: String, default: "Seen at MS WATCHES" },
      subtitle: { type: String, default: "When Dolly Chai Wala visited the MS WATCHES boutique" },
      story: {
        type: String,
        default:
          "MS WATCHES has welcomed collectors, style enthusiasts, and notable guests including YouTube personality Dolly Chai Wala to experience our timepieces in person. Upload the authorized store-visit photograph or link the official visit video directly from the Admin CMS.",
      },
      imageUrl: { type: String, default: "" },
      imagePublicId: { type: String, default: "" },
      imageAlt: { type: String, default: "MS WATCHES boutique interior showcase" },
      youtubeUrl: { type: String, default: "" },
      visitDate: { type: String, default: "Boutique Visit Archive" },
    },
    seo: {
      defaultTitle: { type: String, default: "MS WATCHES · Luxury Men's & Women's Timepieces" },
      defaultDescription: {
        type: String,
        default:
          "MS WATCHES — Luxury watches for men and women crafted with timeless design, editorial elegance, and insured boutique delivery.",
      },
      ogImage: { type: String, default: "/assets/poster.webp" },
    },
  },
  { timestamps: true }
);

export const SiteSettings = mongoose.model("SiteSettings", siteSettingsSchema);

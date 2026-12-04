import mongoose from "mongoose";

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true },
    brandName: { type: String, default: "Minutes2Style" },
    announcement: {
      type: String,
      default: "Insured signature box delivery across India · 30-day unworn return guarantee",
    },
    storeName: { type: String, default: "Minutes2Style Flagship Boutique" },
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
      enabled: { type: Boolean, default: false },
      badge: { type: String, default: "Featured Store Visit" },
      title: { type: String, default: "" },
      subtitle: { type: String, default: "" },
      story: { type: String, default: "" },
      imageUrl: { type: String, default: "" },
      imagePublicId: { type: String, default: "" },
      imageAlt: { type: String, default: "" },
      youtubeUrl: { type: String, default: "" },
      visitDate: { type: String, default: "" },
    },
    seo: {
      defaultTitle: { type: String, default: "Minutes2Style · Luxury Men's & Women's Timepieces" },
      defaultDescription: {
        type: String,
        default:
          "Minutes2Style — Luxury watches for men and women crafted with timeless design, editorial elegance, and insured boutique delivery.",
      },
      ogImage: { type: String, default: "/assets/poster.webp" },
    },
  },
  { timestamps: true }
);

export const SiteSettings = mongoose.model("SiteSettings", siteSettingsSchema);

import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: "" },
    alt: { type: String, default: "" },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false }
);

const specSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const variantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    colorHex: { type: String, default: "#9C7B47" },
    strap: { type: String, default: "" },
    stock: { type: Number, default: 5, min: 0 },
    priceDelta: { type: Number, default: 0 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    brand: { type: String, default: "Minutes2Style", trim: true },
    gender: { type: String, enum: ["mens", "womens", "unisex"], required: true, index: true },
    collections: { type: [String], default: [], index: true },
    tagline: { type: String, default: "", trim: true, maxlength: 120 },
    description: { type: String, default: "", trim: true, maxlength: 3000 },
    originalPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 1, index: true },
    discountPercent: { type: Number, default: 0, min: 0, max: 95 },
    stock: { type: Number, required: true, default: 0, min: 0, index: true },
    images: { type: [imageSchema], default: [] },
    specs: { type: [specSchema], default: [] },
    variants: { type: [variantSchema], default: [] },
    isFeatured: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    geometryKey: { type: String, default: "" },
    sortOrder: { type: Number, default: 100, index: true },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", tagline: "text", description: "text", collections: "text" });
productSchema.index({ isActive: 1, gender: 1, sellingPrice: 1 });
productSchema.index({ isActive: 1, collections: 1, sortOrder: 1 });

export const Product = mongoose.model("Product", productSchema);

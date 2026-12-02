import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, default: "", maxlength: 400 },
    image: { type: String, default: "" },
    kind: { type: String, enum: ["gender", "curated", "custom"], default: "custom" },
    sortOrder: { type: Number, default: 50 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Category = mongoose.model("Category", categorySchema);

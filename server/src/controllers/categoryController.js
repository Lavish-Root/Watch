import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listCategories = asyncHandler(async (_req, res) => {
  const [categories, activeProducts] = await Promise.all([
    Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    Product.find({ isActive: true }).select("gender collections discountPercent isNewArrival isBestSeller isFeatured").lean(),
  ]);

  const enriched = categories.map((cat) => {
    const s = cat.slug;
    const count = activeProducts.filter((p) => {
      if (s === "all") return true;
      if (s === "mens") return p.gender === "mens" || p.gender === "unisex" || p.collections?.includes("mens");
      if (s === "womens") return p.gender === "womens" || p.gender === "unisex" || p.collections?.includes("womens");
      if (s === "new-arrivals") return p.isNewArrival || p.collections?.includes("new-arrivals");
      if (s === "best-sellers") return p.isBestSeller || p.collections?.includes("best-sellers");
      if (s === "featured") return p.isFeatured || p.collections?.includes("featured");
      if (s === "sale") return p.discountPercent > 0 || p.collections?.includes("sale");
      return p.collections?.includes(s);
    }).length;
    return { ...cat, productCount: count };
  });

  res.json({ categories: enriched });
});

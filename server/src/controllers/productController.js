import { Product } from "../models/Product.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function buildSort(sortKey) {
  switch (sortKey) {
    case "price-asc":
      return { sellingPrice: 1, sortOrder: 1 };
    case "price-desc":
      return { sellingPrice: -1, sortOrder: 1 };
    case "discount":
      return { discountPercent: -1, sortOrder: 1 };
    case "newest":
      return { isNewArrival: -1, createdAt: -1 };
    default:
      return { sortOrder: 1, isFeatured: -1, createdAt: -1 };
  }
}

export const listProducts = asyncHandler(async (req, res) => {
  const {
    gender,
    collection,
    q,
    minPrice,
    maxPrice,
    inStock,
    sort = "featured",
    page = "1",
    limit = "12",
  } = req.query;

  const filter = { isActive: true };

  if (gender && ["mens", "womens", "unisex"].includes(String(gender).toLowerCase())) {
    const g = String(gender).toLowerCase();
    filter.gender = g === "unisex" ? "unisex" : { $in: [g, "unisex"] };
  }

  if (collection && collection !== "all") {
    const c = String(collection).toLowerCase();
    if (c === "mens" || c === "womens") {
      filter.$or = [{ gender: c }, { gender: "unisex" }, { collections: c }];
    } else if (c === "new-arrivals") {
      filter.$or = [{ isNewArrival: true }, { collections: "new-arrivals" }];
    } else if (c === "best-sellers") {
      filter.$or = [{ isBestSeller: true }, { collections: "best-sellers" }];
    } else if (c === "featured") {
      filter.$or = [{ isFeatured: true }, { collections: "featured" }];
    } else if (c === "sale") {
      filter.$or = [{ discountPercent: { $gt: 0 } }, { collections: "sale" }];
    } else {
      filter.collections = c;
    }
  }

  if (q && String(q).trim()) {
    const escaped = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    const searchCond = { $or: [{ name: regex }, { tagline: regex }, { description: regex }, { collections: regex }] };
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, searchCond];
      delete filter.$or;
    } else {
      filter.$or = searchCond.$or;
    }
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.sellingPrice = {};
    if (minPrice !== undefined && minPrice !== "") filter.sellingPrice.$gte = Number(minPrice) || 0;
    if (maxPrice !== undefined && maxPrice !== "") filter.sellingPrice.$lte = Number(maxPrice) || 9999999;
  }

  if (inStock === "true") {
    filter.stock = { $gt: 0 };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total, priceRange] = await Promise.all([
    Product.find(filter).sort(buildSort(sort)).skip(skip).limit(limitNum).lean(),
    Product.countDocuments(filter),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, min: { $min: "$sellingPrice" }, max: { $max: "$sellingPrice" } } },
    ]),
  ]);

  res.json({
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.max(1, Math.ceil(total / limitNum)),
    },
    facets: {
      minPrice: priceRange[0]?.min ?? 0,
      maxPrice: priceRange[0]?.max ?? 100000,
    },
  });
});

export const searchAutocomplete = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) return res.json({ results: [] });

  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "i");
  const results = await Product.find({
    isActive: true,
    $or: [{ name: regex }, { tagline: regex }, { collections: regex }],
  })
    .select("name slug tagline gender sellingPrice originalPrice discountPercent images stock")
    .sort({ isFeatured: -1, sortOrder: 1 })
    .limit(6)
    .lean();

  res.json({ results });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || "").toLowerCase();
  const product = await Product.findOne({ slug, isActive: true }).lean();
  if (!product) throw new ApiError(404, "Watch not found.");

  const related = await Product.find({
    isActive: true,
    _id: { $ne: product._id },
    $or: [{ gender: product.gender }, { collections: { $in: product.collections || [] } }],
  })
    .sort({ isBestSeller: -1, isFeatured: -1, sortOrder: 1 })
    .limit(4)
    .lean();

  res.json({ product, related });
});

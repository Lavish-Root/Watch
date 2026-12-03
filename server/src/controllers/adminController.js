import { z } from "zod";
import { Product } from "../models/Product.js";
import { Category } from "../models/Category.js";
import { Order } from "../models/Order.js";
import { Coupon } from "../models/Coupon.js";
import { SiteSettings } from "../models/SiteSettings.js";
import { NewsletterSubscriber } from "../models/NewsletterSubscriber.js";
import { computeProductPricing } from "../services/pricingService.js";
import { deleteStoredImage, optimizeAndStoreImage } from "../services/imageService.js";
import { ensureSettings } from "./settingsController.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { slugify } from "../utils/slugify.js";

const productInputSchema = z.object({
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().optional().default(""),
  sku: z.string().trim().min(2).max(40).optional(),
  brand: z.string().trim().max(80).optional().default("Minutes2Style"),
  gender: z.enum(["mens", "womens", "unisex"]),
  collections: z.array(z.string().trim().toLowerCase()).optional().default([]),
  tagline: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(3000).optional().default(""),
  originalPrice: z.coerce.number().min(0).optional(),
  sellingPrice: z.coerce.number().min(0).optional(),
  discountPercent: z.coerce.number().min(0).max(95).optional(),
  stock: z.coerce.number().int().min(0),
  images: z
    .array(
      z.object({
        url: z.string().trim().min(1),
        publicId: z.string().optional().default(""),
        alt: z.string().optional().default(""),
        isPrimary: z.boolean().optional().default(false),
      })
    )
    .optional()
    .default([]),
  specs: z
    .array(
      z.object({
        label: z.string().trim().min(1),
        value: z.string().trim().min(1),
      })
    )
    .optional()
    .default([]),
  variants: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        colorHex: z.string().trim().optional().default("#9C7B47"),
        strap: z.string().trim().optional().default(""),
        stock: z.coerce.number().int().min(0).optional().default(5),
        priceDelta: z.coerce.number().optional().default(0),
      })
    )
    .optional()
    .default([]),
  isFeatured: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().optional().default(100),
});

export const adminProductSchema = productInputSchema;

export const adminCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().optional().default(""),
  description: z.string().trim().max(400).optional().default(""),
  image: z.string().trim().optional().default(""),
  kind: z.enum(["gender", "curated", "custom"]).optional().default("custom"),
  sortOrder: z.coerce.number().int().optional().default(50),
  isActive: z.boolean().optional().default(true),
});

export const adminCouponSchema = z.object({
  code: z.string().trim().min(2).max(40).toUpperCase(),
  description: z.string().trim().max(200).optional().default(""),
  type: z.enum(["percent", "flat"]),
  value: z.coerce.number().min(1),
  minOrderAmount: z.coerce.number().min(0).optional().default(0),
  maxDiscount: z.coerce.number().min(0).optional().default(0),
  usageLimit: z.coerce.number().int().min(0).optional().default(0),
  expiresAt: z.string().nullable().optional().default(null),
  isActive: z.boolean().optional().default(true),
});

export const adminOrderStatusSchema = z.object({
  orderStatus: z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]),
  paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
  trackingNumber: z.string().trim().max(120).optional(),
  note: z.string().trim().max(300).optional().default(""),
});

function normalizeCollections(data, discountPercent) {
  const set = new Set((data.collections || []).map((c) => slugify(c)).filter(Boolean));
  if (data.gender === "mens" || data.gender === "unisex") set.add("mens");
  if (data.gender === "womens" || data.gender === "unisex") set.add("womens");
  if (data.isFeatured) set.add("featured");
  if (data.isBestSeller) set.add("best-sellers");
  if (data.isNewArrival) set.add("new-arrivals");
  if (discountPercent > 0) set.add("sale");
  else set.delete("sale");
  return [...set];
}

function normalizeImages(images) {
  if (!images || images.length === 0) return [];
  const hasPrimary = images.some((i) => i.isPrimary);
  return images.map((im, idx) => ({
    ...im,
    isPrimary: hasPrimary ? Boolean(im.isPrimary) : idx === 0,
  }));
}

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [totalProducts, activeProducts, outOfStockCount, totalOrders, pendingOrders, revenueAgg, recentOrders, lowStockProducts, subscriberCount] =
    await Promise.all([
      Product.countDocuments({}),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ stock: { $lte: 0 } }),
      Order.countDocuments({}),
      Order.countDocuments({ orderStatus: { $in: ["pending", "confirmed", "processing"] } }),
      Order.aggregate([
        { $match: { orderStatus: { $ne: "cancelled" } } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
      Order.find({}).sort({ createdAt: -1 }).limit(8).lean(),
      Product.find({ stock: { $lte: 3 } }).select("name slug sku stock sellingPrice").sort({ stock: 1 }).limit(8).lean(),
      NewsletterSubscriber.countDocuments({}),
    ]);

  res.json({
    stats: {
      totalProducts,
      activeProducts,
      outOfStockCount,
      totalOrders,
      pendingOrders,
      totalRevenue: revenueAgg[0]?.total ?? 0,
      subscriberCount,
    },
    recentOrders,
    lowStockProducts,
  });
});

export const adminListProducts = asyncHandler(async (_req, res) => {
  const products = await Product.find({}).sort({ sortOrder: 1, createdAt: -1 }).lean();
  res.json({ products });
});

export const adminCreateProduct = asyncHandler(async (req, res) => {
  const data = req.body;
  const pricing = computeProductPricing(data);
  const baseSlug = slugify(data.slug || data.name);
  if (!baseSlug) throw new ApiError(400, "Valid product name or slug is required.");

  let slug = baseSlug;
  if (await Product.exists({ slug })) {
    slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
  }

  const sku = (data.sku || `MSW-${Date.now().toString(36).toUpperCase()}`).toUpperCase();
  const product = await Product.create({
    ...data,
    slug,
    sku,
    ...pricing,
    images: normalizeImages(data.images),
    collections: normalizeCollections(data, pricing.discountPercent),
  });

  res.status(201).json({ product });
});

export const adminUpdateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, "Product not found.");

  const data = req.body;
  const pricing = computeProductPricing(data);
  const nextSlug = data.slug ? slugify(data.slug) : product.slug;
  if (nextSlug !== product.slug && (await Product.exists({ slug: nextSlug, _id: { $ne: product._id } }))) {
    throw new ApiError(409, "Another watch already uses that URL slug.");
  }

  Object.assign(product, {
    ...data,
    slug: nextSlug,
    sku: (data.sku || product.sku).toUpperCase(),
    ...pricing,
    images: normalizeImages(data.images),
    collections: normalizeCollections(data, pricing.discountPercent),
  });
  await product.save();

  res.json({ product });
});

export const adminDeleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, "Product not found.");
  for (const img of product.images || []) {
    if (img.publicId) await deleteStoredImage(img.publicId);
  }
  await product.deleteOne();
  res.json({ deleted: true });
});

export const adminUploadImages = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (!files.length) throw new ApiError(400, "Select at least one image file to upload.");
  const folder = req.query.folder === "cms" ? "cms" : "products";
  const uploaded = await Promise.all(files.map((f) => optimizeAndStoreImage(f.buffer, folder)));
  res.status(201).json({ images: uploaded });
});

export const adminDeleteImage = asyncHandler(async (req, res) => {
  const { publicId } = req.body || {};
  if (!publicId) throw new ApiError(400, "publicId is required.");
  await deleteStoredImage(String(publicId));
  res.json({ deleted: true });
});

export const adminListOrders = asyncHandler(async (_req, res) => {
  const orders = await Order.find({}).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ orders });
});

export const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, "Order not found.");

  const { orderStatus, paymentStatus, trackingNumber, note } = req.body;
  order.orderStatus = orderStatus;
  if (paymentStatus) order.paymentStatus = paymentStatus;
  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
  order.statusHistory.push({
    status: orderStatus,
    note: note || `Order marked ${orderStatus} by admin.`,
    at: new Date(),
  });
  await order.save();
  res.json({ order });
});

export const adminListCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find({}).sort({ sortOrder: 1, name: 1 }).lean();
  res.json({ categories });
});

export const adminCreateCategory = asyncHandler(async (req, res) => {
  const data = req.body;
  const slug = slugify(data.slug || data.name);
  if (!slug) throw new ApiError(400, "Valid category name or slug required.");
  const category = await Category.create({ ...data, slug });
  res.status(201).json({ category });
});

export const adminUpdateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, "Category not found.");
  const data = req.body;
  const slug = slugify(data.slug || data.name || category.slug);
  Object.assign(category, { ...data, slug });
  await category.save();
  res.json({ category });
});

export const adminDeleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, "Category not found.");
  if (category.kind === "gender") {
    throw new ApiError(400, "Core Men's and Women's categories cannot be deleted.");
  }
  await category.deleteOne();
  res.json({ deleted: true });
});

export const adminListCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();
  res.json({ coupons });
});

export const adminCreateCoupon = asyncHandler(async (req, res) => {
  const data = { ...req.body, expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null };
  const coupon = await Coupon.create(data);
  res.status(201).json({ coupon });
});

export const adminUpdateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, "Coupon not found.");
  Object.assign(coupon, { ...req.body, expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null });
  await coupon.save();
  res.json({ coupon });
});

export const adminDeleteCoupon = asyncHandler(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ deleted: true });
});

export const adminUpdateSettings = asyncHandler(async (req, res) => {
  await ensureSettings();
  const allowed = {};
  const fields = [
    "brandName",
    "announcement",
    "storeName",
    "storeAddress",
    "storeHours",
    "supportPhone",
    "whatsappNumber",
    "supportEmail",
    "freeShippingThreshold",
    "shippingFee",
    "dollyVisit",
    "seo",
  ];
  for (const k of fields) {
    if (req.body[k] !== undefined) allowed[k] = req.body[k];
  }

  const settings = await SiteSettings.findOneAndUpdate(
    { key: "default" },
    { $set: allowed },
    { new: true, upsert: true }
  ).lean();

  res.json({ settings });
});

export const adminListSubscribers = asyncHandler(async (_req, res) => {
  const subscribers = await NewsletterSubscriber.find({}).sort({ createdAt: -1 }).limit(200).lean();
  res.json({ subscribers });
});

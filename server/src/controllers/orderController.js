import crypto from "node:crypto";
import { z } from "zod";
import { Order } from "../models/Order.js";
import { ensureSettings } from "./settingsController.js";
import { calculateOrderTotals } from "../services/pricingService.js";
import { recordCouponUsage, reserveStockForOrder } from "../services/inventoryService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const itemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(20),
  variantName: z.string().trim().max(80).optional().default(""),
});

export const quoteSchema = z.object({
  items: z.array(itemSchema).min(1, "Your bag is empty."),
  couponCode: z.string().trim().max(40).optional().default(""),
});

export const createOrderSchema = z.object({
  items: z.array(itemSchema).min(1, "Your bag is empty."),
  couponCode: z.string().trim().max(40).optional().default(""),
  customer: z.object({
    name: z.string().trim().min(2, "Full name is required.").max(120),
    email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
    phone: z.string().trim().min(7, "Enter a valid phone number.").max(20),
  }),
  shippingAddress: z.object({
    line1: z.string().trim().min(4, "Street address is required.").max(200),
    line2: z.string().trim().max(200).optional().default(""),
    city: z.string().trim().min(2, "City is required.").max(80),
    state: z.string().trim().min(2, "State is required.").max(80),
    postalCode: z.string().trim().min(4, "Postal / PIN code is required.").max(16),
    country: z.string().trim().max(60).optional().default("India"),
  }),
  notes: z.string().trim().max(500).optional().default(""),
});

export function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `MSW-${datePart}-${rand}`;
}

export const previewQuote = asyncHandler(async (req, res) => {
  const settings = await ensureSettings();
  const quote = await calculateOrderTotals({
    items: req.body.items,
    couponCode: req.body.couponCode,
    settings,
  });
  res.json({
    items: quote.lineItems,
    couponCode: quote.couponCode,
    subtotal: quote.subtotal,
    productSavings: quote.productSavings,
    couponDiscount: quote.couponDiscount,
    shippingFee: quote.shippingFee,
    totalAmount: quote.totalAmount,
    freeShippingThreshold: settings.freeShippingThreshold,
  });
});

export const createCodOrder = asyncHandler(async (req, res) => {
  const settings = await ensureSettings();
  const quote = await calculateOrderTotals({
    items: req.body.items,
    couponCode: req.body.couponCode,
    settings,
  });

  await reserveStockForOrder(quote.lineItems);

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    userId: req.user?._id || null,
    customer: req.body.customer,
    shippingAddress: req.body.shippingAddress,
    items: quote.lineItems,
    couponCode: quote.couponCode,
    subtotal: quote.subtotal,
    productSavings: quote.productSavings,
    couponDiscount: quote.couponDiscount,
    shippingFee: quote.shippingFee,
    totalAmount: quote.totalAmount,
    currency: "INR",
    paymentMethod: "cod",
    paymentStatus: "pending",
    orderStatus: "confirmed",
    stockDeducted: true,
    notes: req.body.notes || "",
    statusHistory: [
      { status: "confirmed", note: "Cash on Delivery / Boutique order confirmed.", at: new Date() },
    ],
  });

  await recordCouponUsage(quote.couponCode);

  res.status(201).json({ order });
});

export const trackOrder = asyncHandler(async (req, res) => {
  const orderNumber = String(req.query.orderNumber || "").trim().toUpperCase();
  const contact = String(req.query.contact || "").trim().toLowerCase();

  if (!orderNumber || !contact) {
    throw new ApiError(400, "Provide both your order number and email or phone number.");
  }

  const order = await Order.findOne({ orderNumber }).lean();
  if (!order) throw new ApiError(404, "No order matched that order number.");

  const emailMatch = order.customer?.email?.toLowerCase() === contact;
  const phoneDigits = (s) => String(s || "").replace(/\D/g, "").slice(-10);
  const phoneMatch = phoneDigits(order.customer?.phone) && phoneDigits(order.customer?.phone) === phoneDigits(contact);

  if (!emailMatch && !phoneMatch && req.user?.role !== "admin") {
    throw new ApiError(403, "Verification contact does not match this order.");
  }

  res.json({ order });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    $or: [{ userId: req.user._id }, { "customer.email": req.user.email }],
  })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ orders });
});

import { z } from "zod";
import { env, hasRazorpay } from "../config/env.js";
import { Order } from "../models/Order.js";
import { ensureSettings } from "./settingsController.js";
import { generateOrderNumber, createOrderSchema } from "./orderController.js";
import { calculateOrderTotals } from "../services/pricingService.js";
import { recordCouponUsage, reserveStockForOrder } from "../services/inventoryService.js";
import {
  createRazorpayOrder,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../services/razorpayService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const razorpayOrderSchema = createOrderSchema;

export const razorpayVerifySchema = z.object({
  orderNumber: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export const getPaymentConfig = asyncHandler(async (_req, res) => {
  res.json({
    razorpayEnabled: hasRazorpay(),
    keyId: hasRazorpay() ? env.razorpay.keyId : null,
    codEnabled: true,
    currency: "INR",
  });
});

export const createRazorpayCheckoutOrder = asyncHandler(async (req, res) => {
  if (!hasRazorpay()) {
    throw new ApiError(
      503,
      "Razorpay is not configured yet. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env or use Cash on Delivery.",
      null,
      "RAZORPAY_NOT_CONFIGURED"
    );
  }

  const settings = await ensureSettings();
  const quote = await calculateOrderTotals({
    items: req.body.items,
    couponCode: req.body.couponCode,
    settings,
  });

  const orderNumber = generateOrderNumber();
  const rpOrder = await createRazorpayOrder({
    amountInRupees: quote.totalAmount,
    receipt: orderNumber,
    notes: { orderNumber, email: req.body.customer.email },
  });

  await Order.create({
    orderNumber,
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
    paymentMethod: "razorpay",
    paymentStatus: "pending",
    orderStatus: "pending",
    stockDeducted: false,
    razorpay: { orderId: rpOrder.id },
    notes: req.body.notes || "",
    statusHistory: [{ status: "pending", note: "Awaiting Razorpay payment verification.", at: new Date() }],
  });

  res.status(201).json({
    orderNumber,
    razorpayOrderId: rpOrder.id,
    amount: rpOrder.amount,
    currency: rpOrder.currency,
    keyId: env.razorpay.keyId,
  });
});

async function finalizePaidOrder(order, paymentId, signature = "") {
  if (!order.stockDeducted) {
    await reserveStockForOrder(order.items);
    order.stockDeducted = true;
    await recordCouponUsage(order.couponCode);
  }
  if (order.paymentStatus !== "paid") {
    order.paymentStatus = "paid";
    order.orderStatus = "confirmed";
    order.razorpay.paymentId = paymentId;
    if (signature) order.razorpay.signature = signature;
    order.statusHistory.push({
      status: "confirmed",
      note: `Online payment verified (${paymentId}).`,
      at: new Date(),
    });
    await order.save();
  }
}

export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const order = await Order.findOne({ orderNumber });
  if (!order) throw new ApiError(404, "Order not found.");

  if (order.razorpay?.orderId !== razorpay_order_id) {
    throw new ApiError(400, "Razorpay order ID mismatch.");
  }

  const valid = verifyRazorpayPaymentSignature({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });

  if (!valid) {
    order.paymentStatus = "failed";
    order.statusHistory.push({ status: "failed", note: "Payment signature verification failed.", at: new Date() });
    await order.save();
    throw new ApiError(400, "Payment verification failed.");
  }

  await finalizePaidOrder(order, razorpay_payment_id, razorpay_signature);
  res.json({ verified: true, order });
});

export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.get("x-razorpay-signature");
  if (!verifyRazorpayWebhookSignature(req.body, signature)) {
    throw new ApiError(400, "Invalid webhook signature.");
  }

  const event = JSON.parse(req.body.toString("utf8"));
  const entity = event?.payload?.payment?.entity;

  if (event?.event === "payment.captured" && entity?.order_id) {
    const order = await Order.findOne({ "razorpay.orderId": entity.order_id });
    if (order) await finalizePaidOrder(order, entity.id);
  } else if (event?.event === "payment.failed" && entity?.order_id) {
    const order = await Order.findOne({ "razorpay.orderId": entity.order_id });
    if (order && order.paymentStatus !== "paid") {
      order.paymentStatus = "failed";
      order.statusHistory.push({ status: "failed", note: "Payment failed via webhook.", at: new Date() });
      await order.save();
    }
  }

  res.json({ received: true });
});

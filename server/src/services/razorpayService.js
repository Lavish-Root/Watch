import crypto from "node:crypto";
import Razorpay from "razorpay";
import { env, hasRazorpay } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

function getClient() {
  if (!hasRazorpay()) {
    throw new ApiError(
      503,
      "Razorpay credentials are not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.",
      null,
      "RAZORPAY_NOT_CONFIGURED"
    );
  }
  return new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
}

export async function createRazorpayOrder({ amountInRupees, receipt, notes = {} }) {
  const client = getClient();
  const order = await client.orders.create({
    amount: Math.round(amountInRupees * 100),
    currency: "INR",
    receipt,
    notes,
  });
  return order;
}

export function verifyRazorpayPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!hasRazorpay()) return false;
  const expected = crypto
    .createHmac("sha256", env.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(razorpaySignature || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(rawBodyBuffer, signature) {
  if (!env.razorpay.webhookSecret) return false;
  const expected = crypto
    .createHmac("sha256", env.razorpay.webhookSecret)
    .update(rawBodyBuffer)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

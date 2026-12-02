import { Product } from "../models/Product.js";
import { Coupon } from "../models/Coupon.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Atomically deducts stock for all line items in an order.
 * Rolls back any already-decremented items if a later item lacks stock.
 */
export async function reserveStockForOrder(lineItems) {
  const deducted = [];
  try {
    for (const item of lineItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new ApiError(409, `${item.name} does not have enough stock remaining.`);
      }
      if (item.variantName) {
        await Product.updateOne(
          { _id: item.productId, "variants.name": item.variantName, "variants.stock": { $gte: item.quantity } },
          { $inc: { "variants.$.stock": -item.quantity } }
        );
      }
      deducted.push(item);
    }
  } catch (err) {
    for (const prev of deducted) {
      await Product.updateOne({ _id: prev.productId }, { $inc: { stock: prev.quantity } }).catch(() => {});
      if (prev.variantName) {
        await Product.updateOne(
          { _id: prev.productId, "variants.name": prev.variantName },
          { $inc: { "variants.$.stock": prev.quantity } }
        ).catch(() => {});
      }
    }
    throw err;
  }
}

export async function recordCouponUsage(couponCode) {
  if (!couponCode) return;
  await Coupon.updateOne({ code: couponCode }, { $inc: { usedCount: 1 } }).catch(() => {});
}

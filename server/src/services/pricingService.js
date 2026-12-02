import { Product } from "../models/Product.js";
import { Coupon } from "../models/Coupon.js";
import { ApiError } from "../utils/ApiError.js";

export function computeProductPricing({ originalPrice, sellingPrice, discountPercent }) {
  let orig = Number(originalPrice);
  let sell = Number(sellingPrice);
  let disc = discountPercent !== undefined && discountPercent !== "" ? Number(discountPercent) : undefined;

  if (Number.isNaN(orig) || orig < 0) orig = 0;

  if ((Number.isNaN(sell) || sell <= 0) && orig > 0 && disc !== undefined && !Number.isNaN(disc)) {
    if (disc < 0 || disc >= 100) throw new ApiError(400, "Discount percentage must be between 0 and 99.");
    sell = Math.round(orig * (1 - disc / 100));
  }

  if (Number.isNaN(sell) || sell <= 0) {
    throw new ApiError(400, "Selling price must be greater than 0.");
  }

  if (orig === 0) orig = sell;
  if (orig < sell) {
    throw new ApiError(400, "Original price cannot be lower than the selling price.");
  }

  const computedDiscount = orig > sell ? Math.round(((orig - sell) / orig) * 100) : 0;

  return {
    originalPrice: Math.round(orig),
    sellingPrice: Math.round(sell),
    discountPercent: computedDiscount,
  };
}

export async function validateCouponForSubtotal(code, subtotal) {
  if (!code || !String(code).trim()) return { coupon: null, couponDiscount: 0 };

  const clean = String(code).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: clean, isActive: true });
  if (!coupon) throw new ApiError(400, `Coupon "${clean}" is invalid or inactive.`);
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    throw new ApiError(400, `Coupon "${clean}" has expired.`);
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, `Coupon "${clean}" usage limit reached.`);
  }
  if (subtotal < coupon.minOrderAmount) {
    throw new ApiError(
      400,
      `Coupon "${clean}" requires a minimum order of ₹${coupon.minOrderAmount.toLocaleString("en-IN")}.`
    );
  }

  let discount =
    coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : Math.round(coupon.value);
  if (coupon.maxDiscount > 0) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.max(0, Math.min(discount, subtotal));

  return { coupon, couponDiscount: discount };
}

export async function calculateOrderTotals({ items, couponCode, settings }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, "Your bag is empty.");
  }

  const productIds = [...new Set(items.map((i) => String(i.productId)))];
  const products = await Product.find({ _id: { $in: productIds }, isActive: true });
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lineItems = [];
  let subtotal = 0;
  let productSavings = 0;

  for (const reqItem of items) {
    const qty = Math.floor(Number(reqItem.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 20) {
      throw new ApiError(400, "Invalid item quantity (1–20 allowed).");
    }
    const product = byId.get(String(reqItem.productId));
    if (!product) {
      throw new ApiError(404, "One or more selected watches are no longer available.");
    }

    let unitPrice = product.sellingPrice;
    let availableStock = product.stock;
    let variantName = "";

    if (reqItem.variantName && product.variants?.length) {
      const variant = product.variants.find(
        (v) => v.name.toLowerCase() === String(reqItem.variantName).trim().toLowerCase()
      );
      if (!variant) {
        throw new ApiError(400, `Variant "${reqItem.variantName}" does not exist on ${product.name}.`);
      }
      variantName = variant.name;
      unitPrice = Math.max(1, product.sellingPrice + (variant.priceDelta || 0));
      availableStock = Math.min(product.stock, variant.stock);
    }

    if (availableStock < qty) {
      throw new ApiError(
        409,
        availableStock <= 0
          ? `${product.name} is currently out of stock.`
          : `Only ${availableStock} unit(s) of ${product.name} left in stock.`
      );
    }

    const orig = Math.max(unitPrice, product.originalPrice || unitPrice);
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    productSavings += (orig - unitPrice) * qty;

    const primaryImg = product.images?.find((im) => im.isPrimary) || product.images?.[0];
    lineItems.push({
      productId: product._id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      image: primaryImg?.url || "",
      variantName,
      quantity: qty,
      unitPrice,
      originalPrice: orig,
      lineTotal,
    });
  }

  const { coupon, couponDiscount } = await validateCouponForSubtotal(couponCode, subtotal);
  const discountedSubtotal = Math.max(0, subtotal - couponDiscount);
  const threshold = settings?.freeShippingThreshold ?? 5000;
  const baseShipping = settings?.shippingFee ?? 250;
  const shippingFee = discountedSubtotal >= threshold || discountedSubtotal === 0 ? 0 : baseShipping;
  const totalAmount = discountedSubtotal + shippingFee;

  return {
    lineItems,
    coupon,
    couponCode: coupon ? coupon.code : "",
    subtotal,
    productSavings,
    couponDiscount,
    shippingFee,
    totalAmount,
  };
}

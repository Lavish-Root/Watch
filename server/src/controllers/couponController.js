import { z } from "zod";
import { validateCouponForSubtotal } from "../services/pricingService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1, "Enter a coupon code."),
  subtotal: z.number().nonnegative(),
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body;
  const { coupon, couponDiscount } = await validateCouponForSubtotal(code, subtotal);
  res.json({
    valid: true,
    code: coupon.code,
    type: coupon.type,
    value: coupon.value,
    discountAmount: couponDiscount,
    description: coupon.description,
  });
});

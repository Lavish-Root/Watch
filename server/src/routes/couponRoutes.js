import { Router } from "express";
import { validateCoupon, validateCouponSchema } from "../controllers/couponController.js";
import { publicWriteLimiter } from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();
router.post("/validate", publicWriteLimiter, validateBody(validateCouponSchema), validateCoupon);

export default router;

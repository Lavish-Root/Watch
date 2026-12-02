import { Router } from "express";
import {
  createRazorpayCheckoutOrder,
  getPaymentConfig,
  razorpayOrderSchema,
  razorpayVerifySchema,
  verifyRazorpayPayment,
} from "../controllers/paymentController.js";
import { optionalAuth } from "../middleware/auth.js";
import { orderLimiter } from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

router.get("/config", getPaymentConfig);
router.post("/razorpay/order", orderLimiter, optionalAuth, validateBody(razorpayOrderSchema), createRazorpayCheckoutOrder);
router.post("/razorpay/verify", orderLimiter, validateBody(razorpayVerifySchema), verifyRazorpayPayment);

export default router;

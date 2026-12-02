import { Router } from "express";
import {
  createCodOrder,
  createOrderSchema,
  getMyOrders,
  previewQuote,
  quoteSchema,
  trackOrder,
} from "../controllers/orderController.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { orderLimiter } from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

router.post("/quote", validateBody(quoteSchema), previewQuote);
router.post("/", orderLimiter, optionalAuth, validateBody(createOrderSchema), createCodOrder);
router.get("/track", optionalAuth, trackOrder);
router.get("/my", requireAuth, getMyOrders);

export default router;

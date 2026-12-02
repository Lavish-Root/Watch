import { Router } from "express";
import {
  getCsrf,
  login,
  loginSchema,
  logout,
  me,
  register,
  registerSchema,
  toggleWishlist,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

router.get("/csrf", getCsrf);
router.post("/register", authLimiter, validateBody(registerSchema), register);
router.post("/login", authLimiter, validateBody(loginSchema), login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);
router.post("/wishlist/:productId", requireAuth, toggleWishlist);

export default router;

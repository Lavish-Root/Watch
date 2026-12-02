import { Router } from "express";
import {
  adminCategorySchema,
  adminCouponSchema,
  adminCreateCategory,
  adminCreateCoupon,
  adminCreateProduct,
  adminDeleteCategory,
  adminDeleteCoupon,
  adminDeleteImage,
  adminDeleteProduct,
  adminListCategories,
  adminListCoupons,
  adminListOrders,
  adminListProducts,
  adminListSubscribers,
  adminOrderStatusSchema,
  adminProductSchema,
  adminUpdateCategory,
  adminUpdateCoupon,
  adminUpdateOrderStatus,
  adminUpdateProduct,
  adminUpdateSettings,
  adminUploadImages,
  getDashboardStats,
} from "../controllers/adminController.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { uploadMiddleware } from "../middleware/upload.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

router.use(requireAuth, requireAdmin);

router.get("/dashboard", getDashboardStats);

router.get("/products", adminListProducts);
router.post("/products", validateBody(adminProductSchema), adminCreateProduct);
router.put("/products/:id", validateBody(adminProductSchema), adminUpdateProduct);
router.delete("/products/:id", adminDeleteProduct);

router.post("/upload", uploadMiddleware.array("images", 8), adminUploadImages);
router.delete("/upload", adminDeleteImage);

router.get("/orders", adminListOrders);
router.patch("/orders/:id", validateBody(adminOrderStatusSchema), adminUpdateOrderStatus);

router.get("/categories", adminListCategories);
router.post("/categories", validateBody(adminCategorySchema), adminCreateCategory);
router.put("/categories/:id", validateBody(adminCategorySchema), adminUpdateCategory);
router.delete("/categories/:id", adminDeleteCategory);

router.get("/coupons", adminListCoupons);
router.post("/coupons", validateBody(adminCouponSchema), adminCreateCoupon);
router.put("/coupons/:id", validateBody(adminCouponSchema), adminUpdateCoupon);
router.delete("/coupons/:id", adminDeleteCoupon);

router.put("/settings", adminUpdateSettings);
router.get("/subscribers", adminListSubscribers);

export default router;

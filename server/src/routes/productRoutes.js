import { Router } from "express";
import { getProductBySlug, listProducts, searchAutocomplete } from "../controllers/productController.js";

const router = Router();

router.get("/", listProducts);
router.get("/autocomplete", searchAutocomplete);
router.get("/:slug", getProductBySlug);

export default router;

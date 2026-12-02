import { Router } from "express";
import { subscribe, subscribeSchema } from "../controllers/newsletterController.js";
import { publicWriteLimiter } from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();
router.post("/", publicWriteLimiter, validateBody(subscribeSchema), subscribe);

export default router;

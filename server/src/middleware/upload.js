import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 8,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(new ApiError(400, "Only JPG, PNG, WebP, and AVIF images are permitted."));
    }
    cb(null, true);
  },
});

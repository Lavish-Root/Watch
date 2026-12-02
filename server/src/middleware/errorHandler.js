import multer from "multer";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let code = err.code || undefined;
  let details = err.details || undefined;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "Image exceeds 5 MB upload limit." : err.message;
  } else if (err?.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    message = `An entry with this ${field} already exists.`;
    code = "DUPLICATE_KEY";
  } else if (err?.name === "CastError") {
    statusCode = 400;
    message = "Invalid identifier format.";
  } else if (err?.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors || {})[0]?.message || "Database validation failed.";
  }

  const payload = { error: message };
  if (code) payload.code = code;
  if (details) payload.details = details;
  if (!env.isProd && statusCode >= 500 && err.stack) payload.stack = err.stack;

  res.status(statusCode).json(payload);
}

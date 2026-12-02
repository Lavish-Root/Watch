import crypto from "node:crypto";
import { ApiError } from "../utils/ApiError.js";
import { getCookieSecurity } from "./auth.js";

const CSRF_COOKIE = "ms_csrf";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function issueCsrfToken(req, res) {
  const existing = req.cookies?.[CSRF_COOKIE];
  const token = existing && existing.length >= 32 ? existing : crypto.randomBytes(32).toString("hex");
  const { sameSite, secure } = getCookieSecurity();
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false,
    sameSite,
    secure,
    path: "/",
    maxAge: 24 * 60 * 60 * 1000,
  });
  return token;
}

export function verifyCsrf(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (req.originalUrl.startsWith("/api/payments/razorpay/webhook")) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.get("x-csrf-token");

  if (!cookieToken || !headerToken) {
    return next(new ApiError(403, "Missing CSRF verification token.", null, "CSRF_MISSING"));
  }

  const a = Buffer.from(String(cookieToken));
  const b = Buffer.from(String(headerToken));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(new ApiError(403, "Invalid CSRF verification token.", null, "CSRF_INVALID"));
  }

  next();
}

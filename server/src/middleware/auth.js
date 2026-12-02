import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

const COOKIE_NAME = "ms_token";

export function getCookieSecurity() {
  const crossOriginHttps = env.isProd && env.clientOrigin.toLowerCase().includes("https://");
  return {
    sameSite: crossOriginHttps ? "none" : "lax",
    secure: env.isProd || crossOriginHttps,
  };
}

function getJwtSecret() {
  if (!env.jwtSecret) {
    throw new ApiError(500, "Server authentication secret is not configured (JWT_SECRET).");
  }
  return env.jwtSecret;
}

export function signAuthToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, getJwtSecret(), {
    expiresIn: env.jwtExpiresIn,
  });
}

export function setAuthCookie(res, token) {
  const { sameSite, secure } = getCookieSecurity();
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite,
    secure,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res) {
  const { sameSite, secure } = getCookieSecurity();
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite,
    secure,
    path: "/",
  });
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token || !env.jwtSecret) return next();
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).select("-passwordHash");
    if (user) req.user = user;
  } catch {
    // Ignore expired or invalid optional session cookies
  }
  next();
}

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) return next(new ApiError(401, "Authentication required."));
    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub).select("-passwordHash");
    if (!user) return next(new ApiError(401, "Session is no longer valid."));
    req.user = user;
    next();
  } catch {
    next(new ApiError(401, "Invalid or expired session."));
  }
}

export function requireAdmin(req, _res, next) {
  if (!req.user) return next(new ApiError(401, "Authentication required."));
  if (req.user.role !== "admin") return next(new ApiError(403, "Administrator privileges required."));
  next();
}

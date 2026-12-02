import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "../models/User.js";
import { Product } from "../models/Product.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { clearAuthCookie, setAuthCookie, signAuthToken } from "../middleware/auth.js";
import { issueCsrfToken } from "../middleware/csrf.js";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
  phone: z.string().trim().max(24).optional().default(""),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

function sanitizeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || "",
    wishlist: (user.wishlist || []).map((w) => (w?._id ? String(w._id) : String(w))),
  };
}

export const getCsrf = asyncHandler(async (req, res) => {
  const csrfToken = issueCsrfToken(req, res);
  res.json({ csrfToken });
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  const exists = await User.findOne({ email });
  if (exists) throw new ApiError(409, "An account with this email already exists.");

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    passwordHash,
    phone,
    role: "customer",
    lastLoginAt: new Date(),
  });

  const token = signAuthToken(user);
  setAuthCookie(res, token);
  issueCsrfToken(req, res);

  res.status(201).json({ user: sanitizeUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) throw new ApiError(401, "Invalid email or password.");

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new ApiError(401, "Invalid email or password.");

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAuthToken(user);
  setAuthCookie(res, token);
  issueCsrfToken(req, res);

  res.json({ user: sanitizeUser(user) });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw new ApiError(404, "Product not found.");

  const user = await User.findById(req.user._id);
  const pid = String(product._id);
  const exists = user.wishlist.some((id) => String(id) === pid);
  if (exists) {
    user.wishlist = user.wishlist.filter((id) => String(id) !== pid);
  } else {
    user.wishlist.push(product._id);
  }
  await user.save();

  res.json({
    saved: !exists,
    wishlist: user.wishlist.map(String),
  });
});

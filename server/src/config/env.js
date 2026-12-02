import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../../.env") });

const isProd = process.env.NODE_ENV === "production";

if (!process.env.JWT_SECRET && isProd) {
  throw new Error("JWT_SECRET must be set in production.");
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProd,
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/ms_watches",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  siteUrl: (process.env.SITE_URL || "http://localhost:5173").replace(/\/+$/, ""),
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || "",
    keySecret: process.env.RAZORPAY_KEY_SECRET || "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  },
};

export const hasCloudinary = () =>
  Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);

export const hasRazorpay = () =>
  Boolean(env.razorpay.keyId && env.razorpay.keySecret);

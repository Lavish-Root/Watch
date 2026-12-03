import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import app from "../src/app.js";
import { Product } from "../src/models/Product.js";
import { Order } from "../src/models/Order.js";
import { Coupon } from "../src/models/Coupon.js";
import { NewsletterSubscriber } from "../src/models/NewsletterSubscriber.js";

const here = path.dirname(fileURLToPath(import.meta.url));

class CookieJar {
  constructor() {
    this.map = new Map();
  }
  ingest(res) {
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const raw of setCookies) {
      const pair = raw.split(";")[0];
      const idx = pair.indexOf("=");
      if (idx > 0) {
        const k = pair.slice(0, idx).trim();
        const v = pair.slice(idx + 1).trim();
        if (!v) this.map.delete(k);
        else this.map.set(k, v);
      }
    }
  }
  header() {
    return [...this.map.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  get(name) {
    return this.map.get(name) || "";
  }
}

async function req(baseUrl, jar, method, urlPath, body = null, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  const cookieStr = jar.header();
  if (cookieStr) headers.Cookie = cookieStr;
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrf = jar.get("ms_csrf");
    if (csrf && !headers["X-CSRF-Token"]) headers["X-CSRF-Token"] = csrf;
  }
  let payload = body;
  if (body && !(body instanceof FormData) && typeof body !== "string") {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${urlPath}`, { method, headers, body: payload });
  jar.ingest(res);
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data, headers: res.headers };
}

async function run() {
  await connectDB();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const jar = new CookieJar();

  let createdProductId = null;
  let createdOrderNo = null;
  const testEmail = `verify-${Date.now()}@mswatches.in`;

  try {
    // 1. Health & Public Catalog
    const health = await req(baseUrl, jar, "GET", "/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.brand, "Minutes2Style");

    const catalog = await req(baseUrl, jar, "GET", "/api/products?limit=20");
    assert.equal(catalog.status, 200);
    assert.ok(catalog.data.products.length >= 7, "Expected seeded watches");

    const auto = await req(baseUrl, jar, "GET", "/api/products/autocomplete?q=Calibre");
    assert.equal(auto.status, 200);
    assert.ok(auto.data.results.some((r) => r.name.includes("Calibre")));

    const detail = await req(baseUrl, jar, "GET", "/api/products/calibre-ouvert-rose-gold");
    assert.equal(detail.status, 200);
    assert.equal(detail.data.product.brand, "Minutes2Style");

    // 2. SEO & Payment Config
    const robots = await req(baseUrl, jar, "GET", "/robots.txt");
    assert.equal(robots.status, 200);
    assert.ok(robots.data.includes("Sitemap:"));

    const sitemap = await req(baseUrl, jar, "GET", "/sitemap.xml");
    assert.equal(sitemap.status, 200);
    assert.ok(sitemap.data.includes("/products/calibre-ouvert-rose-gold"));

    const payCfg = await req(baseUrl, jar, "GET", "/api/payments/config");
    assert.equal(payCfg.status, 200);
    assert.equal(payCfg.data.codEnabled, true);
    assert.equal(payCfg.data.currency, "INR");

    // 3. CSRF Protection check
    const csrfRes = await req(baseUrl, jar, "GET", "/api/auth/csrf");
    assert.equal(csrfRes.status, 200);
    assert.ok(csrfRes.data.csrfToken);

    const noCsrf = await fetch(`${baseUrl}/api/newsletter`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail }),
    });
    assert.equal(noCsrf.status, 403, "Mutating route without CSRF must fail with 403");

    // 4. Newsletter subscription with CSRF
    const newsRes = await req(baseUrl, jar, "POST", "/api/newsletter", { email: testEmail });
    assert.equal(newsRes.status, 201);

    // 5. Admin Authentication & Protected Route Check
    const unauthAdmin = await req(baseUrl, jar, "GET", "/api/admin/dashboard");
    assert.equal(unauthAdmin.status, 401);

    const adminEmail = process.env.ADMIN_SEED_EMAIL;
    const adminPassword = process.env.ADMIN_SEED_PASSWORD;
    assert.ok(adminEmail && adminPassword, "ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be configured in server/.env");

    const loginRes = await req(baseUrl, jar, "POST", "/api/auth/login", {
      email: adminEmail,
      password: adminPassword,
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.user.role, "admin");

    const dashRes = await req(baseUrl, jar, "GET", "/api/admin/dashboard");
    assert.equal(dashRes.status, 200);
    assert.ok(dashRes.data.stats.totalProducts >= 7);

    // 6. Image Upload (Sharp WebP) & Product Create + Auto Discount Math
    const sampleImg = fs.readFileSync(
      path.resolve(here, "../../client/public/assets/img/w1_top-512.webp")
    );
    const fd = new FormData();
    fd.append("images", new Blob([sampleImg], { type: "image/webp" }), "test-watch.webp");
    const upRes = await req(baseUrl, jar, "POST", "/api/admin/upload?folder=products", fd);
    assert.equal(upRes.status, 201);
    assert.equal(upRes.data.images.length, 1);
    const uploadedImg = upRes.data.images[0];

    const prodCreate = await req(baseUrl, jar, "POST", "/api/admin/products", {
      name: "Test Verification Edition",
      gender: "mens",
      originalPrice: 10000,
      sellingPrice: 7500,
      stock: 4,
      tagline: "Verification Edition",
      description: "Automated integration test timepiece.",
      images: [{ url: uploadedImg.url, publicId: uploadedImg.publicId, alt: "Test", isPrimary: true }],
      isNewArrival: true,
    });
    assert.equal(prodCreate.status, 201);
    createdProductId = prodCreate.data.product._id;
    assert.equal(prodCreate.data.product.discountPercent, 25);

    // 7. Coupon & COD Order Creation + Atomic Stock Decrement + Tracking
    const couponCheck = await req(baseUrl, jar, "POST", "/api/coupons/validate", {
      code: "MS10",
      subtotal: 15000,
    });
    assert.equal(couponCheck.status, 200);
    assert.equal(couponCheck.data.discountAmount, 1500);

    const orderRes = await req(baseUrl, jar, "POST", "/api/orders", {
      items: [{ productId: createdProductId, quantity: 2 }],
      couponCode: "MS10",
      customer: { name: "Test Collector", email: testEmail, phone: "9876543210" },
      shippingAddress: {
        line1: "100 Heritage Arcade",
        city: "Mumbai",
        state: "Maharashtra",
        postalCode: "400001",
      },
    });
    assert.equal(orderRes.status, 201);
    createdOrderNo = orderRes.data.order.orderNumber;
    assert.equal(orderRes.data.order.subtotal, 15000);
    assert.equal(orderRes.data.order.couponDiscount, 1500);
    assert.equal(orderRes.data.order.shippingFee, 0);
    assert.equal(orderRes.data.order.totalAmount, 13500);

    const afterProduct = await Product.findById(createdProductId).lean();
    assert.equal(afterProduct.stock, 2, "Stock should decrement from 4 to 2");

    const trackRes = await req(
      baseUrl,
      new CookieJar(),
      "GET",
      `/api/orders/track?orderNumber=${createdOrderNo}&contact=${encodeURIComponent(testEmail)}`
    );
    assert.equal(trackRes.status, 200);
    assert.equal(trackRes.data.order.orderStatus, "confirmed");

    // 8. Admin Delete Test Product (also cleans uploaded image)
    const delRes = await req(baseUrl, jar, "DELETE", `/api/admin/products/${createdProductId}`);
    assert.equal(delRes.status, 200);
    createdProductId = null;

    console.log("ALL 8 INTEGRATION SUITES PASSED");
  } finally {
    if (createdProductId) await Product.findByIdAndDelete(createdProductId).catch(() => {});
    if (createdOrderNo) {
      await Order.deleteOne({ orderNumber: createdOrderNo }).catch(() => {});
      await Coupon.updateOne({ code: "MS10", usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }).catch(() => {});
    }
    await NewsletterSubscriber.deleteOne({ email: testEmail }).catch(() => {});
    server.close();
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("VERIFICATION FAILED:", err);
  process.exit(1);
});

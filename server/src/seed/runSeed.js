import bcrypt from "bcryptjs";
import { connectDB } from "../config/db.js";
import { Category } from "../models/Category.js";
import { Coupon } from "../models/Coupon.js";
import { Product } from "../models/Product.js";
import { SiteSettings } from "../models/SiteSettings.js";
import { User } from "../models/User.js";
import { seedCategories, seedCoupons, seedProducts, seedSettings } from "./seedData.js";

async function seed() {
  await connectDB();

  for (const cat of seedCategories) {
    await Category.findOneAndUpdate({ slug: cat.slug }, { $set: cat }, { upsert: true, new: true });
  }
  console.log(`Seeded ${seedCategories.length} categories.`);

  for (const prod of seedProducts) {
    await Product.findOneAndUpdate({ slug: prod.slug }, { $setOnInsert: prod }, { upsert: true, new: true });
  }
  console.log(`Ensured ${seedProducts.length} catalog timepieces.`);

  for (const coup of seedCoupons) {
    await Coupon.findOneAndUpdate({ code: coup.code }, { $setOnInsert: coup }, { upsert: true, new: true });
  }
  console.log(`Ensured ${seedCoupons.length} promo coupons.`);

  await SiteSettings.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: seedSettings },
    { upsert: true, new: true }
  );
  console.log("Ensured boutique SiteSettings.");

  const adminEmail = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD;
  const adminName = process.env.ADMIN_SEED_NAME?.trim() || "Minutes2Style Admin";

  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await User.findOneAndUpdate(
      { email: adminEmail },
      { $set: { name: adminName, email: adminEmail, passwordHash, role: "admin" } },
      { upsert: true, new: true }
    );
    console.log(`Configured admin user (${adminEmail}) from environment.`);
  } else {
    console.warn(
      "Skipping admin user creation: set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in server/.env to seed an admin account."
    );
  }

  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

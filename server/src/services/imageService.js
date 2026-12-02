import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { cloudinary } from "../config/cloudinary.js";
import { hasCloudinary } from "../config/env.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(here, "../../uploads");

async function ensureUploadsDir() {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

export async function optimizeAndStoreImage(buffer, folder = "products") {
  const optimizedBuffer = await sharp(buffer)
    .rotate()
    .resize({ width: 1400, withoutEnlargement: true })
    .webp({ quality: 84, effort: 5 })
    .toBuffer();

  if (hasCloudinary()) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `ms-watches/${folder}`,
          format: "webp",
          resource_type: "image",
        },
        (err, res) => {
          if (err) reject(err);
          else resolve(res);
        }
      );
      stream.end(optimizedBuffer);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      provider: "cloudinary",
    };
  }

  await ensureUploadsDir();
  const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.webp`;
  const target = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(target, optimizedBuffer);

  return {
    url: `/uploads/${filename}`,
    publicId: `local:${filename}`,
    provider: "local",
  };
}

export async function deleteStoredImage(publicId) {
  if (!publicId) return;
  if (publicId.startsWith("local:")) {
    const safeName = path.basename(publicId.slice("local:".length));
    const target = path.join(UPLOADS_DIR, safeName);
    await fs.unlink(target).catch(() => {});
    return;
  }
  if (hasCloudinary()) {
    await cloudinary.uploader.destroy(publicId).catch(() => {});
  }
}

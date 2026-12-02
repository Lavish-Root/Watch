import { SiteSettings } from "../models/SiteSettings.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export async function ensureSettings() {
  let settings = await SiteSettings.findOne({ key: "default" }).lean();
  if (!settings) {
    settings = (await SiteSettings.create({ key: "default" })).toObject();
  }
  return settings;
}

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await ensureSettings();
  res.json({ settings });
});

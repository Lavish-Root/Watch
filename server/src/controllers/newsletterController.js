import { z } from "zod";
import { NewsletterSubscriber } from "../models/NewsletterSubscriber.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const subscribeSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  source: z.string().trim().max(40).optional().default("footer"),
});

export const subscribe = asyncHandler(async (req, res) => {
  const { email, source } = req.body;
  await NewsletterSubscriber.findOneAndUpdate(
    { email },
    { $setOnInsert: { email, source } },
    { upsert: true, new: true }
  );
  res.status(201).json({
    subscribed: true,
    message: "You are on the Minutes2Style private release list.",
  });
});

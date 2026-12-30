import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const createReviewSchema = z.strictObject({
  orderId: objectId,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(500),
});

export const sellerParamSchema = z.object({ sellerId: objectId });

export const listReviewsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
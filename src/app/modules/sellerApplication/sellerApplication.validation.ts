import { z } from "zod";

export const applySchema = z.strictObject({
  businessName: z.string().trim().min(2).max(80),
  businessDescription: z.string().trim().min(10).max(500),
});

export const reviewSchema = z.strictObject({ status: z.enum(["approved", "rejected"]) });

export const listSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type ApplyInput = z.infer<typeof applySchema>;
export type ListQuery = z.infer<typeof listSchema>;
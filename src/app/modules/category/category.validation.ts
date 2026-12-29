import { z } from "zod";

export const createCategorySchema = z.strictObject({
  name: z.string().trim().min(2).max(50),
  description: z.string().trim().min(10).max(300),
  image: z.url("Enter a valid image URL"),
  isActive: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Provide at least one field");

export type CategoryInput = z.infer<typeof createCategorySchema>;
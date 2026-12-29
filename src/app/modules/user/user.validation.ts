import { z } from "zod";

export const updateProfileSchema = z
  .strictObject({
    name: z.string().trim().min(2).max(60),
    profileImage: z.url(),
    phone: z.string().trim().regex(/^\+?\d{10,15}$/, "Enter a valid phone number"),
    address: z.string().trim().max(200),
    businessName: z.string().trim().min(2).max(80),
    businessDescription: z.string().trim().max(500),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Provide at least one field");

export const banSchema = z.strictObject({ isBanned: z.boolean() });

export const listUsersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(["admin", "user", "seller"]).optional(),
  sellerStatus: z.enum(["pending", "approved", "rejected"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ListUsersQuery = z.infer<typeof listUsersSchema>;
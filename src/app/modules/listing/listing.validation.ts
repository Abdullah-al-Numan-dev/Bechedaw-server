import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Select a valid category");

const fields = {
  title: z.string().trim().min(5).max(100),
  description: z.string().trim().min(20).max(2000),
  price: z.coerce.number().positive().max(100_000_000),
  categoryId: objectId,
  condition: z.enum(["new", "like-new", "used", "refurbished"]),
  location: z.string().trim().min(2).max(100),
};

export const createListingSchema = z.strictObject(fields);

export const updateListingSchema = z
  .strictObject({
    ...fields,
    // Existing image URLs to keep; a single value arrives as a string
    keepImages: z.union([
      z.literal("").transform((): string[] => []),
      z.url().transform((url) => [url]),
      z.array(z.url()),
    ]),
  })
  .partial();

export const reviewListingSchema = z.strictObject({ status: z.enum(["approved", "rejected"]) });
export const featureSchema = z.strictObject({ isFeatured: z.boolean() });

export const manageListingsSchema = z.preprocess(
  (query) =>
    Object.fromEntries(Object.entries(query as object).filter(([, value]) => value !== "")),
  z.object({
    search: z.string().trim().max(100).optional(),
    category: objectId.optional(),
    sellerId: objectId.optional(),
    status: z.enum(["pending", "approved", "rejected", "sold", "active"]).optional(),
    sort: z.enum(["newest", "price_asc", "price_desc", "popular"]).default("newest"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
);
export const searchListingsSchema = z.preprocess(
  // Ignore empty values such as "?minPrice=" sent by filter forms
  (query) =>
    Object.fromEntries(Object.entries(query as object).filter(([, value]) => value !== "")),
  z
    .object({
      search: z.string().trim().max(100).optional(),
      category: objectId.optional(),
      minPrice: z.coerce.number().min(0).optional(),
      maxPrice: z.coerce.number().min(0).optional(),
      condition: z.enum(["new", "like-new", "used", "refurbished"]).optional(),
      location: z.string().trim().max(100).optional(),
      sort: z.enum(["newest", "price_asc", "price_desc", "popular"]).default("newest"),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(48).default(8),
    })
    .refine(
      ({ minPrice, maxPrice }) =>
        minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
      { message: "Minimum price cannot exceed maximum price", path: ["minPrice"] },
    ),
);

export type SearchQuery = z.infer<typeof searchListingsSchema>;

export type ListingInput = z.infer<typeof createListingSchema>;
export type ListingUpdateInput = z.infer<typeof updateListingSchema>;
export type ManageQuery = z.infer<typeof manageListingsSchema>;
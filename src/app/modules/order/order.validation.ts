import { z } from "zod";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "./order.model.js";

export const checkoutSchema = z.strictObject({
  listingId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid listing"),
  shippingAddress: z.strictObject({
    name: z.string().trim().min(2).max(60),
    phone: z.string().trim().regex(/^\+?\d{10,15}$/, "Enter a valid phone number"),
    address: z.string().trim().min(5).max(200),
    city: z.string().trim().min(2).max(60),
  }),
});

export const listOrdersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  buyerId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  sellerId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersSchema>;
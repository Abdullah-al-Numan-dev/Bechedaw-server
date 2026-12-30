import { model, Schema } from "mongoose";

const listingSchema = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    images: { type: [String], required: true },
    price: { type: Number, required: true, min: 1 },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    condition: { type: String, enum: ["new", "like-new", "used", "refurbished"], required: true },
    location: { type: String, required: true },
    sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "sold", "active"],
      default: "pending",
    },
    isFeatured: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    reservedFor: { type: Schema.Types.ObjectId, ref: "Order", select: false },
    reservedUntil: { type: Date, select: false },
  },
  { timestamps: true },
);

export const Listing = model("Listing", listingSchema);
import { model, Schema } from "mongoose";

const schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    businessName: { type: String, required: true },
    businessDescription: { type: String, required: true },
    nidOrDocument: { type: String, required: true },
    documentFormat: { type: String, required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
  },
  { timestamps: true, collection: "sellerApplications" },
);

// Only one pending application per user
schema.index({ userId: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });

export const SellerApplication = model("SellerApplication", schema);
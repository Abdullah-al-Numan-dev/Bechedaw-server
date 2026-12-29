import { model, Schema } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    emailVerified: { type: Boolean, default: false },
    profileImage: String,
    phone: String,
    address: String,
    role: { type: String, enum: ["admin", "user", "seller"], default: "user" },
    sellerStatus: { type: String, enum: ["pending", "approved", "rejected", null] },
    businessName: String,
    businessDescription: String,
    isBanned: { type: Boolean, default: false },
    wishlist: [{ type: Schema.Types.ObjectId, ref: "Listing" }],
  },
  { timestamps: true, collection: "users" },
);

export const User = model("User", userSchema);
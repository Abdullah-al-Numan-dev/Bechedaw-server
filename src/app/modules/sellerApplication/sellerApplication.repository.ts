import type { ClientSession } from "mongoose";
import { SellerApplication } from "./sellerApplication.model.js";
import type { ApplyInput, ListQuery } from "./sellerApplication.validation.js";

type NewApplication = ApplyInput & {
  userId: string;
  nidOrDocument: string;
  documentFormat: string;
};

export const applicationRepository = {
  create: (data: NewApplication) => SellerApplication.create(data),
  findById: (id: string) =>
    SellerApplication.findById(id).populate("userId", "name email").lean(),
  findLatestByUser: (userId: string) =>
    SellerApplication.findOne({ userId })
      .sort({ createdAt: -1 })
      .select("-nidOrDocument -documentFormat")
      .lean(),
  findMany: async ({ status, page, limit }: ListQuery) => {
    const filter = status ? { status } : {};
    const [items, total] = await Promise.all([
      SellerApplication.find(filter)
        .select("-nidOrDocument -documentFormat")
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      SellerApplication.countDocuments(filter),
    ]);
    return { items, total };
  },
  // Matches only pending applications, so one can't be reviewed twice
  review: (id: string, status: "approved" | "rejected", adminId: string, session: ClientSession) =>
    SellerApplication.findOneAndUpdate(
      { _id: id, status: "pending" },
      { status, reviewedBy: adminId, reviewedAt: new Date() },
      { returnDocument: "after", session },
    ).lean(),
};
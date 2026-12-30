import { Types } from "mongoose";
import { Review } from "./review.model.js";
import type { CreateReviewInput } from "./review.validation.js";

type NewReview = CreateReviewInput & {
  reviewerId: string;
  sellerId: string;
  listingId: string;
};

const find = (filter: { reviewerId?: string; sellerId?: string }) =>
  Review.find(filter)
    .populate("reviewerId", "name profileImage")
    .populate("listingId", "title images")
    .sort({ createdAt: -1 });

export const reviewRepository = {
  create: (data: NewReview) => Review.create(data),
  findByOrder: (orderId: string) => Review.findOne({ orderId }).lean(),
  findByReviewer: (reviewerId: string) => find({ reviewerId }).lean(),
  findBySeller: (sellerId: string) => find({ sellerId }).limit(20).lean(),
  findLatest: () => find({}).where("rating").gte(4).limit(6).lean(),
  deleteById: (id: string) => Review.findByIdAndDelete(id).lean(),

  findMany: async (page: number, limit: number) => {
    const [items, total] = await Promise.all([
      find({})
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Review.countDocuments(),
    ]);
    return { items, total };
  },

  sellerSummary: async (sellerId: string) => {
    const [summary] = await Review.aggregate<{ average: number; count: number }>([
      { $match: { sellerId: new Types.ObjectId(sellerId) } },
      { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
      { $project: { _id: 0, average: { $round: ["$average", 1] }, count: 1 } },
    ]);
    return summary ?? { average: 0, count: 0 };
  },
};
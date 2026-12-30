import { Types, type PipelineStage } from "mongoose";
import { Listing } from "../listing/listing.model.js";
import { Order } from "../order/order.model.js";
import { SellerApplication } from "../sellerApplication/sellerApplication.model.js";
import { User } from "../user/user.model.js";

type Match = PipelineStage.Match["$match"];

const monthOf = (field: string) => ({
  $dateToString: { format: "%Y-%m", date: field, timezone: "Asia/Dhaka" },
});

const lastYear = () => {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  date.setMonth(date.getMonth() - 11);
  return date;
};

// Adds up the amount only for paid orders
const paidAmount = { $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0] } };

const countByStatus = (match: Match): PipelineStage[] => [
  { $match: match },
  { $group: { _id: "$status", count: { $sum: 1 } } },
  { $project: { _id: 0, status: "$_id", count: 1 } },
  { $sort: { status: 1 } },
];

export const analyticsRepository = {
  listingStatus: (sellerId?: string) =>
    Listing.aggregate(
      countByStatus({
        isDeleted: false,
        ...(sellerId && { sellerId: new Types.ObjectId(sellerId) }),
      }),
    ),

  orderTotals: async (match: Match = {}) => {
    const [totals] = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          revenue: paidAmount,
          pendingShipments: { $sum: { $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0] } },
        },
      },
      { $project: { _id: 0 } },
    ]);
    return totals ?? { orders: 0, revenue: 0, pendingShipments: 0 };
  },

  monthlyOrders: (match: Match = {}) =>
    Order.aggregate([
      { $match: { ...match, createdAt: { $gte: lastYear() } } },
      { $group: { _id: monthOf("$createdAt"), orders: { $sum: 1 }, revenue: paidAmount } },
      { $project: { _id: 0, month: "$_id", orders: 1, revenue: 1 } },
      { $sort: { month: 1 } },
    ]),

  monthlyListings: () =>
    Listing.aggregate([
      { $match: { isDeleted: false, createdAt: { $gte: lastYear() } } },
      { $group: { _id: monthOf("$createdAt"), listings: { $sum: 1 } } },
      { $project: { _id: 0, month: "$_id", listings: 1 } },
      { $sort: { month: 1 } },
    ]),

  popularCategories: () =>
    Listing.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: "$categoryId", listings: { $sum: 1 } } },
      { $sort: { listings: -1 } },
      { $limit: 6 },
      { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "category" } },
      { $unwind: "$category" },
      { $project: { _id: 0, name: "$category.name", listings: 1 } },
    ]),

  userCounts: () =>
    User.aggregate([
      { $match: { role: { $ne: "admin" } } },
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          sellers: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$role", "seller"] },
                    { $in: ["$sellerStatus", ["pending", "approved"]] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      { $project: { _id: 0 } },
    ]),

  topSellers: () =>
    User.aggregate([
      { $match: { role: "seller", sellerStatus: "approved" } },
      {
        $lookup: {
          from: "listings",
          localField: "_id",
          foreignField: "sellerId",
          pipeline: [{ $match: { isDeleted: false } }],
          as: "listings",
        },
      },
      { $lookup: { from: "orders", localField: "_id", foreignField: "sellerId", as: "orders" } },
      {
        $project: {
          name: 1,
          businessName: 1,
          totalListings: { $size: "$listings" },
          totalOrders: { $size: "$orders" },
          revenue: {
            $sum: {
              $map: {
                input: "$orders",
                as: "order",
                in: {
                  $cond: [{ $eq: ["$$order.paymentStatus", "paid"] }, "$$order.amount", 0],
                },
              },
            },
          },
        },
      },
      { $sort: { revenue: -1, totalOrders: -1 } },
      { $limit: 5 },
    ]),

  pendingApplications: () => SellerApplication.countDocuments({ status: "pending" }),

  approvalTrends: () =>
    SellerApplication.aggregate([
      { $match: { reviewedAt: { $gte: lastYear() } } },
      {
        $group: {
          _id: monthOf("$reviewedAt"),
          approved: { $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] } },
          rejected: { $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] } },
        },
      },
      { $project: { _id: 0, month: "$_id", approved: 1, rejected: 1 } },
      { $sort: { month: 1 } },
    ]),
};
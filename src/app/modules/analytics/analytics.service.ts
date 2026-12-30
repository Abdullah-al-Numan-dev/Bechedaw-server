import { Types } from "mongoose";
import { orderRepository } from "../order/order.repository.js";
import { reviewRepository } from "../review/review.repository.js";
import { userRepository } from "../user/user.repository.js";
import { analyticsRepository as repo } from "./analytics.repository.js";

const recent = { page: 1, limit: 5 };

export const analyticsService = {
  admin: async () => {
    const [
      users, totals, listingStatus, monthlyOrders, monthlyListings,
      popularCategories, topSellers, pendingApplications, approvalTrends,
    ] = await Promise.all([
      repo.userCounts(),
      repo.orderTotals(),
      repo.listingStatus(),
      repo.monthlyOrders(),
      repo.monthlyListings(),
      repo.popularCategories(),
      repo.topSellers(),
      repo.pendingApplications(),
      repo.approvalTrends(),
    ]);
    return {
      ...(users[0] ?? { totalUsers: 0, sellers: 0 }),
      totalOrders: totals.orders,
      totalRevenue: totals.revenue,
      listingStatus, monthlyOrders, monthlyListings,
      popularCategories, topSellers, pendingApplications, approvalTrends,
    };
  },

  seller: async (sellerId: string) => {
    const match = { sellerId: new Types.ObjectId(sellerId) };
    const [totals, listingStatus, monthly, orders] = await Promise.all([
      repo.orderTotals(match),
      repo.listingStatus(sellerId),
      repo.monthlyOrders(match),
      orderRepository.findMany(recent, { sellerId }),
    ]);
    return { ...totals, listingStatus, monthly, recentOrders: orders.items };
  },

  user: async (userId: string) => {
    const match = { buyerId: new Types.ObjectId(userId) };
    const [totals, user, orders, reviews] = await Promise.all([
      repo.orderTotals(match),
      userRepository.findById(userId),
      orderRepository.findMany(recent, { buyerId: userId }),
      reviewRepository.findByReviewer(userId),
    ]);
    return {
      totalOrders: totals.orders,
      totalSpent: totals.revenue,
      wishlistCount: user?.wishlist?.length ?? 0,
      recentOrders: orders.items,
      recentReviews: reviews.slice(0, 5),
    };
  },
};
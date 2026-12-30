import { AppError } from "../../errors/AppError.js";
import { notificationRepository } from "../notification/notification.repository.js";
import { orderRepository } from "../order/order.repository.js";
import { reviewRepository } from "./review.repository.js";
import type { CreateReviewInput } from "./review.validation.js";

export const reviewService = {
  create: async (reviewerId: string, data: CreateReviewInput) => {
    const order = await orderRepository.findById(data.orderId);
    if (!order || String(order.buyerId) !== reviewerId) {
      throw new AppError(404, "Order not found");
    }
    if (order.status !== "delivered") {
      throw new AppError(409, "You can only review a delivered order");
    }
    if (await reviewRepository.findByOrder(data.orderId)) {
      throw new AppError(409, "You have already reviewed this order");
    }

    const review = await reviewRepository.create({
      ...data,
      reviewerId,
      sellerId: String(order.sellerId),
      listingId: String(order.listingId),
    });

    await notificationRepository.create({
      userId: String(order.sellerId),
      title: "New review",
      message: `You received ${data.rating}/5 for "${order.listingTitle}".`,
    });
    return review;
  },
};
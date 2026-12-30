import mongoose, { Types } from "mongoose";
import { AppError } from "../../errors/AppError.js";
import { listingRepository } from "../listing/listing.repository.js";
import { notificationRepository } from "../notification/notification.repository.js";
import type { AuthUser } from "../user/user.interface.js";
import { orderRepository } from "./order.repository.js";
import type { CheckoutInput, ListOrdersQuery } from "./order.validation.js";

const getForUser = async (id: string, user: AuthUser) => {
  const order = await orderRepository.findById(id);
  const isBuyer = String(order?.buyerId) === user.id;
  const isSeller = String(order?.sellerId) === user.id && user.sellerStatus === "approved";

  if (!order || (!isBuyer && !isSeller && user.role !== "admin")) {
    throw new AppError(404, "Order not found");
  }
  return { order, isBuyer, isSeller };
};

const notify = (userId: unknown, title: string, message: string) =>
  notificationRepository.create({ userId: String(userId), title, message });

export const orderService = {
  checkout: async (buyerId: string, { listingId, shippingAddress }: CheckoutInput) => {
    const listing = await listingRepository.findPublicById(listingId);
    if (!listing) throw new AppError(404, "This item is not available");
    if (String(listing.sellerId) === buyerId) {
      throw new AppError(400, "You cannot buy your own listing");
    }

    const existing = await orderRepository.findPending(buyerId, listingId);
    const orderId = existing?._id ?? new Types.ObjectId();

    await mongoose.connection.transaction(async (session) => {
      const reserved = await listingRepository.reserve(listingId, orderId, session);
      if (!reserved) throw new AppError(409, "Someone else is buying this item right now");

      const amount = reserved.price;
      if (existing) {
        await orderRepository.updateCheckout(orderId, { amount, shippingAddress }, session);
        return;
      }
      await orderRepository.create(
        {
          _id: orderId,
          buyerId,
          sellerId: String(reserved.sellerId),
          listingId,
          listingTitle: reserved.title,
          listingImage: reserved.images[0],
          amount,
          shippingAddress,
        },
        session,
      );
    });

    if (!existing) {
      await notify(listing.sellerId, "New order", `"${listing.title}" has a new order awaiting payment.`);
    }
    return orderRepository.findById(String(orderId));
  },

  list: async (query: ListOrdersQuery, owner?: { buyerId: string } | { sellerId: string }) => {
    const { items, total } = await orderRepository.findMany(query, owner);
    const { page, limit } = query;
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  getOne: async (id: string, user: AuthUser) => {
    await getForUser(id, user);
    return orderRepository.findDetails(id);
  },

  ship: async (id: string, user: AuthUser) => {
    const { order, isSeller } = await getForUser(id, user);
    if (!isSeller) throw new AppError(403, "Only the seller can ship this order");
    if (order.paymentStatus !== "paid") {
      throw new AppError(409, "Only a paid, confirmed order can be shipped");
    }

    const updated = await orderRepository.transition(id, "confirmed", "shipped");
    if (!updated) throw new AppError(409, "Only a paid, confirmed order can be shipped");

    await notify(order.buyerId, "Order shipped", `"${order.listingTitle}" is on its way.`);
    return updated;
  },

  deliver: async (id: string, user: AuthUser) => {
    const { order, isBuyer, isSeller } = await getForUser(id, user);
    if (!isBuyer && !isSeller) throw new AppError(403, "You cannot update this order");

    const updated = await orderRepository.transition(id, "shipped", "delivered");
    if (!updated) throw new AppError(409, "Only a shipped order can be marked as delivered");

    const other = isBuyer ? order.sellerId : order.buyerId;
    await notify(other, "Order delivered", `"${order.listingTitle}" was marked as delivered.`);
    return updated;
  },

  cancel: async (id: string, user: AuthUser) => {
    const { order } = await getForUser(id, user);
    if (order.paymentStatus === "paid") {
      throw new AppError(409, "A paid order needs a refund from an admin");
    }

    await mongoose.connection.transaction(async (session) => {
      const updated = await orderRepository.transition(id, "pending", "cancelled", session);
      if (!updated) throw new AppError(409, "This order can no longer be cancelled");
      await listingRepository.release(order._id, session);
    });

    const others = [order.buyerId, order.sellerId].filter((party) => String(party) !== user.id);
    await Promise.all(
      others.map((party) =>
        notify(party, "Order cancelled", `The order for "${order.listingTitle}" was cancelled.`),
      ),
    );
  },
};
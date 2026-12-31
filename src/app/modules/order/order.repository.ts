import { isValidObjectId, type ClientSession, type Types } from "mongoose";
import { userRepository } from "../user/user.repository.js";
import { Order, type OrderStatus } from "./order.model.js";
import type { CheckoutInput, ListOrdersQuery } from "./order.validation.js";

type NewOrder = CheckoutInput & {
  _id: Types.ObjectId;
  buyerId: string;
  sellerId: string;
  listingTitle: string;
  listingImage?: string;
  amount: number;
};

type Owner = { buyerId: string } | { sellerId: string };

interface OrderFilter {
  buyerId?: string;
  sellerId?: string;
  status?: OrderStatus;
  paymentStatus?: ListOrdersQuery["paymentStatus"];
  createdAt?: { $gte?: Date; $lt?: Date };
  $or?: (
    | { _id: string }
    | { buyerId: { $in: Types.ObjectId[] } }
    | { sellerId: { $in: Types.ObjectId[] } }
  )[];
}

export const orderRepository = {
  create: (data: NewOrder, session: ClientSession) =>
    Order.create([{ ...data, timeline: [{ status: "pending" }] }], { session }),

  findById: (id: string) => Order.findById(id).lean(),
  markPaid: (id: string, session: ClientSession) =>
    Order.findOneAndUpdate(
      { _id: id, status: "pending", paymentStatus: { $ne: "paid" } },
      { status: "confirmed", paymentStatus: "paid", $push: { timeline: { status: "confirmed", at: new Date() } } },
      { returnDocument: "after", session },
    ).lean(),

  markPaymentFailed: (id: string) =>
    Order.updateOne({ _id: id, status: "pending", paymentStatus: { $ne: "paid" } }, { paymentStatus: "failed" }),

  markRefunded: (id: string, session: ClientSession) =>
    Order.updateOne(
      { _id: id },
      { status: "refunded", paymentStatus: "refunded", $push: { timeline: { status: "refunded", at: new Date() } } },
      { session },
    ),

  findDetails: (id: string) =>
    Order.findById(id)
      .populate("buyerId", "name email phone")
      .populate("sellerId", "name businessName phone")
      .populate("listingId", "title images condition location")
      .lean(),

  findPending: (buyerId: string, listingId: string) =>
    Order.findOne({ buyerId, listingId, status: "pending" }).lean(),

  updateCheckout: (
    id: Types.ObjectId,
    data: { amount: number; shippingAddress: CheckoutInput["shippingAddress"] },
    session: ClientSession,
  ) => Order.updateOne({ _id: id }, data, { session }),

  // Changes status only if the order is still in the expected state
  transition: (id: string, from: OrderStatus, to: OrderStatus, session?: ClientSession) =>
    Order.findOneAndUpdate(
      { _id: id, status: from },
      { status: to, $push: { timeline: { status: to, at: new Date() } } },
      { returnDocument: "after", session },
    ).lean(),

  findMany: async (query: ListOrdersQuery, owner?: Owner) => {
    const { search, status, paymentStatus, from, to, page, limit } = query;
    // The owner is applied last, so it can't be overridden
    const filter: OrderFilter = {
      ...(query.buyerId && { buyerId: query.buyerId }),
      ...(query.sellerId && { sellerId: query.sellerId }),
      ...owner,
    };

    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (from || to) {
      filter.createdAt = {
        ...(from && { $gte: from }),
        // Includes the whole of the "to" day
        ...(to && { $lt: new Date(to.getTime() + 24 * 60 * 60 * 1000) }),
      };
    }
    if (search) {
      if (isValidObjectId(search)) {
        filter.$or = [{ _id: search }];
      } else {
        const ids = await userRepository.findIdsBySearch(search);
        filter.$or = [{ buyerId: { $in: ids } }, { sellerId: { $in: ids } }];
      }
    }

    const [items, total] = await Promise.all([
      Order.find(filter)
        .populate("buyerId", "name email")
        .populate("sellerId", "name businessName")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);

    return { items, total };
  },
};
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { AppError } from "../../errors/AppError.js";
import { listingRepository } from "../listing/listing.repository.js";
import { notificationRepository } from "../notification/notification.repository.js";
import { orderRepository } from "../order/order.repository.js";
import type { AuthUser } from "../user/user.interface.js";
import { userRepository } from "../user/user.repository.js";
import { getGateway } from "./gateways/gateway.factory.js";
import { paymentRepository } from "./payment.repository.js";

const notify = (userId: unknown, title: string, message: string) =>
  notificationRepository.create({ userId: String(userId), title, message });

export const paymentService = {
  initiate: async (orderId: string, user: AuthUser) => {
    const order = await orderRepository.findById(orderId);
    if (!order || String(order.buyerId) !== user.id) throw new AppError(404, "Order not found");
    if (order.status !== "pending" || order.paymentStatus === "paid") {
      throw new AppError(409, "This order cannot be paid");
    }
    if (order.amount < 10 || order.amount > 500_000) {
      throw new AppError(400, "Online payment supports ৳10 to ৳500,000");
    }

    await mongoose.connection.transaction(async (session) => {
      const listing = await listingRepository.reserve(String(order.listingId), order._id, session);
      if (!listing) throw new AppError(409, "This item is no longer available");
      if (listing.price !== order.amount) {
        throw new AppError(409, "The price changed. Please check out again.");
      }
    });

    const buyer = await userRepository.findById(user.id);
    const transactionId = `BD${Date.now().toString(36)}${randomBytes(6).toString("hex")}`;
    await paymentRepository.create({ orderId, transactionId, amount: order.amount, method: "sslcommerz" });

    const { phone, address, city } = order.shippingAddress!;
    const paymentUrl = await getGateway("sslcommerz").initiate({
      transactionId,
      amount: order.amount,
      productName: order.listingTitle,
      customer: { name: buyer!.name, email: buyer!.email, phone, address, city },
    });
    return { paymentUrl, transactionId };
  },

  confirm: async (transactionId: string, validationId: string) => {
    const payment = await paymentRepository.findByTransactionId(transactionId);
    if (!payment) throw new AppError(404, "Payment not found");
    const orderId = String(payment.orderId);
    if (payment.status === "paid") return orderId;

    const gateway = getGateway(payment.method);
    const check = await gateway.verify(validationId);
    if (
      !check.valid ||
      check.transactionId !== transactionId ||
      check.currency !== "BDT" ||
      check.amount !== payment.amount
    ) {
      throw new AppError(400, "Payment verification failed");
    }

    const result = { bankTransactionId: check.bankTransactionId, gatewayResponse: check.raw };
    const unavailable = new AppError(409, "Order is no longer available");
    let confirmed = false;

    try {
      await mongoose.connection.transaction(async (session) => {
        confirmed = false;
        if (!(await paymentRepository.markPaid(transactionId, result, session))) return;
        const order = await orderRepository.markPaid(orderId, session);
        if (!order) throw unavailable;
        const sold = await listingRepository.markSold(order.listingId, order._id, session);
        if (!sold.modifiedCount) throw unavailable;
        confirmed = true;
      });
    } catch (error) {
      // Already paid for, cancelled or sold to someone else: give the money back
      const duplicate = (error as { code?: number }).code === 11000;
      if (error !== unavailable && !duplicate) throw error;

      const refunded = await gateway.refund({
        bankTransactionId: check.bankTransactionId,
        refundId: `R${transactionId}`,
        amount: payment.amount,
        reason: "Order no longer available",
      });
      await paymentRepository.update(transactionId, {
        ...result,
        ...(refunded ? { status: "refunded" as const } : { needsRefund: true }),
      });
      throw unavailable;
    }

    if (confirmed) {
      const order = (await orderRepository.findById(orderId))!;
      await Promise.all([
        notify(order.buyerId, "Payment successful", `Your payment for "${order.listingTitle}" was received.`),
        notify(order.sellerId, "Payment received", `"${order.listingTitle}" is paid and ready to ship.`),
      ]);
    }
    return orderId;
  },

  fail: async (transactionId: string) => {
    const payment = await paymentRepository.findByTransactionId(transactionId);
    if (!payment) return "";
    if (payment.status === "pending") {
      await paymentRepository.markFailed(transactionId);
      await orderRepository.markPaymentFailed(String(payment.orderId));
    }
    return String(payment.orderId);
  },

  refund: async (orderId: string, reason: string) => {
    const [order, payment] = await Promise.all([
      orderRepository.findById(orderId),
      paymentRepository.findPaidByOrder(orderId),
    ]);
    if (!order || !payment?.bankTransactionId) {
      throw new AppError(409, "This order has no payment to refund");
    }

    const accepted = await getGateway(payment.method).refund({
      bankTransactionId: payment.bankTransactionId,
      refundId: `R${payment.transactionId}`,
      amount: payment.amount,
      reason,
    });
    if (!accepted) throw new AppError(502, "The gateway did not accept the refund");

    await mongoose.connection.transaction(async (session) => {
      await paymentRepository.update(payment.transactionId, { status: "refunded" }, session);
      await orderRepository.markRefunded(orderId, session);
      // An item that was never shipped can be sold again
      if (order.status === "confirmed") await listingRepository.relist(order.listingId, session);
    });
    await notify(order.buyerId, "Refund started", `Your payment for "${order.listingTitle}" is being refunded.`);
    await notify(order.sellerId, "Order refunded", `The order for "${order.listingTitle}" was refunded.`);
  },
};
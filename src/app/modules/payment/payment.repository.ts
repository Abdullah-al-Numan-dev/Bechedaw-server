import { Types, type ClientSession, type PipelineStage } from "mongoose";
import { Payment } from "./payment.model.js";

type Result = { bankTransactionId: string; gatewayResponse: Record<string, string> };

export const paymentRepository = {
  create: (data: { orderId: string; transactionId: string; amount: number; method: "sslcommerz" }) =>
    Payment.create(data),
  findByTransactionId: (transactionId: string) => Payment.findOne({ transactionId }).lean(),
  findPaidByOrder: (orderId: string) => Payment.findOne({ orderId, status: "paid" }).lean(),

  // Returns null if this payment was already processed
  markPaid: (transactionId: string, result: Result, session: ClientSession) =>
    Payment.findOneAndUpdate(
      { transactionId, status: { $in: ["pending", "failed"] }, needsRefund: false },
      { ...result, status: "paid" },
      { returnDocument: "after", session },
    ).lean(),

  markFailed: (transactionId: string) =>
    Payment.updateOne({ transactionId, status: "pending" }, { status: "failed" }),

  update: (
    transactionId: string,
    data: Partial<Result> & { status?: "refunded"; needsRefund?: boolean },
    session?: ClientSession,
  ) => Payment.updateOne({ transactionId }, data, { session }),

  history: async (page: number, limit: number, owner?: { buyerId?: string; sellerId?: string }) => {
    const [field, id] = Object.entries(owner ?? {})[0] ?? [];
    const person = (from: "buyerId" | "sellerId"): PipelineStage[] => [
      {
        $lookup: {
          from: "users",
          localField: `order.${from}`,
          foreignField: "_id",
          pipeline: [{ $project: { _id: 0, name: 1 } }],
          as: from.replace("Id", ""),
        },
      },
    ];

    const [result] = await Payment.aggregate([
      { $lookup: { from: "orders", localField: "orderId", foreignField: "_id", as: "order" } },
      { $unwind: "$order" },
      ...(field ? [{ $match: { [`order.${field}`]: new Types.ObjectId(id) } }] : []),
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          items: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            ...(person("buyerId") as PipelineStage.FacetPipelineStage[]),
            ...(person("sellerId") as PipelineStage.FacetPipelineStage[]),
            { $project: { gatewayResponse: 0, "order.shippingAddress": 0, "order.timeline": 0 } },
          ],
          total: [{ $count: "count" }],
        },
      },
    ]);
    return { items: result.items, total: result.total[0]?.count ?? 0 };
  },
};
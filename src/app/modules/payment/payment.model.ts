import { model, Schema } from "mongoose";

const paymentSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    transactionId: { type: String, required: true, unique: true },
    amount: { type: Number, required: true },
    method: { type: String, enum: ["sslcommerz"], required: true },
    status: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
    bankTransactionId: String,
    needsRefund: { type: Boolean, default: false },
    gatewayResponse: Schema.Types.Mixed,
  },
  { timestamps: true },
);

// An order can have only one successful payment
paymentSchema.index({ orderId: 1 }, { unique: true, partialFilterExpression: { status: "paid" } });

export const Payment = model("Payment", paymentSchema);
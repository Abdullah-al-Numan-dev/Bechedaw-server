import { env } from "../../../config/env.js";
import { AppError } from "../../../errors/AppError.js";
import type { PaymentGateway } from "./gateway.interface.js";

const credentials = { store_id: env.SSL_STORE_ID, store_passwd: env.SSL_STORE_PASSWORD };

const call = async (path: string, params: Record<string, string>, method: "GET" | "POST" = "GET") => {
  const body = new URLSearchParams({ ...credentials, ...params });
  const url = `${env.SSL_BASE_URL}${path}`;
  const response =
    method === "POST" ? await fetch(url, { method, body }) : await fetch(`${url}?${body}`);
  if (!response.ok) throw new AppError(502, "Payment gateway is not responding");
  return (await response.json()) as Record<string, string>;
};

export const sslcommerzGateway: PaymentGateway = {
  initiate: async ({ transactionId, amount, productName, customer }) => {
    const callback = `${env.SERVER_URL}/api/v1/payments`;
    const data = await call(
      "/gwprocess/v4/api.php",
      {
        total_amount: amount.toFixed(2),
        currency: "BDT",
        tran_id: transactionId,
        success_url: `${callback}/success`,
        fail_url: `${callback}/fail`,
        cancel_url: `${callback}/cancel`,
        ipn_url: `${callback}/ipn`,
        cus_name: customer.name.slice(0, 50),
        cus_email: customer.email,
        cus_phone: customer.phone,
        cus_add1: customer.address.slice(0, 50),
        cus_city: customer.city.slice(0, 50),
        cus_postcode: "1000",
        cus_country: "Bangladesh",
        shipping_method: "NO",
        num_of_item: "1",
        product_name: productName.slice(0, 200),
        product_category: "Pre-owned goods",
        product_profile: "general",
      },
      "POST",
    );

    if (data.status !== "SUCCESS" || !data.GatewayPageURL) {
      throw new AppError(502, `Could not start payment: ${data.failedreason}`);
    }
    return data.GatewayPageURL;
  },

  verify: async (validationId) => {
    const data = await call("/validator/api/validationserverAPI.php", {
      val_id: validationId,
      format: "json",
    });
    return {
      valid: data.status === "VALID" || data.status === "VALIDATED",
      transactionId: data.tran_id,
      amount: Number(data.currency_amount),
      currency: data.currency_type,
      bankTransactionId: data.bank_tran_id,
      raw: data,
    };
  },

  refund: async ({ bankTransactionId, refundId, amount, reason }) => {
    const data = await call("/validator/api/merchantTransIDvalidationAPI.php", {
      bank_tran_id: bankTransactionId,
      refund_trans_id: refundId,
      refund_amount: amount.toFixed(2),
      refund_remarks: reason,
      format: "json",
    });
    return data.APIConnect === "DONE" && ["success", "processing"].includes(data.status);
  },
};
import type { PaymentGateway } from "./gateway.interface.js";
import { sslcommerzGateway } from "./sslcommerz.gateway.js";

const gateways = { sslcommerz: sslcommerzGateway } satisfies Record<string, PaymentGateway>;
export type PaymentMethod = keyof typeof gateways;

export const getGateway = (method: PaymentMethod): PaymentGateway => gateways[method];
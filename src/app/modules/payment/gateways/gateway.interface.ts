export interface InitiateInput {
  transactionId: string;
  amount: number;
  productName: string;
  customer: { name: string; email: string; phone: string; address: string; city: string };
}

export interface Verification {
  valid: boolean;
  transactionId: string;
  amount: number;
  currency: string;
  bankTransactionId: string;
  raw: Record<string, string>;
}

export interface PaymentGateway {
  initiate(input: InitiateInput): Promise<string>;
  verify(validationId: string): Promise<Verification>;
  refund(input: { bankTransactionId: string; refundId: string; amount: number; reason: string }): Promise<boolean>;
}
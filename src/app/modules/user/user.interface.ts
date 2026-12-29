export type Role = "admin" | "user" | "seller";
export type SellerStatus = "pending" | "approved" | "rejected";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  sellerStatus?: SellerStatus | null;
}
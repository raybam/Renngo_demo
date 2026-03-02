export type UserRole = "customer" | "rider" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  wallet_balance: number;
}

export type OrderStatus = "pending" | "bidding" | "in-transit" | "delivered" | "cancelled";

export interface Order {
  id: string;
  customer_id: string;
  rider_id: string | null;
  pickup_address: string;
  dropoff_address: string;
  status: OrderStatus;
  price: number;
  otp: string;
  created_at: string;
}

export interface Bid {
  id: string;
  order_id: string;
  rider_id: string;
  rider_name: string;
  amount: number;
  created_at: string;
}

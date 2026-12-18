import { apiClient, toApiError } from "./axios";
import type { Book } from "../types/book.types";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export type OrderStatus =
  | "PENDING_COLLECTION"
  | "ACTIVE"
  | "RETURNED"
  | "CANCELLED"
  | "OVERDUE";

export type PaymentMethod =
  | "MOCK_CARD"
  | "CASH_ON_COLLECTION";

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "VOIDED";

export interface OrderItem {
  bookId: string;
  title: string;
  format: string;
  quantity: number;
  rentalFee: number;
  deposit: number;
  totalFee: number;
  book?: Book;
}

export interface Order {
  _id: string;
  userId: string;
  orderItems: OrderItem[];

  totalFee: number;
  status: OrderStatus;

  rentalPeriodDays: number;
  orderDate: string;

  rentalDate?: string;
  dueDate?: string;
  collectedAt?: string;
  returnedAt?: string;

  cancelledAt?: string;
  cancellationReason?: string;

  createdAt: string;
  updatedAt: string;

  paymentReference?: string;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;

  rentalFee?: number;
  deposit?: number;
  totalAmount?: number;
  currency?: string;
  paidAt?: string;
  refundedAmount?: number;
  refundedAt?: string;
}

export interface OrderStats {
  totalOrders: number;
  activeRentals: number;
  returnedRentals: number;
  overdueRentals: number;
  pendingCollectionRentals: number;
  cancelledRentals: number;
}

export interface OrdersResponse {
  orders: Order[];

  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    limit: number;
  };
}

export const orderApi = {
  async getOrders(params?: {
    search?: string;
    status?: OrderStatus;
    page?: number;
    limit?: number;
  }) {
    try {
      const response = await apiClient.get<
        ApiResponse<OrdersResponse>
      >("/orders", { params });

      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async getStats() {
    try {
      const response = await apiClient.get<
        ApiResponse<OrderStats>
      >("/orders/stats");

      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async getOrderById(id: string) {
    try {
      const response = await apiClient.get<
        ApiResponse<{ order: Order }>
      >(`/orders/${encodeURIComponent(id)}`);

      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async cancelOrder(id: string, reason: string) {
  try {
    const response = await apiClient.patch<
      ApiResponse<{ order: Order }>
    >(
      `/orders/${encodeURIComponent(id)}/cancel`,
      {
        reason: reason.trim(),
      },
    );

    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
},
};
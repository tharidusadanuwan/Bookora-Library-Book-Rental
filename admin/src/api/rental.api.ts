
import { adminSession } from "./auth.session";

import type {
  RentalOrder,
  Customer,
  OrderQuery,
  CustomerQuery,
  PaginatedOrders,
  PaginatedCustomers,
} from "../types/rental.types";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = adminSession.getToken();

  if (!token) {
    throw new Error(
      "Please sign in as an administrator.",
    );
  }

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");
  headers.set("Authorization", `Bearer ${token}`);

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}/admin${path}`,
    {
      ...options,
      headers,
    },
  );

  if (response.status === 401) {
    adminSession.clear();

    throw new Error(
      "Your session has expired. Please sign in again.",
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const result = (await response
    .json()
    .catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !result?.success) {
    throw new Error(
      result?.message ||
        `Request failed (${response.status}).`,
    );
  }

  return result.data;
}

function createQuery(
  values: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(values)) {
    if (
      value !== undefined &&
      value !== ""
    ) {
      params.set(key, String(value));
    }
  }

  return params.toString();
}

export const rentalApi = {
  // Get rental orders
  async getOrders(
    query: OrderQuery,
    signal?: AbortSignal,
  ): Promise<PaginatedOrders> {
    const params = createQuery({
      search: query.search,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });

    return request<PaginatedOrders>(
      `/orders?${params}`,
      { signal },
    );
  },

  // Get single rental order
  async getOrderById(
    id: string,
    signal?: AbortSignal,
  ): Promise<RentalOrder> {
    const result = await request<
      RentalOrder | { order: RentalOrder }
    >(
      `/orders/${encodeURIComponent(id)}`,
      { signal },
    );

    return "order" in result
      ? result.order
      : result;
  },

  // Confirm book collection
  async collectOrder(
    id: string,
  ): Promise<void> {
    await request<unknown>(
      `/orders/${encodeURIComponent(id)}/collect`,
      {
        method: "PATCH",
      },
    );
  },

  // Process rental return
  async returnOrder(
    id: string,
  ): Promise<void> {
    await request<unknown>(
      `/orders/${encodeURIComponent(id)}/return`,
      {
        method: "PATCH",
      },
    );
  },

  // Cancel pending collection order
  async cancelOrder(
    id: string,
    reason: string,
  ): Promise<void> {
    const cancellationReason = reason.trim();

    if (!cancellationReason) {
      throw new Error(
        "Please provide a cancellation reason.",
      );
    }

    if (cancellationReason.length > 512) {
      throw new Error(
        "Cancellation reason cannot exceed 512 characters.",
      );
    }

    await request<unknown>(
      `/orders/${encodeURIComponent(id)}/cancel`,
      {
        method: "PATCH",
        body: JSON.stringify({
          reason: cancellationReason,
        }),
      },
    );
  },

  // Get customers
  async getCustomers(
    query: CustomerQuery,
    signal?: AbortSignal,
  ): Promise<PaginatedCustomers> {
    const params = createQuery({
      search: query.search,
      page: query.page,
      limit: query.limit,
    });

    return request<PaginatedCustomers>(
      `/customers?${params}`,
      { signal },
    );
  },

  // Get single customer
  async getCustomerById(
    id: string,
    signal?: AbortSignal,
  ): Promise<Customer> {
    const result = await request<
      Customer | { customer: Customer }
    >(
      `/customers/${encodeURIComponent(id)}`,
      { signal },
    );

    return "customer" in result
      ? result.customer
      : result;
  },

  // Get customer rental history
  async getCustomerOrders(
    id: string,
    page = 1,
    limit = 10,
    signal?: AbortSignal,
  ): Promise<PaginatedOrders> {
    const params = createQuery({
      page,
      limit,
    });

    return request<PaginatedOrders>(
      `/customers/${encodeURIComponent(id)}/orders?${params}`,
      { signal },
    );
  },
};

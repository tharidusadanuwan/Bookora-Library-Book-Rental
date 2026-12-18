import { adminSession } from "./auth.session";

import type {
  InventoryUpdateData,
} from "../types/inventory.types";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const inventoryApi = {
  async updateStock(
    bookId: string,
    data: InventoryUpdateData,
  ): Promise<void> {
    const token = adminSession.getToken();

    if (!token) {
      throw new Error(
        "Please sign in as an administrator.",
      );
    }

    const response = await fetch(
      `${API_BASE_URL}/admin/books/${encodeURIComponent(bookId)}/inventory`,
      {
        method: "PATCH",

        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify(data),
      },
    );

    if (response.status === 401) {
      adminSession.clear();

      throw new Error(
        "Your session has expired. Please sign in again.",
      );
    }

    if (response.status === 204) {
      return;
    }

    const result = (await response
      .json()
      .catch(() => null)) as ApiResponse<unknown> | null;

    if (!response.ok || !result?.success) {
      throw new Error(
        result?.message ||
          `Unable to update inventory (${response.status}).`,
      );
    }
  },
};
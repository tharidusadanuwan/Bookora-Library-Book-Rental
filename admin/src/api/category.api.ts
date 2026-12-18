
import { adminSession } from "./auth.session";

import type {
  Category,
  CategoryFormData,
} from "../types/category.types";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

const CATEGORY_URL = `${API_BASE_URL}/admin/categories`;

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

async function request<T>(
  path = "",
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

  headers.set(
    "Authorization",
    `Bearer ${token}`,
  );

  if (options.body) {
    headers.set(
      "Content-Type",
      "application/json",
    );
  }

  const response = await fetch(
    `${CATEGORY_URL}${path}`,
    {
      ...options,
      headers,
    },
  );

  if (response.status === 204) {
    return undefined as T;
  }

  const result = (await response
    .json()
    .catch(() => null)) as ApiResponse<T> | null;

  if (response.status === 401) {
    adminSession.clear();

    throw new Error(
      "Your session has expired. Please sign in again.",
    );
  }

  if (!response.ok || !result?.success) {
    throw new Error(
      result?.message ||
        `Request failed (${response.status}).`,
    );
  }

  return result.data;
}

export const categoryApi = {
  // Get all categories
  async getAll(
    signal?: AbortSignal,
  ): Promise<Category[]> {
    const data = await request<
      Category[] | { categories: Category[] }
    >("", {
      method: "GET",
      signal,
    });

    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data?.categories)) {
      return data.categories;
    }

    throw new Error("Invalid category response.");
  },

  // Create category including selected icon
  async create(data: CategoryFormData) {
    return request<Category>("", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Update category including selected icon
  async update(
    id: string,
    data: Partial<CategoryFormData>,
  ) {
    return request<Category>(
      `/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
  },

  // Update category active status
  async updateStatus(
    id: string,
    isActive: boolean,
  ) {
    return request<Category>(
      `/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      },
    );
  },

  // Delete category
  async remove(id: string) {
    return request<void>(
      `/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      },
    );
  },
};

import { adminSession } from "./auth.session";

import type {
  Book,
  BookQuery,
  PaginatedBooks,
} from "../types/book.types";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

const BOOK_URL = `${API_BASE_URL}/admin/books`;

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
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${BOOK_URL}${path}`, {
    ...options,
    headers,
  });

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

export const bookApi = {
  async getAll(
    query: BookQuery,
    signal?: AbortSignal,
  ): Promise<PaginatedBooks> {
    const params = new URLSearchParams();

    params.set("page", String(query.page));
    params.set("limit", String(query.limit));

    if (query.search?.trim()) {
      params.set("search", query.search.trim());
    }

    if (query.category) {
      params.set("category", query.category);
    }

    if (query.format) {
      params.set("format", query.format);
    }

    params.set(
      "availability",
      query.availability ?? "all",
    );

    const data = await request<PaginatedBooks>(
      `?${params.toString()}`,
      {
        method: "GET",
        signal,
      },
    );

    if (
      !Array.isArray(data?.books) ||
      !data.pagination
    ) {
      throw new Error("Invalid book catalog response.");
    }

    return data;
  },

  async getById(
    id: string,
    signal?: AbortSignal,
  ): Promise<Book> {
    const data = await request<Book | { book: Book }>(
      `/${encodeURIComponent(id)}`,
      {
        method: "GET",
        signal,
      },
    );

    return "book" in data ? data.book : data;
  },
};
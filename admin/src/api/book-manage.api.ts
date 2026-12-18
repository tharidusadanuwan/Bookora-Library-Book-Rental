import { adminSession } from "./auth.session";

import type { Book } from "../types/book.types";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

const BOOK_URL = `${API_BASE_URL}/admin/books`;

export interface UpdateBookData {
  title: string;
  author: string;
  description: string;
  categoryId: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

async function request<T>(
  path: string,
  options: RequestInit,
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
    `${BOOK_URL}${path}`,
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

export const bookManageApi = {
  async update(
    id: string,
    data: UpdateBookData,
  ): Promise<Book> {
    const result = await request<
      Book | { book: Book }
    >(`/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });

    return "book" in result
      ? result.book
      : result;
  },

  async remove(id: string): Promise<void> {
    await request<unknown>(
      `/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      },
    );
  },
};
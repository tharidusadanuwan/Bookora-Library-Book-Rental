import { adminSession } from "./auth.session";

import type { Book } from "../types/book.types";
import type { BookCreateForm } from "../types/book-create.types";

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

  if (
    options.body &&
    !(options.body instanceof FormData)
  ) {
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

export const bookCreateApi = {
  async create(data: BookCreateForm): Promise<Book> {
    const result = await request<
      Book | { book: Book }
    >("", {
      method: "POST",
      body: JSON.stringify(data),
    });

    const book =
      result && "book" in result
        ? result.book
        : result;

    if (!book?._id) {
      throw new Error(
        "The server did not return the created book ID. Check All Books before trying again.",
      );
    }

    return book;
  },

  async uploadCover(
    bookId: string,
    file: File,
  ): Promise<void> {
    const formData = new FormData();

    formData.append("cover", file);

    await request<unknown>(
      `/${encodeURIComponent(bookId)}/cover`,
      {
        method: "PUT",
        body: formData,
      },
    );
  },
};
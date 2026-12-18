
import { apiClient, toApiError } from "./axios";

import type {
  Book,
  BookFormat,
} from "../types/book.types";

import type { CartItem } from "../types/cart.types";

export type { CartItem } from "../types/cart.types";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface CartResponse {
  items: CartItem[];
  totalItems: number;
}

interface CartItemInput {
  bookId: string;
  format: BookFormat;
  quantity: number;
}

const API_ORIGIN = new URL(
  import.meta.env.VITE_API_BASE_URL ||
    "http://127.0.0.1:8000/api/v1",
  window.location.origin,
).origin;

const normalizeBook = (book: Book): Book => {
  const coverPath =
    book.coverUrl ||
    (
      book.coverImageId
        ? `/api/v1/books/${book._id}/cover`
        : undefined
    );

  return {
    ...book,

    description: book.description ?? "",

    coverImageId: book.coverImageId ?? null,

    coverUrl: coverPath
      ? new URL(coverPath, API_ORIGIN).href
      : undefined,
  };
};

const normalizeCartResponse = (
  response: ApiResponse<CartResponse>,
): ApiResponse<CartResponse> => {
  if (!response.success || !response.data) {
    return response;
  }

  return {
    ...response,

    data: {
      ...response.data,

      items: response.data.items.map((item) => ({
        ...item,

        book: item.book
          ? normalizeBook(item.book)
          : undefined,
      })),
    },
  };
};

export const cartApi = {
  async getCart(): Promise<ApiResponse<CartResponse>> {
    try {
      const response = await apiClient.get<
        ApiResponse<CartResponse>
      >("/cart");

      return normalizeCartResponse(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  },

  async addItem(
    input: CartItemInput,
  ): Promise<ApiResponse<CartResponse>> {
    try {
      const response = await apiClient.post<
        ApiResponse<CartResponse>
      >("/cart", input);

      return normalizeCartResponse(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  },

  async updateQuantity(
    input: CartItemInput,
  ): Promise<ApiResponse<CartResponse>> {
    try {
      const response = await apiClient.patch<
        ApiResponse<CartResponse>
      >("/cart", input);

      return normalizeCartResponse(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  },

  async removeItem(
    bookId: string,
    format: BookFormat,
  ): Promise<ApiResponse<CartResponse>> {
    try {
      const response = await apiClient.delete<
        ApiResponse<CartResponse>
      >(
        `/cart/${encodeURIComponent(bookId)}/${encodeURIComponent(format)}`,
      );

      return normalizeCartResponse(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  },

  async clearCart(): Promise<ApiResponse<CartResponse>> {
    try {
      const response = await apiClient.delete<
        ApiResponse<CartResponse>
      >("/cart");

      return normalizeCartResponse(response.data);
    } catch (error) {
      throw toApiError(error);
    }
  },
};

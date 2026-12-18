import { apiClient, toApiError } from "./axios";
import type { Book, BookFilterValues } from "../types/book.types";

interface ApiResponse<T> { success: boolean; message: string; data: T; }
export interface BookPage {
  books: Book[];
  pagination: { totalItems: number; totalPages: number; currentPage: number; limit: number };
}
const apiOrigin = new URL(import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1", window.location.origin).origin;
function normalizeBook(book: Book): Book {
  return { ...book, description: book.description ?? "", coverImageId: book.coverImageId ?? null,
    coverUrl: book.coverUrl ? new URL(book.coverUrl, apiOrigin).href : undefined };
}
export const bookApi = {
  async getAll(filters: BookFilterValues, page: number, limit: number, signal?: AbortSignal): Promise<BookPage> {
    try {
      const { data } = await apiClient.get<ApiResponse<BookPage>>("/books", {
        params: { page, limit, search: filters.search.trim() || undefined, category: filters.category || undefined, format: filters.format || undefined, availability: filters.availability }, signal,
      });
      if (!data.success || !Array.isArray(data.data?.books) || !data.data.pagination) throw new Error(data.message || "Invalid book response.");
      return { ...data.data, books: data.data.books.map(normalizeBook) };
    } catch (error) { throw toApiError(error); }
  },
  async getById(id: string, signal?: AbortSignal): Promise<Book> {
    try {
      const { data } = await apiClient.get<ApiResponse<Book | { book: Book }>>(`/books/${encodeURIComponent(id)}`, { signal });
      if (!data.success || !data.data) throw new Error(data.message || "Unable to load book.");
      return normalizeBook("book" in data.data ? data.data.book : data.data);
    } catch (error) { throw toApiError(error); }
  },
};

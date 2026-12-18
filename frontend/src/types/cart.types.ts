import type { Book, BookFormat } from "./book.types";

export interface CartItem {
  bookId: string;
  book?: Book;
  format: BookFormat;
  quantity: number;
}

export interface CartTotals {
  totalItems: number;
  rentalFee: number;
  deposit: number;
  totalFee: number;
}
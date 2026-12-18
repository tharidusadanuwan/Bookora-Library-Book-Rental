import type {
  Book,
  BookFormat,
} from "./book.types";

export type StockStatus =
  | "in-stock"
  | "low-stock"
  | "out-of-stock";

export interface InventoryRow {
  book: Book;
  format: BookFormat;
  totalCopies: number;
  availableCopies: number;
  unavailableCopies: number;
  status: StockStatus;
}

export interface InventoryUpdateData {
  format: BookFormat;
  totalCopies: number;
}

export const LOW_STOCK_THRESHOLD = 3;

export const MAX_INVENTORY_COPIES = 10000;

export function getStockStatus(
  availableCopies: number,
): StockStatus {
  if (availableCopies === 0) {
    return "out-of-stock";
  }

  if (availableCopies <= LOW_STOCK_THRESHOLD) {
    return "low-stock";
  }

  return "in-stock";
}

export function getStockLabel(
  status: StockStatus,
): string {
  switch (status) {
    case "in-stock":
      return "In Stock";

    case "low-stock":
      return "Low Stock";

    case "out-of-stock":
      return "Out of Stock";
  }
}

export function getStockColor(
  status: StockStatus,
): string {
  switch (status) {
    case "in-stock":
      return "bg-emerald-50 text-emerald-700";

    case "low-stock":
      return "bg-amber-50 text-amber-700";

    case "out-of-stock":
      return "bg-red-50 text-red-600";
  }
}
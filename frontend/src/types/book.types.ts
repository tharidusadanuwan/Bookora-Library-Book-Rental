export const BOOK_CATEGORIES = [
  "Fiction",
  "Non-Fiction",
  "Academic",
  "Comics",
] as const;

export const BOOK_FORMATS = [
  "Hardcover",
  "Paperback",
  "E-Book",
] as const;

export type BookCategory = string;

export type BookFormat =
  (typeof BOOK_FORMATS)[number];

export interface BookInventory {
  totalCopies: number;
  availableCopies: number;
}

export interface Book {
  _id: string;
  title: string;
  author: string;
  description: string;
  category: BookCategory;
  coverImageId: string | null;
  coverUrl?: string;

  formats: Partial<
    Record<BookFormat, BookInventory>
  >;
}

export interface BookFilterValues {
  search: string;
  category: BookCategory | "";
  format: BookFormat | "";
  availability: "all" | "available";
}

export const DEFAULT_BOOK_FILTERS: BookFilterValues = {
  search: "",
  category: "",
  format: "",
  availability: "all",
};

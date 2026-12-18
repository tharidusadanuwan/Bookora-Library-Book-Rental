export const BOOK_FORMATS = [
  "Hardcover",
  "Paperback",
  "E-Book",
] as const;

export type BookFormat = (typeof BOOK_FORMATS)[number];

export interface BookInventory {
  totalCopies: number;
  availableCopies: number;
}

export interface BookCategory {
  _id: string;
  name: string;
  slug?: string;
}

export interface Book {
  _id: string;
  title: string;
  author: string;
  description?: string;
  category: string | BookCategory;
  categoryId?: string;
  coverImageId?: string | null;
  coverUrl?: string | null;
  formats: Partial<Record<BookFormat, BookInventory>>;
  createdAt: string;
  updatedAt: string;
}

export interface BookPagination {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

export interface PaginatedBooks {
  books: Book[];
  pagination: BookPagination;
}

export type BookAvailability = "all" | "available";

export interface BookQuery {
  search?: string;
  category?: string;
  format?: BookFormat;
  availability?: BookAvailability;
  page: number;
  limit: number;
}

export function getCategoryName(book: Book): string {
  if (typeof book.category === "string") {
    return book.category;
  }

  return book.category?.name || "Uncategorized";
}

export function getBookInventory(book: Book) {
  const formats = Object.values(book.formats ?? {});

  return formats.reduce(
    (result, inventory) => ({
      totalCopies:
        result.totalCopies + inventory.totalCopies,
      availableCopies:
        result.availableCopies + inventory.availableCopies,
    }),
    {
      totalCopies: 0,
      availableCopies: 0,
    },
  );
}
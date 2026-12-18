import type {
  BookFormat,
  BookInventory,
} from "./book.types";

export interface BookCreateForm {
  title: string;
  author: string;
  description: string;
  categoryId: string;
  formats: Partial<Record<BookFormat, BookInventory>>;
}

export interface FormatField {
  enabled: boolean;
  totalCopies: number;
}

export type FormatFields = Record<BookFormat, FormatField>;

export const DEFAULT_FORMAT_FIELDS: FormatFields = {
  Hardcover: {
    enabled: true,
    totalCopies: 1,
  },
  Paperback: {
    enabled: false,
    totalCopies: 1,
  },
  "E-Book": {
    enabled: false,
    totalCopies: 1,
  },
};

export const MAX_COVER_SIZE = 5 * 1024 * 1024;

export const ALLOWED_COVER_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];
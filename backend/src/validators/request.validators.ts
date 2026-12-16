import { z } from "zod";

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

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-f]{24}$/i, "Invalid id");

// Customer registration
export const registerSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().toLowerCase().email().max(254),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .refine(
        (value) => Buffer.byteLength(value, "utf8") <= 72,
        "Password must not exceed 72 bytes",
      ),
  })
  .strict();

// Customer login
export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: z
      .string()
      .min(1, "Password is required")
      .refine(
        (value) => Buffer.byteLength(value, "utf8") <= 72,
        "Password must not exceed 72 bytes",
      ),
  })
  .strict();

// Book search, filtering and pagination
export const bookQuerySchema = z
  .object({
    search: z.string().trim().max(200).optional(),
    category: z.enum(BOOK_CATEGORIES).optional(),
    format: z.enum(BOOK_FORMATS).optional(),
    availability: z.enum(["all", "available"]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .strict();

// Rental cart validation
export const cartItemSchema = z.object({
  bookId: objectIdSchema,
  format: z.enum(BOOK_FORMATS),
  quantity: z.number().int().positive(),
});

// General pagination
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
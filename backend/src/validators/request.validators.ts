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

export const objectIdParamSchema = z.object({
  id: objectIdSchema,
});

// Book ID param schema (alias for clarity)
export const bookIdParamSchema = objectIdParamSchema;

// Category ID param schema
export const categoryIdParamSchema = objectIdParamSchema;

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

// Book creation schema (admin)
export const createBookSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    author: z.string().trim().min(1).max(200),
    description: z.string().trim().min(1).max(2000),
    category: z.enum(BOOK_CATEGORIES).optional(),
    categoryId: z.string().regex(/^[0-9a-f]{24}$/i).optional(),
    formats: z
      .object({
        Hardcover: z
          .object({
            totalCopies: z.number().int().min(0),
            availableCopies: z.number().int().min(0),
          })
          .optional(),
        Paperback: z
          .object({
            totalCopies: z.number().int().min(0),
            availableCopies: z.number().int().min(0),
          })
          .optional(),
        "E-Book": z
          .object({
            totalCopies: z.number().int().min(0),
            availableCopies: z.number().int().min(0),
          })
          .optional(),
      })
      .optional(),
  })
  .strict();

// Book update schema (admin)
export const updateBookSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    author: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().min(1).max(2000).optional(),
    category: z.enum(BOOK_CATEGORIES).optional(),
    categoryId: z.string().regex(/^[0-9a-f]{24}$/i).optional(),
    formats: z
      .object({
        Hardcover: z
          .object({
            totalCopies: z.number().int().min(0),
            availableCopies: z.number().int().min(0),
          })
          .optional(),
        Paperback: z
          .object({
            totalCopies: z.number().int().min(0),
            availableCopies: z.number().int().min(0),
          })
          .optional(),
        "E-Book": z
          .object({
            totalCopies: z.number().int().min(0),
            availableCopies: z.number().int().min(0),
          })
          .optional(),
      })
      .optional(),
  })
  .strict();

// Book search, filtering and pagination
export const bookQuerySchema = z
  .object({
    search: z.string().trim().max(200).optional(),
    category: z.string().optional(),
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

// Customer profile update
export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().toLowerCase().email().max(254),
  })
  .strict();

// Customer password change
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required")
      .refine(
        (value) => Buffer.byteLength(value, "utf8") <= 72,
        "Password must not exceed 72 bytes",
      ),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .refine(
        (value) => Buffer.byteLength(value, "utf8") <= 72,
        "Password must not exceed 72 bytes",
      ),
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from current password",
    path: ["newPassword"],
  });
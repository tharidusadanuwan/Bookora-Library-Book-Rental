
import { z } from "zod";

// Create category schema
export const createCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Category name is required")
      .max(100, "Category name must not exceed 100 characters"),

    icon: z
      .string()
      .trim()
      .toLowerCase()
      .max(100)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Invalid category icon name",
      )
      .default("book-open"),

    description: z
      .string()
      .trim()
      .max(500, "Description must not exceed 500 characters")
      .optional(),

    sortOrder: z
      .number()
      .int()
      .min(0, "Sort order must be non-negative")
      .default(0),

    isActive: z
      .boolean()
      .default(true),
  })
  .strict();

// Update category schema
export const updateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Category name is required")
      .max(100, "Category name must not exceed 100 characters")
      .optional(),

    icon: z
      .string()
      .trim()
      .toLowerCase()
      .max(100)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Invalid category icon name",
      )
      .optional(),

    description: z
      .string()
      .trim()
      .max(500, "Description must not exceed 500 characters")
      .optional(),

    sortOrder: z
      .number()
      .int()
      .min(0, "Sort order must be non-negative")
      .optional(),

    isActive: z.boolean().optional(),
  })
  .strict();

// Category ID parameter schema
export const categoryIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^[0-9a-f]{24}$/i, "Invalid category ID"),
});

// Query schema for filtering categories
export const categoryQuerySchema = z
  .object({
    active: z.boolean().default(true).optional(),
  })
  .strict();

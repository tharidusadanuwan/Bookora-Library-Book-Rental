
import { Router } from "express";
import { z } from "zod";
import { Types } from "mongoose";

import Cart from "../models/Cart.js";
import Book from "../models/Book.js";

import { requireAuth } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { ApiError } from "../utils/ApiError.js";
import { sendResponse } from "../utils/ApiResponse.js";

export const cartRouter = Router();

// All cart routes require customer authentication
cartRouter.use(requireAuth);

// MongoDB ObjectId validation
const objectIdSchema = z
  .string()
  .regex(/^[0-9a-f]{24}$/i, "Invalid id");

// Supported book formats
const bookFormatSchema = z.enum([
  "Hardcover",
  "Paperback",
  "E-Book",
]);

const cartItemSchema = z.object({
  bookId: objectIdSchema,
  format: bookFormatSchema,
  quantity: z.number().int().positive(),
});

type BookFormat = z.infer<typeof bookFormatSchema>;

interface FormatInventory {
  totalCopies: number;
  availableCopies: number;
}

interface PopulatedBook {
  _id: Types.ObjectId;
  title: string;
  author: string;
  description?: string;
  category: string;
  coverImageId?: Types.ObjectId | null;
  formats:
    | Map<string, FormatInventory>
    | Partial<Record<BookFormat, FormatInventory>>;
}

const BOOK_FIELDS =
  "title author description category formats coverImageId";

// Support hydrated Mongoose Maps and lean objects
const getFormatInventory = (
  formats: PopulatedBook["formats"],
  format: BookFormat,
): FormatInventory | undefined => {
  return formats instanceof Map
    ? formats.get(format)
    : formats[format];
};

// Build a consistent response for all cart operations
const getCartData = async (userId: string) => {
  const cart = await Cart.findOne({ userId }).lean();

  if (!cart) {
    return {
      items: [],
      totalItems: 0,
    };
  }

  const bookIds = cart.items.map(
    (item) => item.bookId,
  );

  const books = await Book.find({
    _id: { $in: bookIds },
  })
    .select(BOOK_FIELDS)
    .lean<PopulatedBook[]>();

  const booksById = new Map(
    books.map((book) => [
      book._id.toString(),
      book,
    ]),
  );

  const items = cart.items.map((item) => {
    const bookId = item.bookId.toString();

    const book = booksById.get(bookId);

    return {
      bookId,
      format: item.format,
      quantity: item.quantity,

      book: book
        ? {
            _id: bookId,
            title: book.title,
            author: book.author,
            description: book.description ?? "",
            category: book.category,

            coverImageId:
              book.coverImageId?.toString() ?? null,

            coverUrl: book.coverImageId
              ? `/api/v1/books/${bookId}/cover`
              : undefined,

            formats: book.formats instanceof Map
              ? Object.fromEntries(book.formats)
              : book.formats,
          }
        : undefined,
    };
  });

  const totalItems = items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  return {
    items,
    totalItems,
  };
};

// ==========================================
// GET: Get customer's cart
// ==========================================

cartRouter.get("/", async (req, res, next) => {
  try {
    const userId = req.user!.userId;

    const data = await getCartData(userId);

    sendResponse({
      res,
      statusCode: 200,
      message: "Cart retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// POST: Add item to cart
// ==========================================

cartRouter.post(
  "/",
  validate({ body: cartItemSchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;

      const { bookId, format, quantity } =
        cartItemSchema.parse(req.body);

      const book = await Book.findById(bookId);

      if (!book) {
        throw ApiError.notFound("Book not found");
      }

      const formatData = getFormatInventory(
        book.formats,
        format,
      );

      const availableCopies =
        formatData?.availableCopies ?? 0;

      let cart = await Cart.findOne({ userId });

      if (!cart) {
        cart = new Cart({
          userId,
          items: [],
        });
      }

      const existingItem = cart.items.find(
        (item) =>
          item.bookId.toString() === bookId &&
          item.format === format,
      );

      const newQuantity =
        (existingItem?.quantity ?? 0) + quantity;

      if (newQuantity > availableCopies) {
        throw ApiError.badRequest(
          `Only ${availableCopies} copies available for this format`,
          "INSUFFICIENT_STOCK",
        );
      }

      if (existingItem) {
        existingItem.quantity = newQuantity;
      } else {
        cart.items.push({
          // Convert the validated string to ObjectId
          bookId: new Types.ObjectId(bookId),
          format,
          quantity,
        });
      }

      await cart.save();

      const data = await getCartData(userId);

      sendResponse({
        res,
        statusCode: 200,
        message: "Item added to cart successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  },
);

// ==========================================
// PATCH: Update item quantity
// ==========================================

cartRouter.patch(
  "/",
  validate({ body: cartItemSchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;

      const { bookId, format, quantity } =
        cartItemSchema.parse(req.body);

      const book = await Book.findById(bookId);

      if (!book) {
        throw ApiError.notFound("Book not found");
      }

      const formatData = getFormatInventory(
        book.formats,
        format,
      );

      const availableCopies =
        formatData?.availableCopies ?? 0;

      if (quantity > availableCopies) {
        throw ApiError.badRequest(
          `Only ${availableCopies} copies available for this format`,
          "INSUFFICIENT_STOCK",
        );
      }

      const cart = await Cart.findOne({ userId });

      if (!cart) {
        throw ApiError.notFound("Cart not found");
      }

      const targetItem = cart.items.find(
        (item) =>
          item.bookId.toString() === bookId &&
          item.format === format,
      );

      if (!targetItem) {
        throw ApiError.notFound(
          "Cart item not found",
        );
      }

      targetItem.quantity = quantity;

      await cart.save();

      const data = await getCartData(userId);

      sendResponse({
        res,
        statusCode: 200,
        message: "Cart updated successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  },
);

// ==========================================
// DELETE: Remove a single cart item
// ==========================================

cartRouter.delete(
  "/:bookId/:format",
  validate({
    params: z.object({
      bookId: objectIdSchema,
      format: bookFormatSchema,
    }),
  }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;

      const { bookId, format } = req.params;

      const cart = await Cart.findOne({ userId });

      if (!cart) {
        throw ApiError.notFound("Cart not found");
      }

      const existingItem = cart.items.find(
        (item) =>
          item.bookId.toString() === bookId &&
          item.format === format,
      );

      if (!existingItem) {
        throw ApiError.notFound(
          "Cart item not found",
        );
      }

      cart.items = cart.items.filter(
        (item) =>
          !(
            item.bookId.toString() === bookId &&
            item.format === format
          ),
      );

      await cart.save();

      const data = await getCartData(userId);

      sendResponse({
        res,
        statusCode: 200,
        message: "Item removed from cart successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  },
);

// ==========================================
// DELETE: Clear entire cart
// ==========================================

cartRouter.delete("/", async (req, res, next) => {
  try {
    const userId = req.user!.userId;

    const cart = await Cart.findOne({ userId });

    if (cart) {
      cart.items = [];

      await cart.save();
    }

    sendResponse({
      res,
      statusCode: 200,
      message: "Cart cleared successfully",
      data: {
        items: [],
        totalItems: 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default cartRouter;

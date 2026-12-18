import { z } from "zod";
import { Router } from "express";

import { coverUpload } from "../config/gridfs.js";

import { validate } from "../middleware/validate.middleware.js";

import {
  createBookSchema,
  updateBookSchema,
  bookIdParamSchema,
  bookQuerySchema,
  BOOK_FORMATS,
} from "../validators/request.validators.js";

import { adminAuth } from "../middleware/admin-auth.middleware.js";

import {
  listAdminBooks,
  getAdminBookById,
  createBook,
  updateBook,
  replaceBookCover,
  updateBookInventory,
  updateBookStatus,
  deleteBook,
} from "../services/book.service.js";

export const adminBookRouter = Router();

// GET /api/v1/admin/books - List all books (admin only)
adminBookRouter.get(
  "/",
  adminAuth,
  validate({
    query: bookQuerySchema,
  }),
  async (req, res, next) => {
    try {
      const query = {
        search: req.query.search as string | undefined,
        category: req.query.category as string | undefined,
        format: req.query.format as (typeof BOOK_FORMATS)[number] | undefined,
        availability:
          ((req.query.availability as string | undefined) ??
            "all") as "all" | "available",
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 10,
      };

      const result = await listAdminBooks(query);

      res.status(200).json({
        success: true,
        message: "Books retrieved successfully",
        data: result,
      });
    } catch (err) {
      next(err);
    }
  },
);

// GET /api/v1/admin/books/:id - Get book by ID (admin only)
adminBookRouter.get(
  "/:id",
  adminAuth,
  validate({ params: bookIdParamSchema }),
  async (req, res, next) => {
    try {
      const result = await getAdminBookById(req.params.id);
      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// POST /api/v1/admin/books - Create book (admin only)
adminBookRouter.post(
  "/",
  adminAuth,
  coverUpload.single("cover"),
  validate({ body: createBookSchema }),
  async (req, res, next) => {
    try {
      const result = await createBook(req.body);
      res.status(201).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// PATCH /api/v1/admin/books/:id - Update book (admin only)
adminBookRouter.patch(
  "/:id",
  adminAuth,
  validate({ body: updateBookSchema }),
  async (req, res, next) => {
    try {
      const result = await updateBook(req.params.id, req.body);
      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// PUT /api/v1/admin/books/:id/cover - Replace book cover (admin only)
adminBookRouter.put(
  "/:id/cover",
  adminAuth,
  coverUpload.single("cover"),
  async (req, res, next) => {
    try {
      const file = req.file as Express.Multer.File | undefined;
      const result = await replaceBookCover(req.params.id, file!);
      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// PATCH /api/v1/admin/books/:id/inventory - Update inventory (admin only)
adminBookRouter.patch(
  "/:id/inventory",
  adminAuth,
  validate({
    body: z.object({
      format: z.enum(["Hardcover", "Paperback", "E-Book"]),
      totalCopies: z.number().int().min(0).optional(),
      availableCopies: z.number().int().min(0).optional(),
    }),
  }),
  async (req, res, next) => {
    try {
      const result = await updateBookInventory(req.params.id, {
        format: req.body.format,
        totalCopies: req.body.totalCopies,
        availableCopies: req.body.availableCopies,
      });
      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// PATCH /api/v1/admin/books/:id/status - Update book status (admin only)
adminBookRouter.patch(
  "/:id/status",
  adminAuth,
  validate({ body: z.object({ isActive: z.boolean() }) }),
  async (req, res, next) => {
    try {
      const result = await updateBookStatus(req.params.id, {
        isActive: req.body.isActive,
      });
      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// DELETE /api/v1/admin/books/:id - Delete book (admin only)
adminBookRouter.delete(
  "/:id",
  adminAuth,
  validate({ params: bookIdParamSchema }),
  async (req, res, next) => {
    try {
      const result = await deleteBook(req.params.id);
      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

export default adminBookRouter;

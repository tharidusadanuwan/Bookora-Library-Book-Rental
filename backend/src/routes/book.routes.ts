import { Router } from "express";
import multer from "multer";

import { BookController } from "../controllers/book.controller.js";

import { validate } from "../middleware/validate.middleware.js";

import {
  bookQuerySchema,
  objectIdParamSchema,
} from "../validators/request.validators.js";

import {
  storage,
  fileFilter,
  limits,
} from "../config/gridfs.js";

export const bookRouter = Router();

// Reusable Multer middleware for future
// authorized administrator cover uploads.
export const coverUpload = multer({
  storage,
  fileFilter,
  limits,
});

// List books
bookRouter.get(
  "/",
  validate({
    query: bookQuerySchema,
  }),
  BookController.list,
);

// Retrieve book cover
bookRouter.get(
  "/:id/cover",
  validate({
    params: objectIdParamSchema,
  }),
  BookController.getCover,
);

// Retrieve book details
bookRouter.get(
  "/:id",
  validate({
    params: objectIdParamSchema,
  }),
  BookController.getById,
);

// Cover upload, replacement and deletion must
// not be publicly accessible.
//
// Internal GridFS services are available for
// the book seeding process.
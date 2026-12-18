import type { Request, Response } from "express";
import { pipeline } from "node:stream/promises";
import mongoose from "mongoose";

import { sendResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";

import {
  listBooks,
  getBookById,
  getCoverFromGridFs,
  type BookQuery,
} from "../services/book.service.js";

function getRequestBookId(req: Request): string {
  const id = req.params.id;

  if (
    typeof id !== "string" ||
    !/^[0-9a-f]{24}$/i.test(id)
  ) {
    throw ApiError.badRequest(
      "Invalid book ID",
      "INVALID_BOOK_ID",
    );
  }

  return id;
}

export class BookController {
  // GET /api/v1/books
  public static async list(
    req: Request,
    res: Response,
  ): Promise<void> {
    const query = req.query as unknown as BookQuery;

    const result = await listBooks(query);

    sendResponse({
      res,
      statusCode: 200,
      message: "Books retrieved successfully",
      data: result,
    });
  }

  // GET /api/v1/books/:id
  public static async getById(
    req: Request,
    res: Response,
  ): Promise<void> {
    const id = getRequestBookId(req);

    const book = await getBookById(id);

    sendResponse({
      res,
      statusCode: 200,
      message: "Book retrieved successfully",
      data: book,
    });
  }

  // GET /api/v1/books/:id/cover
  public static async getCover(
    req: Request,
    res: Response,
  ): Promise<void> {
    const id = getRequestBookId(req);

    const cover = await getCoverFromGridFs(
      new mongoose.Types.ObjectId(id),
    );

    res.status(200);

    res.set({
      "Content-Type": cover.contentType,
      "Content-Length": cover.size.toString(),
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "cross-origin",
      "Cache-Control": "public, max-age=300",
    });

    try {
      await pipeline(cover.stream, res);
    } catch (error) {
      if (res.headersSent || res.destroyed) {
        if (!res.destroyed) {
          res.destroy();
        }
        return;
      }

      res.removeHeader("Content-Length");
      res.removeHeader("Content-Type");
      res.removeHeader("Cache-Control");

      throw error;
    }
  }
}
import { describe, it, expect, beforeAll, afterAll } from "@jest/globals";
import express from "express";
import request from "supertest";
import mongoose from "mongoose";

import app from "../../src/app.js";
import { env } from "../../src/config/env.js";
import Book from "../../src/models/Book.js";
import Category from "../../src/models/Category.js";

import {
  connectDatabase,
  disconnectDatabase,
} from "../../src/config/database.js";

import { errorHandler } from "../../src/middleware/error.middleware.js";
import { validate } from "../../src/middleware/validate.middleware.js";
import { bookQuerySchema, objectIdParamSchema } from "../../src/validators/request.validators.js";

// Test-only app for direct validation tests
const testApp = express();
testApp.use(express.json({ limit: "100kb" }));
testApp.get("/books", validate({ query: bookQuerySchema }), (_req, res) =>
  res.json({ success: true, data: _req.query }),
);
testApp.get(
  "/books/:id",
  validate({ params: objectIdParamSchema }),
  (_req, res) => res.json({ success: true, data: { id: _req.params.id } }),
);
testApp.use(errorHandler);

const agent = request(app);

describe("Book Catalog APIs", () => {
  let testBooks: Array<{ _id: mongoose.Types.ObjectId }> = [];

  function getTestBookId(index: number): string {
    const book = testBooks[index];
    if (!book) throw new Error(`Missing test book at index ${index}`);
    return book._id.toString();
  }

  beforeAll(async () => {
    // Ensure database is connected
    await connectDatabase();

    // Create test categories (dynamic — no hardcoded enum)
    await Category.create([
      {
        name: "Fiction",
        slug: "fiction",
        description: "Fiction books",
        isActive: true,
        sortOrder: 1,
      },
      {
        name: "Non-Fiction",
        slug: "non-fiction",
        description: "Non-Fiction books",
        isActive: true,
        sortOrder: 2,
      },
      {
        name: "Academic",
        slug: "academic",
        description: "Academic books",
        isActive: true,
        sortOrder: 3,
      },
      {
        name: "Comics",
        slug: "comics",
        description: "Comics books",
        isActive: true,
        sortOrder: 4,
      },
    ]);

    // Create test books
    const books = await Book.create([
      {
        title: "The Great Gatsby",
        author: "F. Scott Fitzgerald",
        description: "A classic American novel set in the Jazz Age",
        category: "Fiction",
        formats: {
          "Hardcover": { totalCopies: 5, availableCopies: 3 },
          "Paperback": { totalCopies: 10, availableCopies: 7 },
        },
      },
      {
        title: "A Brief History of Time",
        author: "Stephen Hawking",
        description: "Popular science book on cosmology",
        category: "Non-Fiction",
        formats: {
          "Hardcover": { totalCopies: 3, availableCopies: 0 },
          "E-Book": { totalCopies: 20, availableCopies: 15 },
        },
      },
      {
        title: "Introduction to Algorithms",
        author: "Thomas H. Cormen",
        description: "Comprehensive textbook on algorithms",
        category: "Academic",
        formats: {
          "Hardcover": { totalCopies: 2, availableCopies: 2 },
          "Paperback": { totalCopies: 5, availableCopies: 5 },
        },
      },
      {
        title: "Watchmen",
        author: "Alan Moore",
        description: "Groundbreaking graphic novel",
        category: "Comics",
        formats: {
          "Paperback": { totalCopies: 8, availableCopies: 4 },
          "E-Book": { totalCopies: 10, availableCopies: 10 },
        },
      },
      {
        title: "The Catcher in the Rye",
        author: "J.D. Salinger",
        description: "Classic novel about teenage rebellion",
        category: "Fiction",
        formats: {
          "Hardcover": { totalCopies: 4, availableCopies: 0 },
          "Paperback": { totalCopies: 6, availableCopies: 0 },
        },
      },
    ]);
    testBooks = books;
  });

  afterAll(async () => {
    try {
      if (testBooks.length > 0) {
        await Book.deleteMany({ _id: { $in: testBooks.map((b) => b._id) } });
      }
      await Category.deleteMany({
        name: { $in: ["Fiction", "Non-Fiction", "Academic", "Comics"] },
      });
    } finally {
      await disconnectDatabase();
    }
  });

  describe("GET /api/v1/books - List books", () => {
    it("returns paginated books with default pagination", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books`);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        success: true,
        message: "Books retrieved successfully",
        data: {
          books: expect.any(Array),
          pagination: {
            totalItems: expect.any(Number),
            totalPages: expect.any(Number),
            currentPage: 1,
            limit: 10,
          },
        },
      });
      expect(res.body.data.books.length).toBeGreaterThan(0);
    });

    it("returns correct pagination metadata", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?page=1&limit=2`);
      expect(res.status).toBe(200);
      expect(res.body.data.pagination).toMatchObject({
        currentPage: 1,
        limit: 2,
        totalItems: expect.any(Number),
        totalPages: expect.any(Number),
      });
      expect(res.body.data.books.length).toBeLessThanOrEqual(2);
    });

    it("returns page 2 with correct items", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?page=2&limit=2`);
      expect(res.status).toBe(200);
      expect(res.body.data.pagination.currentPage).toBe(2);
      expect(res.body.data.books.length).toBeLessThanOrEqual(2);
    });

    it("searches by title (case-insensitive)", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?search=gatsby`);
      expect(res.status).toBe(200);
      expect(res.body.data.books.some((b: { title: string }) =>
        b.title.toLowerCase().includes("gatsby")
      )).toBe(true);
    });

    it("searches by author (case-insensitive)", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?search=hawking`);
      expect(res.status).toBe(200);
      expect(res.body.data.books.some((b: { author: string }) =>
        b.author.toLowerCase().includes("hawking")
      )).toBe(true);
    });

    it("searches by description (case-insensitive)", async () => {
      // Search by description works via the query filter, but the list endpoint doesn't return description
      const res = await agent.get(`${env.API_PREFIX}/books?search=cosmology`);
      expect(res.status).toBe(200);
      // Should find "A Brief History of Time" which has "cosmology" in description
      expect(res.body.data.books.some((b: { title: string }) =>
        b.title.toLowerCase().includes("history")
      )).toBe(true);
    });

    it("filters by category", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?category=Fiction`);
      expect(res.status).toBe(200);
      expect(res.body.data.books.every((b: { category: string }) =>
        b.category === "Fiction"
      )).toBe(true);
    });

    it("filters by format", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?format=Hardcover`);
      expect(res.status).toBe(200);
      expect(res.body.data.books.every((b: { formats: Record<string, unknown> }) =>
        "Hardcover" in b.formats
      )).toBe(true);
    });

    it("filters by availability=available", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?availability=available`);
      expect(res.status).toBe(200);
      expect(res.body.data.books.every((b: { formats: Record<string, { availableCopies: number }> }) =>
        Object.values(b.formats).some((f) => f.availableCopies > 0)
      )).toBe(true);
    });

    it("filters by availability=all (default)", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?availability=all`);
      expect(res.status).toBe(200);
      // Should return all books regardless of availability
    });

    it("combines category and format filters", async () => {
      const res = await agent.get(
        `${env.API_PREFIX}/books?category=Fiction&format=Hardcover`,
      );
      expect(res.status).toBe(200);
      expect(res.body.data.books.every((b: { category: string; formats: Record<string, unknown> }) =>
        b.category === "Fiction" && "Hardcover" in b.formats
      )).toBe(true);
    });

    it("combines search and category filters", async () => {
      const res = await agent.get(
        `${env.API_PREFIX}/books?search=gatsby&category=Fiction`,
      );
      expect(res.status).toBe(200);
      expect(res.body.data.books.some((b: { title: string; category: string }) =>
        b.title.toLowerCase().includes("gatsby") && b.category === "Fiction"
      )).toBe(true);
    });

    it("combines format and availability=available filters", async () => {
      const res = await agent.get(
        `${env.API_PREFIX}/books?format=Hardcover&availability=available`,
      );
      expect(res.status).toBe(200);
      expect(res.body.data.books.every((b: { formats: Record<string, { availableCopies: number }> }) =>
        "Hardcover" in b.formats && b.formats["Hardcover"].availableCopies > 0
      )).toBe(true);
    });

    it("combines all filters", async () => {
      const res = await agent.get(
        `${env.API_PREFIX}/books?search=history&category=Non-Fiction&format=E-Book&availability=available`,
      );
      expect(res.status).toBe(200);
      // Should find "A Brief History of Time" with E-Book available
      expect(res.body.data.books.some((b: { title: string; category: string; formats: Record<string, { availableCopies: number }> }) =>
        b.title.toLowerCase().includes("history") &&
        b.category === "Non-Fiction" &&
        "E-Book" in b.formats &&
        b.formats["E-Book"].availableCopies > 0
      )).toBe(true);
    });

    it("returns empty results for non-matching search", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?search=nonexistentbook12345`);
      expect(res.status).toBe(200);
      expect(res.body.data.books).toHaveLength(0);
      expect(res.body.data.pagination.totalItems).toBe(0);
    });

    it("rejects an invalid category", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?category=NonExistent`);
      // This should be caught by validation
      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/v1/books/:id - Get book by ID", () => {
    it("returns book details for valid ID", async () => {
      const bookId = getTestBookId(0);
      const res = await agent.get(`${env.API_PREFIX}/books/${bookId}`);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        success: true,
        message: "Book retrieved successfully",
        data: {
          _id: bookId,
          title: "The Great Gatsby",
          author: "F. Scott Fitzgerald",
          description: expect.any(String),
          category: "Fiction",
          formats: expect.any(Object),
        },
      });
      expect(res.body.data.description).toBe("A classic American novel set in the Jazz Age");
    });

    it("returns 400 for invalid ObjectId format", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books/invalid-id`);
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        success: false,
        error: { code: "VALIDATION_ERROR" },
      });
    });

    it("returns 404 for non-existent book ID", async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();
      const res = await agent.get(`${env.API_PREFIX}/books/${nonExistentId}`);
      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({
        success: false,
        error: { code: "BOOK_NOT_FOUND" },
      });
    });

    it("returns all formats with total and available copies", async () => {
      const bookId = getTestBookId(1); // A Brief History of Time
      const res = await agent.get(`${env.API_PREFIX}/books/${bookId}`);
      expect(res.status).toBe(200);
      expect(res.body.data.formats).toMatchObject({
        Hardcover: { totalCopies: 3, availableCopies: 0 },
        "E-Book": { totalCopies: 20, availableCopies: 15 },
      });
    });
  });

  describe("Validation tests (direct middleware)", () => {
    it("book query: accepts valid query params", async () => {
      const res = await request(testApp).get(
        "/books?page=2&limit=5&category=Fiction&format=Hardcover&availability=available&search=test",
      );
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        page: 2,
        limit: 5,
        category: "Fiction",
        format: "Hardcover",
        availability: "available",
        search: "test",
      });
    });

    it("book query: rejects unknown category", async () => {
      const res = await agent.get(
        `${env.API_PREFIX}/books?category=InvalidCategory`,
      );
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("UNKNOWN_CATEGORY");
    });

    it("book query: rejects unknown format", async () => {
      const res = await request(testApp).get("/books?format=InvalidFormat");
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("book query: rejects unknown availability value", async () => {
      const res = await request(testApp).get("/books?availability=invalid");
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("book query: rejects page < 1", async () => {
      const res = await request(testApp).get("/books?page=0");
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("book query: rejects limit > 100", async () => {
      const res = await request(testApp).get("/books?limit=101");
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("book query: rejects limit < 1", async () => {
      const res = await request(testApp).get("/books?limit=0");
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("book query: rejects unexpected extra params (strict)", async () => {
      const res = await request(testApp).get("/books?foo=bar");
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("book query: defaults availability to 'all'", async () => {
      const res = await request(testApp).get("/books?page=1&limit=10");
      expect(res.status).toBe(200);
      expect(res.body.data.availability).toBe("all");
    });

    it("objectId param: accepts valid ObjectId", async () => {
      const validId = new mongoose.Types.ObjectId().toString();
      const res = await request(testApp).get(`/books/${validId}`);
      expect(res.status).toBe(200);
    });

    it("objectId param: rejects invalid ObjectId", async () => {
      const res = await request(testApp).get("/books/not-valid-id");
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("Search input sanitization", () => {
    it("escapes regex special characters in search", async () => {
      // This should not throw or cause regex errors
      const specialChars = "test[.*+?^${}()|[\\]";
      const res = await agent.get(`${env.API_PREFIX}/books?search=${encodeURIComponent(specialChars)}`);
      expect(res.status).toBe(200);
      // Should treat the special characters as literals
    });

    it("handles empty search string", async () => {
      const res = await agent.get(`${env.API_PREFIX}/books?search=`);
      expect(res.status).toBe(200);
    });
  });
});
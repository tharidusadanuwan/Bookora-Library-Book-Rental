import mongoose from "mongoose";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

import {
  connectDatabase,
  disconnectDatabase,
} from "../config/database.js";

import {
  getGridFsBucket,
  detectCoverMimeType,
} from "../config/gridfs.js";

import Book from "../models/Book.js";

import {
  saveBookCover,
} from "../services/book.service.js";

function hash(buffer: Buffer): string {
  return createHash("sha256")
    .update(buffer)
    .digest("hex");
}

async function verifyGridFs(): Promise<void> {
  let bookId: mongoose.Types.ObjectId | undefined;

  try {
    await connectDatabase();

    console.log("PASS: MongoDB connected");

    const imagePath = resolve(
      process.cwd(),
      "../frontend/public/assets/test_cover.png",
    );

    const buffer = await readFile(imagePath);

    const mimeType = detectCoverMimeType(buffer);

    if (!mimeType) {
      throw new Error("Unsupported test image");
    }

    console.log("PASS: Image loaded");
    console.log("Image type:", mimeType);
    console.log("Image size:", buffer.length, "bytes");

    const book = await Book.create({
      title: `GridFS Verification ${Date.now()}`,
      author: "Bookora Test",
      description: "Temporary GridFS verification book",
      category: "Fiction",
      formats: {
        Hardcover: {
          totalCopies: 5,
          availableCopies: 5,
        },
      },
    });

    bookId = book._id;

    console.log("PASS: Temporary book created");
    console.log("Book ID:", bookId.toString());

    const result = await saveBookCover(
      bookId.toString(),
      buffer,
      "test_cover.png",
      mimeType,
    );

    if (!result.success || !result.fileId) {
      throw new Error("Cover upload failed");
    }

    console.log("PASS: Cover uploaded to GridFS");
    console.log("File ID:", result.fileId);

    const updatedBook = await Book.findById(bookId);

    if (
      updatedBook?.coverImageId?.toString() !==
      result.fileId
    ) {
      throw new Error("Cover association failed");
    }

    console.log("PASS: Cover associated with book");

    const bucket = getGridFsBucket();

    const files = await bucket
      .find({
        _id: new mongoose.Types.ObjectId(result.fileId),
      })
      .toArray();

    if (files.length !== 1) {
      throw new Error("GridFS file not found");
    }

    console.log("PASS: GridFS file exists");

    const coverUrl =
      `http://127.0.0.1:8000/api/v1/books/${bookId}/cover`;

    const response = await fetch(coverUrl);

    if (!response.ok) {
      throw new Error(
        `Cover API returned ${response.status}`,
      );
    }

    const downloadedBuffer = Buffer.from(
      await response.arrayBuffer(),
    );

    if (response.headers.get("content-type") !== mimeType) {
      throw new Error("Incorrect response Content-Type");
    }

    console.log("PASS: Correct Content-Type");

    if (hash(buffer) !== hash(downloadedBuffer)) {
      throw new Error("Downloaded image does not match");
    }

    console.log("PASS: Downloaded image matches original");

    console.log("\n==============================");
    console.log("ALL GRIDFS CHECKS PASSED");
    console.log("==============================");

    console.log("\nOpen this URL in your browser:");
    console.log(coverUrl);

    console.log(
      "\nTemporary book retained for browser verification.",
    );
  } catch (error) {
    console.error("GRIDFS VERIFICATION FAILED:", error);

    if (bookId) {
      console.log(
        "Temporary book ID:",
        bookId.toString(),
      );
    }

    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

void verifyGridFs();
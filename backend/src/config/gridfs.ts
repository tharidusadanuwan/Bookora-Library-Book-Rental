import mongoose from "mongoose";
import multer from "multer";
import type { Request } from "express";

import { ApiError } from "../utils/ApiError.js";

export const GRIDFS_BUCKET_NAME = "bookCovers";

export const MAX_COVER_SIZE = 5 * 1024 * 1024;

export const ALLOWED_COVER_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type CoverMimeType =
  (typeof ALLOWED_COVER_TYPES)[number];

// Native MongoDB GridFS bucket
export function getGridFsBucket(): mongoose.mongo.GridFSBucket {
  const connection = mongoose.connection;

  if (connection.readyState !== 1 || !connection.db) {
    throw new ApiError(
      503,
      "Database is not connected",
      "DATABASE_NOT_READY",
    );
  }

  return new mongoose.mongo.GridFSBucket(connection.db, {
    bucketName: GRIDFS_BUCKET_NAME,
  });
}

// Initialize after the database connection is established
export function initGridBucket(): mongoose.mongo.GridFSBucket {
  return getGridFsBucket();
}

export const storage = multer.memoryStorage();

// Validate the declared MIME type before accepting the upload
export function fileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
): void {
  const allowed = ALLOWED_COVER_TYPES.some(
    (type) => type === file.mimetype,
  );

  if (!allowed) {
    cb(
      ApiError.badRequest(
        "Only JPEG, PNG and WebP images are allowed",
        "INVALID_COVER_TYPE",
      ),
    );
    return;
  }

  cb(null, true);
}

// Upload limits
export const limits = {
  fileSize: MAX_COVER_SIZE,
  files: 1,
};

// Reusable Multer middleware for cover uploads
export const coverUpload = multer({
  storage,
  fileFilter,
  limits,
});

// Detect image type using binary signatures
export function detectCoverMimeType(
  buffer: Buffer,
): CoverMimeType | null {
  // JPEG
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // PNG
  const pngSignature = Buffer.from([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
  ]);

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(pngSignature)
  ) {
    return "image/png";
  }

  // WebP
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

// Validate the completed file buffer
export function validateCoverBuffer(
  buffer: Buffer,
  declaredMimeType: string,
): CoverMimeType {
  if (buffer.length === 0) {
    throw ApiError.badRequest(
      "Cover image cannot be empty",
      "EMPTY_COVER_FILE",
    );
  }

  if (buffer.length > MAX_COVER_SIZE) {
    throw ApiError.payloadTooLarge(
      "Cover image must not exceed 5 MB",
      "COVER_FILE_TOO_LARGE",
    );
  }

  const detectedMimeType = detectCoverMimeType(buffer);

  if (!detectedMimeType) {
    throw ApiError.badRequest(
      "Invalid or unsupported image signature",
      "INVALID_COVER_SIGNATURE",
    );
  }

  if (detectedMimeType !== declaredMimeType) {
    throw ApiError.badRequest(
      "Image content does not match its declared type",
      "COVER_TYPE_MISMATCH",
    );
  }

  return detectedMimeType;
}
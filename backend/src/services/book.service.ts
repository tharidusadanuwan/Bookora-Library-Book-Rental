import mongoose from "mongoose";
import { finished } from "node:stream/promises";

import Book, { type BookDocument } from "../models/Book.js";
import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";
import {
  getGridFsBucket,
  validateCoverBuffer,
  ALLOWED_COVER_TYPES,
  MAX_COVER_SIZE,
} from "../config/gridfs.js";
import Category from "../models/Category.js";
import { BOOK_FORMATS } from "../validators/request.validators.js";

export interface BookQuery {
  search?: string;
  category?: string;
  format?: (typeof BOOK_FORMATS)[number];
  availability: "all" | "available";
  page: number;
  limit: number;
}

export interface PaginatedBooksResult {
  books: BookListItem[];
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    limit: number;
  };
}

export interface BookListItem {
  _id: string;
  title: string;
  author: string;
  category: string;
  coverUrl?: string;
  formats: Record<
    string,
    {
      totalCopies: number;
      availableCopies: number;
    }
  >;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookDetail extends BookListItem {
  description: string;
}

export interface GridUploadResult {
  success: boolean;
  fileId?: string;
  filename?: string;
  error?: string;
}

export interface GridDownloadResult {
  success: boolean;
  stream: mongoose.mongo.GridFSBucketReadStream;
  contentType: string;
  size: number;
}

// Validate MongoDB ObjectId
function validateBookId(id: string): mongoose.Types.ObjectId {
  if (!/^[0-9a-f]{24}$/i.test(id)) {
    throw ApiError.badRequest(
      "Invalid book ID",
      "INVALID_BOOK_ID",
    );
  }

  return new mongoose.Types.ObjectId(id);
}

// Convert book document into API response
function toBookListItem(
  book: BookDocument,
): BookListItem {
  const formats: BookListItem["formats"] = {};

  for (const [key, value] of book.formats.entries()) {
    formats[key] = {
      totalCopies: value.totalCopies,
      availableCopies: value.availableCopies,
    };
  }

  return {
    _id: book._id.toString(),
    title: book.title,
    author: book.author,
    category: book.category,
    coverUrl: book.coverImageId
      ? `${env.API_PREFIX}/books/${book._id.toString()}/cover`
      : undefined,
    formats,
    createdAt: book.createdAt,
    updatedAt: book.updatedAt,
  };
}

function toBookDetail(book: BookDocument): BookDetail {
  return {
    ...toBookListItem(book) as BookListItem,
    description: book.description,
  };
}

// Escape regex special characters
function buildSearchFilter(
  search: string,
): Record<string, unknown> {
  const escaped = search.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&",
  );

  const regex = new RegExp(escaped, "i");

  return {
    $or: [
      { title: regex },
      { author: regex },
      { description: regex },
    ],
  };
}

// Build availability filter
function buildAvailabilityFilter(
  availability: "all" | "available",
  format?: (typeof BOOK_FORMATS)[number],
): Record<string, unknown> | null {
  if (availability === "all") {
    return null;
  }

  if (format) {
    return {
      [`formats.${format}.availableCopies`]: {
        $gt: 0,
      },
    };
  }

  return {
    $or: BOOK_FORMATS.map((item) => ({
      [`formats.${item}.availableCopies`]: {
        $gt: 0,
      },
    })),
  };
}

// Format map helper
function formatMapToRecord(
  formats: Map<string, { totalCopies: number; availableCopies: number }>,
): Record<string, { totalCopies: number; availableCopies: number }> {
  const record: Record<string, { totalCopies: number; availableCopies: number }> = {};
  for (const [key, value] of formats.entries()) {
    record[key] = {
      totalCopies: value.totalCopies,
      availableCopies: value.availableCopies,
    };
  }
  return record;
}

// List books with search, filtering and pagination
export async function listBooks(
  query: BookQuery,
): Promise<PaginatedBooksResult> {
  const {
    search,
    category,
    format,
    availability,
    page,
    limit,
  } = query;

  const conditions: Record<string, unknown>[] = [];

  if (search?.trim()) {
    conditions.push(buildSearchFilter(search.trim()));
  }

  if (category) {
    if (/^[0-9a-f]{24}$/i.test(category)) {
      conditions.push({ categoryId: category });
    } else {
      const existingCategory = await Category.findOne({ name: category })
        .select("_id")
        .lean();

      if (!existingCategory) {
        throw ApiError.badRequest(
          `Unknown category "${category}"`,
          "UNKNOWN_CATEGORY",
        );
      }

      conditions.push({ category });
    }
  }

  if (format) {
    conditions.push({
      [`formats.${format}`]: {
        $exists: true,
      },
    });
  }

  const availabilityFilter = buildAvailabilityFilter(
    availability,
    format,
  );

  if (availabilityFilter) {
    conditions.push(availabilityFilter);
  }

  const filter =
    conditions.length > 0
      ? { $and: conditions }
      : {};

  const skip = (page - 1) * limit;

  const [books, totalItems] = await Promise.all([
    Book.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .exec(),

    Book.countDocuments(filter).exec(),
  ]);

  return {
    books: books.map((b) => toBookListItem(b)),
    pagination: {
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page,
      limit,
    },
  };
}

// Retrieve a single book
export async function getBookById(
  id: string,
): Promise<BookDetail> {
  const objectId = validateBookId(id);

  const book = await Book.findById(objectId).exec();

  if (!book) {
    throw ApiError.notFound(
      "Book not found",
      "BOOK_NOT_FOUND",
    );
  }

  return {
    ...toBookDetail(book),
    category: book.category,
  };
}

// Upload validated image buffer to GridFS
export async function uploadCoverToGridFs(
  buffer: Buffer,
  originalname: string,
  mimetype: string | undefined,
): Promise<GridUploadResult> {
  const contentType = validateCoverBuffer(
    buffer,
    mimetype ?? "",
  );

  const bucket = getGridFsBucket();
  const fileId = new mongoose.Types.ObjectId();

  const filename = originalname
    .replace(/[\\/]/g, "_")
    .slice(0, 200) || "cover";

  const uploadStream = bucket.openUploadStreamWithId(
    fileId,
    filename,
    {
      metadata: {
        contentType,
        mimetype: contentType,
      },
    },
  );

  try {
    const completion = finished(uploadStream);

    uploadStream.end(buffer);

    await completion;

    return {
      success: true,
      fileId: fileId.toString(),
      filename,
    };
  } catch (error) {
    try {
      await bucket.delete(fileId);
    } catch (cleanupError) {
      console.error(
        "GridFS upload cleanup failed",
        cleanupError,
      );
    }

    throw error;
  }
}

// Retrieve an unread GridFS image stream
export async function getCoverFromGridFs(
  bookId: mongoose.Types.ObjectId,
): Promise<GridDownloadResult> {
  const book = await Book.findById(bookId).exec();

  if (!book) {
    throw ApiError.notFound(
      "Book not found",
      "BOOK_NOT_FOUND",
    );
  }

  if (!book.coverImageId) {
    throw ApiError.notFound(
      "Book cover not found",
      "COVER_NOT_FOUND",
    );
  }

  const bucket = getGridFsBucket();

  const fileId = new mongoose.Types.ObjectId(
    book.coverImageId.toString(),
  );

  const files = await bucket
    .find({ _id: fileId })
    .limit(1)
    .toArray();

  const file = files[0];

  if (!file) {
    throw ApiError.notFound(
      "Book cover not found",
      "COVER_NOT_FOUND",
    );
  }

  const contentType =
    file.metadata?.contentType ??
    file.metadata?.mimetype;

  if (
    typeof contentType !== "string" ||
    !ALLOWED_COVER_TYPES.some(
      (type) => type === contentType,
    )
  ) {
    throw new ApiError(
      500,
      "Invalid stored cover image type",
      "INVALID_STORED_COVER_TYPE",
    );
  }

  if (
    file.length <= 0 ||
    file.length > MAX_COVER_SIZE
  ) {
    throw new ApiError(
      500,
      "Invalid stored cover image size",
      "INVALID_STORED_COVER_SIZE",
    );
  }

  return {
    success: true,
    stream: bucket.openDownloadStream(fileId),
    contentType,
    size: file.length,
  };
}

// Associate a new cover with a book.
// Also supports replacing an existing cover.
export async function saveBookCover(
  bookId: string,
  buffer: Buffer,
  filename: string,
  mimetype: string,
): Promise<GridUploadResult> {
  const objectId = validateBookId(bookId);

  const book = await Book.findById(objectId).exec();

  if (!book) {
    throw ApiError.notFound(
      "Book not found",
      "BOOK_NOT_FOUND",
    );
  }

  const previousCoverId = book.coverImageId;

  const result = await uploadCoverToGridFs(
    buffer,
    filename,
    mimetype,
  );

  if (!result.fileId) {
    throw new ApiError(
      500,
      "Cover upload failed",
      "COVER_UPLOAD_FAILED",
    );
  }

  const newCoverId = new mongoose.Types.ObjectId(
    result.fileId,
  );

  const bucket = getGridFsBucket();

  try {
    const updated = await Book.updateOne(
      {
        _id: objectId,
        coverImageId: previousCoverId ?? null,
      },
      {
        $set: {
          coverImageId: newCoverId,
        },
      },
    );

    if (updated.matchedCount === 0) {
      throw ApiError.conflict(
        "Book cover changed during upload",
        "COVER_UPDATE_CONFLICT",
      );
    }
  } catch (error) {
    try {
      const current = await Book.findById(objectId).exec();

      if (
        current?.coverImageId?.toString() !==
        newCoverId.toString()
      ) {
        await bucket.delete(newCoverId);
      }
    } catch (cleanupError) {
      console.error(
        "New cover cleanup failed",
        cleanupError,
      );
    }

    throw error;
  }

  if (previousCoverId) {
    try {
      await bucket.delete(
        new mongoose.Types.ObjectId(
          previousCoverId.toString(),
        ),
      );
    } catch (cleanupError) {
      console.error(
        "Previous cover cleanup failed",
        cleanupError,
      );
    }
  }

  return result;
}

// Remove cover reference before deleting its GridFS file
export async function removeCoverFromGridFs(
  bookId: mongoose.Types.ObjectId,
): Promise<{ success: boolean; error?: string }> {
  const book = await Book.findById(bookId).exec();

  if (!book || !book.coverImageId) {
    return {
      success: false,
      error: "Book or cover not found",
    };
  }

  const coverId = new mongoose.Types.ObjectId(
    book.coverImageId.toString(),
  );

  const bucket = getGridFsBucket();

  const updated = await Book.updateOne(
    {
      _id: bookId,
      coverImageId: coverId,
    },
    {
      $unset: {
        coverImageId: 1,
      },
    },
  );

  if (updated.matchedCount === 0) {
    return {
      success: false,
      error: "Book cover changed during removal",
    };
  }

  try {
    await bucket.delete(coverId);
  } catch (cleanupError) {
    console.error(
      "Removed cover cleanup failed",
      cleanupError,
    );

    return {
      success: false,
      error: "Cover reference removed; file cleanup failed",
    };
  }

  return {
    success: true,
  };
}

// Admin: List all books (with full details including inactive)
export async function listAdminBooks(
  query: BookQuery,
): Promise<PaginatedBooksResult> {
  return listBooks(query);
}

// Admin: Get book by ID (full details)
export async function getAdminBookById(
  id: string,
): Promise<{
  success: boolean;
  message: string;
  data: {
    book: BookDetail;
  };
}> {
  const book = await getBookById(id);

  return {
    success: true,
    message: "Book retrieved successfully",
    data: {
      book,
    },
  };
}

// Create book (admin only)
export async function createBook(
  input: {
    title: string;
    author: string;
    description?: string;
    category?: string;
    categoryId?: string;
    formats?: Record<string, { totalCopies: number; availableCopies: number }>;
  },
): Promise<{
  success: boolean;
  message: string;
  data: {
    book: {
      _id: string;
      title: string;
      author: string;
      category: string;
      categoryId?: string;
      coverImageId?: string;
      formats: Record<string, { totalCopies: number; availableCopies: number }>;
      createdAt: Date;
      updatedAt: Date;
    };
  };
}> {
  const { title, author, description, category, categoryId, formats } = input;

  if (!title.trim()) {
    throw ApiError.badRequest(
      "Title is required",
      "BOOK_TITLE_REQUIRED",
    );
  }

  if (!author.trim()) {
    throw ApiError.badRequest(
      "Author is required",
      "BOOK_AUTHOR_REQUIRED",
    );
  }

  let finalCategory: string = category || "Fiction";
  let finalCategoryId: mongoose.Types.ObjectId | null = null;

  if (categoryId) {
    finalCategoryId = new mongoose.Types.ObjectId(categoryId);
    const cat = await Category.findById(categoryId).lean();
    if (!cat) {
      throw ApiError.notFound(
        "Category not found",
        "CATEGORY_NOT_FOUND",
      );
    }
    if (!cat.isActive) {
      throw ApiError.badRequest(
        "Cannot create book with inactive category",
        "CATEGORY_INACTIVE",
      );
    }
    finalCategory = cat.name;
  }

  const formatsMap: Map<string, { totalCopies: number; availableCopies: number }> =
    formats
      ? new Map(Object.entries(formats).map(([key, value]) => [key, value]))
      : new Map([
          ["Hardcover", { totalCopies: 0, availableCopies: 0 }],
          ["Paperback", { totalCopies: 0, availableCopies: 0 }],
          ["E-Book", { totalCopies: 0, availableCopies: 0 }],
        ]);

  const bookData: Record<string, unknown> = {
    title: title.trim(),
    author: author.trim(),
    description: description || "",
    category: finalCategory,
    formats: formatsMap,
    isActive: true,
  };

  if (finalCategoryId) {
    bookData.categoryId = finalCategoryId;
  }

  const book = await Book.create(bookData);

  return {
    success: true,
    message: "Book created successfully",
    data: {
      book: {
        _id: book._id.toString(),
        title: book.title,
        author: book.author,
        category: book.category,
        categoryId: book.categoryId ? book.categoryId.toString() : undefined,
        coverImageId: book.coverImageId ? book.coverImageId.toString() : undefined,
        formats: formatMapToRecord(book.formats),
        createdAt: book.createdAt,
        updatedAt: book.updatedAt,
      },
    },
  };
}

// Update book (admin only)
export async function updateBook(
  id: string,
  input: {
    title?: string;
    author?: string;
    description?: string;
    category?: string;
    categoryId?: string;
    formats?: Record<string, { totalCopies: number; availableCopies: number }>;
  },
): Promise<{
  success: boolean;
  message: string;
  data: {
    book: {
      _id: string;
      title: string;
      author: string;
      category: string;
      categoryId?: string;
      coverImageId?: string;
      formats: Record<string, { totalCopies: number; availableCopies: number }>;
      createdAt: Date;
      updatedAt: Date;
    };
  };
}> {
  const objectId = new mongoose.Types.ObjectId(id);

  const existingBook = await Book.findById(objectId);
  if (!existingBook) {
    throw ApiError.notFound(
      "Book not found",
      "BOOK_NOT_FOUND",
    );
  }

  const { title, author, description, category, categoryId, formats } = input;

  if (title !== undefined && !title.trim()) {
    throw ApiError.badRequest(
      "Title must not be empty",
      "BOOK_TITLE_EMPTY",
    );
  }

  if (author !== undefined && !author.trim()) {
    throw ApiError.badRequest(
      "Author must not be empty",
      "BOOK_AUTHOR_EMPTY",
    );
  }

  if (title !== undefined) {
    existingBook.title = title.trim();
  }

  if (author !== undefined) {
    existingBook.author = author.trim();
  }

  if (description !== undefined) {
    existingBook.description = description;
  }

  if (category !== undefined || categoryId !== undefined) {
    let targetCategory: string = category ?? existingBook.category;
    let targetCategoryId: mongoose.Types.ObjectId | null =
      existingBook.categoryId ?? null;

    if (categoryId) {
      targetCategoryId = new mongoose.Types.ObjectId(categoryId);
      const cat = await Category.findById(categoryId).lean();
      if (!cat) {
        throw ApiError.notFound(
          "Category not found",
          "CATEGORY_NOT_FOUND",
        );
      }
      if (!cat.isActive) {
        throw ApiError.badRequest(
          "Cannot update book with inactive category",
          "CATEGORY_INACTIVE",
        );
      }
      targetCategory = cat.name;
    }

    existingBook.category = targetCategory;
    existingBook.categoryId = targetCategoryId ?? undefined;
  }

  if (formats) {
    existingBook.formats = new Map(Object.entries(formats));
  }

  await existingBook.save();

  return {
    success: true,
    message: "Book updated successfully",
    data: {
      book: {
        _id: existingBook._id.toString(),
        title: existingBook.title,
        author: existingBook.author,
        category: existingBook.category,
        categoryId: existingBook.categoryId ? existingBook.categoryId.toString() : undefined,
        coverImageId: existingBook.coverImageId ? existingBook.coverImageId.toString() : undefined,
        formats: formatMapToRecord(existingBook.formats),
        createdAt: existingBook.createdAt,
        updatedAt: existingBook.updatedAt,
      },
    },
  };
}

// Replace book cover (admin only)
export async function replaceBookCover(
  bookId: string,
  file: Express.Multer.File,
): Promise<{
  success: boolean;
  message: string;
  data: {
    book: {
      _id: string;
      coverImageId?: string;
    };
  };
}> {
  const objectId = validateBookId(bookId);

  const book = await Book.findById(objectId).exec();
  if (!book) {
    throw ApiError.notFound(
      "Book not found",
      "BOOK_NOT_FOUND",
    );
  }

  if (!file) {
    throw ApiError.badRequest(
      "Cover file is required",
      "COVER_FILE_REQUIRED",
    );
  }

  const result = await saveBookCover(
    bookId,
    file.buffer,
    file.originalname,
    file.mimetype,
  );

  return {
    success: true,
    message: "Book cover replaced successfully",
    data: {
      book: {
        _id: book._id.toString(),
        coverImageId: result.fileId,
      },
    },
  };
}

// Update book inventory (admin only)

export async function updateBookInventory(
  bookId: string,
  input: {
    format: string;
    totalCopies?: number;
    availableCopies?: number;
  },
): Promise<{
  success: boolean;
  message: string;
  data: {
    book: {
      _id: string;
      title: string;
      formats: Record<
        string,
        {
          totalCopies: number;
          availableCopies: number;
        }
      >;
    };
  };
}> {
  const objectId = validateBookId(bookId);

  const book = await Book.findById(objectId).exec();

  if (!book) {
    throw ApiError.notFound(
      "Book not found",
      "BOOK_NOT_FOUND",
    );
  }

  const { format, totalCopies, availableCopies } = input;

  // Validate book format.
  if (!BOOK_FORMATS.some((item) => item === format)) {
    throw ApiError.badRequest(
      "Invalid book format",
      "INVALID_BOOK_FORMAT",
    );
  }

  
const existing = book.formats.get(format);

// Add a new format if it does not already exist.
if (!existing) {
  const initialTotal = totalCopies ?? 0;
  const initialAvailable =
    availableCopies ?? initialTotal;

  if (
    !Number.isInteger(initialTotal) ||
    initialTotal < 1 ||
    initialTotal > 10000
  ) {
    throw ApiError.badRequest(
      "Initial stock must be between 1 and 10000 copies",
      "INVALID_INVENTORY_QUANTITY",
    );
  }

  if (initialAvailable !== initialTotal) {
    throw ApiError.badRequest(
      "All newly added copies must initially be available",
      "INVALID_INITIAL_INVENTORY",
    );
  }

  const newInventory = {
    totalCopies: initialTotal,
    availableCopies: initialAvailable,
  };

  book.formats.set(format, newInventory);

  // Validate the hydrated document.
  try {
    await book.validate();
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      throw ApiError.badRequest(
        error.message,
        "INVALID_INVENTORY_QUANTITY",
      );
    }

    throw error;
  }

  const formatPath = `formats.${format}`;

  // Add only the new format.
  // Never overwrite existing format inventory.
  const updatedBook = await Book.findOneAndUpdate(
    {
      _id: objectId,
      [formatPath]: { $exists: false },
    },
    {
      $set: {
        [formatPath]: newInventory,
      },
    },
    {
      returnDocument: "after",
      runValidators: false,
    },
  ).exec();

  if (!updatedBook) {
    throw ApiError.conflict(
      "Book inventory changed. Refresh and try again.",
      "INVENTORY_UPDATE_CONFLICT",
    );
  }

  return {
    success: true,
    message: `${format} format added successfully`,
    data: {
      book: {
        _id: updatedBook._id.toString(),
        title: updatedBook.title,
        formats: formatMapToRecord(updatedBook.formats),
      },
    },
  };
}


  // Preserve original inventory for concurrency protection.
  const oldTotalCopies = existing.totalCopies;
  const oldAvailableCopies = existing.availableCopies;

  const currentUnavailable =
    oldTotalCopies - oldAvailableCopies;

  // Calculate new inventory.
  const newTotalCopies =
    totalCopies ?? oldTotalCopies;

  const newAvailableCopies =
    availableCopies ??
    (newTotalCopies - currentUnavailable);

  // Validate inventory quantities.
  if (
    !Number.isInteger(newTotalCopies) ||
    !Number.isInteger(newAvailableCopies) ||
    newTotalCopies < 0 ||
    newAvailableCopies < 0 ||
    newTotalCopies > 10000 ||
    newAvailableCopies > 10000
  ) {
    throw ApiError.badRequest(
      "Inventory quantities must be whole numbers between 0 and 10000",
      "INVALID_INVENTORY_QUANTITY",
    );
  }

  if (newAvailableCopies > newTotalCopies) {
    throw ApiError.badRequest(
      "Available copies cannot exceed total copies",
      "AVAILABLE_COPIES_EXCEEDS_TOTAL",
    );
  }

  const newUnavailable =
    newTotalCopies - newAvailableCopies;

  // Protect unavailable inventory.
  if (newUnavailable < currentUnavailable) {
    throw ApiError.badRequest(
      "Cannot release unavailable copies through a stock adjustment. Resolve rental records or reconcile inventory first.",
      "INVENTORY_RECONCILIATION_REQUIRED",
    );
  }

  // Update the hydrated document in memory.
  book.formats.set(format, {
    totalCopies: newTotalCopies,
    availableCopies: newAvailableCopies,
  });

  // Run document validation instead of query validation.
  try {
    await book.validate();
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      throw ApiError.badRequest(
        error.message,
        "INVALID_INVENTORY_QUANTITY",
      );
    }

    throw error;
  }

  // Update only the selected format.
  const totalPath = `formats.${format}.totalCopies`;

  const availablePath =
    `formats.${format}.availableCopies`;

  // Atomic update with concurrency protection.
  const updatedBook = await Book.findOneAndUpdate(
    {
      _id: objectId,
      [totalPath]: oldTotalCopies,
      [availablePath]: oldAvailableCopies,
    },
    {
      $set: {
        [totalPath]: newTotalCopies,
        [availablePath]: newAvailableCopies,
      },
    },
    {
      returnDocument: "after",

      // Already validated using book.validate().
      runValidators: false,
    },
  ).exec();

  if (!updatedBook) {
    throw ApiError.conflict(
      "Inventory changed. Refresh the page and try again.",
      "INVENTORY_UPDATE_CONFLICT",
    );
  }

  return {
    success: true,
    message: "Book inventory updated successfully",
    data: {
      book: {
        _id: updatedBook._id.toString(),
        title: updatedBook.title,
        formats: formatMapToRecord(updatedBook.formats),
      },
    },
  };
}


// Update book status (admin only)
export async function updateBookStatus(
  bookId: string,
  input: { isActive: boolean },
): Promise<{
  success: boolean;
  message: string;
  data: {
    book: {
      _id: string;
      title: string;
      isActive: boolean;
    };
  };
}> {
  const objectId = validateBookId(bookId);

  const book = await Book.findById(objectId).exec();
  if (!book) {
    throw ApiError.notFound(
      "Book not found",
      "BOOK_NOT_FOUND",
    );
  }

  const { isActive } = input;

  if (!isActive) {
    const orderCount = await mongoose
      .model("Order")
      .countDocuments({ bookId: book._id });

    if (orderCount > 0) {
      throw ApiError.badRequest(
        "Cannot deactivate book with outstanding rental orders. Prefer deactivation when historical references exist, or cancel outstanding rentals first.",
        "BOOK_HAS_OUTSTANDING_RENTALS",
      );
    }
  }

  book.isActive = isActive;
  await book.save();

  return {
    success: true,
    message: `Book ${isActive ? "activated" : "deactivated"} successfully`,
    data: {
      book: {
        _id: book._id.toString(),
        title: book.title,
        isActive: book.isActive,
      },
    },
  };
}

// Delete book (admin only)
// Prevent destructive deletion if book referenced by rental orders
export async function deleteBook(
  bookId: string,
): Promise<{
  success: boolean;
  message: string;
  data: {
    deleted: boolean;
  };
}> {
  const objectId = validateBookId(bookId);

  const book = await Book.findById(objectId).exec();
  if (!book) {
    throw ApiError.notFound(
      "Book not found",
      "BOOK_NOT_FOUND",
    );
  }

  const orderCount = await mongoose
    .model("Order")
    .countDocuments({ bookId: book._id });

  if (orderCount > 0) {
    book.isActive = false;
    await book.save();

    return {
      success: true,
      message: `Book "${book.title}" has outstanding rental orders. Book deactivated instead of deleted. ${orderCount} rental order(s) reference it.`,
      data: {
        deleted: false,
      },
    };
  }

  if (book.coverImageId) {
    await removeCoverFromGridFs(book.coverImageId);
  }

  await Book.findByIdAndDelete(objectId);

  return {
    success: true,
    message: "Book deleted successfully",
    data: {
      deleted: true,
    },
  };
}

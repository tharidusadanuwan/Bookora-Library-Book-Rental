import {
  useEffect,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import {
  ArrowLeft,
  BookOpen,
  Save,
  LoaderCircle,
  AlertCircle,
  Info,
  CheckCircle,
  RefreshCw,
} from "lucide-react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import { toast } from "sonner";
import { z } from "zod";

import { categoryApi } from "../../api/category.api";
import { bookCreateApi } from "../../api/book-create.api";
import { adminSession } from "../../api/auth.session";

import BookCoverUpload from "../../components/books/BookCoverUpload";
import BookFormatFields from "../../components/books/BookFormatFields";

import {
  DEFAULT_FORMAT_FIELDS,
} from "../../types/book-create.types";

import type {
  BookCreateForm,
  FormatFields,
} from "../../types/book-create.types";

import type {
  BookFormat,
} from "../../types/book.types";

import type {
  Category,
} from "../../types/category.types";

const bookSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Book title must contain at least 2 characters.")
    .max(200, "Book title cannot exceed 200 characters."),

  author: z
    .string()
    .trim()
    .min(2, "Author name must contain at least 2 characters.")
    .max(150, "Author name cannot exceed 150 characters."),

  description: z
    .string()
    .trim()
    .min(10, "Description must contain at least 10 characters.")
    .max(5000, "Description cannot exceed 5000 characters."),

  categoryId: z
    .string()
    .min(1, "Please select a category."),
});

const inputClass = `
  w-full rounded-xl border border-slate-200
  bg-white px-4 py-3 text-sm text-slate-700
  outline-none transition
  placeholder:text-slate-400
  focus:border-[#0f6e6a]
  focus:ring-4 focus:ring-[#0f6e6a]/10
  disabled:cursor-not-allowed
  disabled:bg-slate-50
`;

export default function AddBookPage() {
  const navigate = useNavigate();

  const submissionLock = useRef(false);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [formats, setFormats] =
    useState<FormatFields>(
      DEFAULT_FORMAT_FIELDS,
    );

  const [coverFile, setCoverFile] =
    useState<File | null>(null);

  const [isLoadingCategories, setIsLoadingCategories] =
    useState(true);

  const [categoryError, setCategoryError] =
    useState("");

  const [categoryRefresh, setCategoryRefresh] =
    useState(0);

  const [isSaving, setIsSaving] = useState(false);

  const [error, setError] = useState("");

  const [submitStage, setSubmitStage] =
    useState("");

  const [createdBookId, setCreatedBookId] =
    useState<string | null>(null);

  const hasSession = Boolean(
    adminSession.getToken(),
  );

  const fieldsLocked =
    isSaving || createdBookId !== null;

  // Load active categories from the backend.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      setIsLoadingCategories(true);
      setCategoryError("");

      try {
        const data = await categoryApi.getAll(
          controller.signal,
        );

        if (controller.signal.aborted) return;

        const activeCategories = data
          .filter((category) => category.isActive)
          .sort(
            (a, b) =>
              a.sortOrder - b.sortOrder ||
              a.name.localeCompare(b.name),
          );

        setCategories(activeCategories);
      } catch (error) {
        if (controller.signal.aborted) return;

        setCategoryError(
          error instanceof Error
            ? error.message
            : "Unable to load categories.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingCategories(false);
        }
      }
    }

    void loadCategories();

    return () => controller.abort();
  }, [categoryRefresh]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submissionLock.current) return;

    setError("");

    if (!adminSession.getToken()) {
      setError(
        "Please sign in as an administrator.",
      );

      return;
    }

    if (!coverFile) {
      setError("Please upload a book cover image.");
      return;
    }

    let payload: BookCreateForm | null = null;

    // Validate book information only before creation.
    if (!createdBookId) {
      const result = bookSchema.safeParse({
        title,
        author,
        description,
        categoryId,
      });

      if (!result.success) {
        setError(
          result.error.issues[0]?.message ||
            "Please check your book information.",
        );

        return;
      }

      const validCategory = categories.some(
        (category) =>
          category._id === categoryId &&
          category.isActive,
      );

      if (!validCategory) {
        setError("Please select an active category.");
        return;
      }

      const inventory: BookCreateForm["formats"] =
        {};

      for (const [name, field] of Object.entries(
        formats,
      )) {
        if (!field.enabled) continue;

        if (
          !Number.isInteger(field.totalCopies) ||
          field.totalCopies < 1 ||
          field.totalCopies > 10000
        ) {
          setError(
            `${name} copies must be a whole number between 1 and 10000.`,
          );

          return;
        }

        inventory[name as BookFormat] = {
          totalCopies: field.totalCopies,
          availableCopies: field.totalCopies,
        };
      }

      if (Object.keys(inventory).length === 0) {
        setError(
          "Please select at least one book format.",
        );

        return;
      }

      payload = {
        ...result.data,
        formats: inventory,
      };
    }

    submissionLock.current = true;
    setIsSaving(true);

    let bookId = createdBookId;

    try {
      // Step 1: Create the book record.
      if (!bookId && payload) {
        setSubmitStage("Creating book...");

        const book = await bookCreateApi.create(
          payload,
        );

        bookId = book._id;

        setCreatedBookId(bookId);
      }

      if (!bookId) {
        throw new Error(
          "Unable to determine the book ID.",
        );
      }

      // Step 2: Upload cover to GridFS.
      setSubmitStage("Uploading book cover...");

      await bookCreateApi.uploadCover(
        bookId,
        coverFile,
      );

      toast.success(
        "Book created successfully!",
      );

      navigate("/books", {
        replace: true,
      });

    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to create book.";

      if (bookId) {
        setError(
          `The book was created, but the cover upload failed. ${message} You can retry the cover upload without creating another book.`,
        );
      } else {
        setError(message);
      }
    } finally {
      submissionLock.current = false;
      setIsSaving(false);
      setSubmitStage("");
    }
  }

  function handleCancel() {
    if (isSaving) return;

    if (createdBookId) {
      const confirmed = window.confirm(
        "The book has already been created, but its cover may be missing. Leave this page?",
      );

      if (!confirmed) return;
    } else {
      const hasChanges =
        title.trim() ||
        author.trim() ||
        description.trim() ||
        categoryId ||
        coverFile;

      if (
        hasChanges &&
        !window.confirm(
          "Discard your unsaved book information?",
        )
      ) {
        return;
      }
    }

    navigate("/books");
  }

  return (
    <div className="mx-auto max-w-350 space-y-7">

      {/* Page heading */}
      <div className="flex flex-wrap items-center gap-4">

        <button
          type="button"
          aria-label="Back to all books"
          disabled={isSaving}
          onClick={handleCancel}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-50"
        >
          <ArrowLeft size={21} />
        </button>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0e4b53] sm:text-3xl">
            Add New Book
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Add a new book to your library collection.
          </p>
        </div>

      </div>

      {/* Authentication notice */}
      {!hasSession && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

          <AlertCircle
            size={20}
            className="shrink-0 text-amber-600"
          />

          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-800">
              Administrator sign-in required
            </p>

            <p className="mt-1 text-xs text-amber-700">
              Sign in to load categories and create books.
            </p>
          </div>

          <Link
            to="/login"
            className="rounded-lg bg-[#0f6e6a] px-4 py-2 text-xs font-semibold text-white"
          >
            Sign In
          </Link>

        </div>
      )}

      {/* Partial creation notice */}
      {createdBookId && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">

          <CheckCircle
            size={21}
            className="shrink-0 text-emerald-600"
          />

          <div>
            <p className="text-sm font-semibold text-emerald-800">
              Book record created
            </p>

            <p className="mt-1 text-xs text-emerald-700">
              Book information has been saved.
              Complete the remaining cover upload.
            </p>

            <p className="mt-2 break-all text-xs text-emerald-600">
              Book ID: {createdBookId}
            </p>
          </div>

        </div>
      )}

      {/* Form error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <AlertCircle
            size={20}
            className="shrink-0 text-red-600"
          />

          <p className="text-sm leading-relaxed text-red-700">
            {error}
          </p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6"
      >

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">

          {/* Left column */}
          <div className="min-w-0 space-y-6">

            {/* Book information */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

              <div className="flex items-center gap-3 border-b border-slate-100 p-5">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
                  <BookOpen size={22} />
                </div>

                <div>
                  <h2 className="font-bold text-[#0e4b53]">
                    Book Information
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Enter the basic details of the book.
                  </p>
                </div>

              </div>

              <div className="space-y-5 p-5 sm:p-6">

                {/* Title */}
                <div>
                  <label
                    htmlFor="book-title"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Book Title
                    <span className="ml-1 text-red-500">
                      *
                    </span>
                  </label>

                  <input
                    id="book-title"
                    type="text"
                    required
                    maxLength={200}
                    disabled={fieldsLocked}
                    value={title}
                    onChange={(event) =>
                      setTitle(event.target.value)
                    }
                    placeholder="e.g. Atomic Habits"
                    className={inputClass}
                  />
                </div>

                {/* Author */}
                <div>
                  <label
                    htmlFor="book-author"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Author
                    <span className="ml-1 text-red-500">
                      *
                    </span>
                  </label>

                  <input
                    id="book-author"
                    type="text"
                    required
                    maxLength={150}
                    disabled={fieldsLocked}
                    value={author}
                    onChange={(event) =>
                      setAuthor(event.target.value)
                    }
                    placeholder="e.g. James Clear"
                    className={inputClass}
                  />
                </div>

                {/* Dynamic category */}
                <div>

                  <div className="mb-2 flex items-center justify-between gap-3">

                    <label
                      htmlFor="book-category"
                      className="text-sm font-semibold text-slate-700"
                    >
                      Category
                      <span className="ml-1 text-red-500">
                        *
                      </span>
                    </label>

                    <Link
                      to="/categories"
                      className="text-xs font-semibold text-[#0f6e6a] hover:underline"
                    >
                      Manage Categories
                    </Link>

                  </div>

                  <select
                    id="book-category"
                    required
                    disabled={
                      fieldsLocked ||
                      isLoadingCategories ||
                      Boolean(categoryError)
                    }
                    value={categoryId}
                    onChange={(event) =>
                      setCategoryId(
                        event.target.value,
                      )
                    }
                    className={inputClass}
                  >
                    <option value="">
                      {isLoadingCategories
                        ? "Loading categories..."
                        : "Select a category"}
                    </option>

                    {categories.map((category) => (
                      <option
                        key={category._id}
                        value={category._id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>

                  {categoryError && (
                    <div className="mt-3 flex items-start gap-2 text-xs text-red-600">

                      <AlertCircle
                        size={16}
                        className="shrink-0"
                      />

                      <div className="flex-1">
                        <p>{categoryError}</p>

                        <button
                          type="button"
                          disabled={
                            !hasSession || isSaving
                          }
                          onClick={() =>
                            setCategoryRefresh(
                              (previous) =>
                                previous + 1,
                            )
                          }
                          className="mt-2 inline-flex items-center gap-1 font-semibold text-[#0f6e6a] hover:underline"
                        >
                          <RefreshCw size={13} />
                          Retry
                        </button>
                      </div>

                    </div>
                  )}

                  {!isLoadingCategories &&
                    !categoryError &&
                    categories.length === 0 && (
                      <p className="mt-2 text-xs text-amber-600">
                        No active categories found.
                        Create or activate a category
                        before adding books.
                      </p>
                    )}

                </div>

                {/* Description */}
                <div>

                  <label
                    htmlFor="book-description"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Description
                    <span className="ml-1 text-red-500">
                      *
                    </span>
                  </label>

                  <textarea
                    id="book-description"
                    rows={7}
                    required
                    maxLength={5000}
                    disabled={fieldsLocked}
                    value={description}
                    onChange={(event) =>
                      setDescription(
                        event.target.value,
                      )
                    }
                    placeholder="Write a detailed description of the book..."
                    className={`${inputClass} resize-y leading-relaxed`}
                  />

                  <p className="mt-2 text-right text-xs text-slate-400">
                    {description.length}/5000 characters
                  </p>

                </div>

              </div>

            </section>

            {/* Inventory */}
            <BookFormatFields
              formats={formats}
              onChange={setFormats}
              disabled={fieldsLocked}
            />

          </div>

          {/* Right column */}
          <aside className="space-y-5">

            <BookCoverUpload
              file={coverFile}
              onChange={setCoverFile}
              disabled={isSaving}
            />

            {/* Information panel */}
            <div className="rounded-2xl border border-[#dce8e5] bg-[#eaf2f2] p-5">

              <div className="flex items-center gap-2 text-[#0e4b53]">

                <Info size={20} />

                <h3 className="text-sm font-bold">
                  Publishing Information
                </h3>

              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                New books are saved to the library
                database. Cover images are stored
                using MongoDB GridFS.
              </p>

              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                Ensure that the book information,
                category and inventory quantities
                are correct before creating the book.
              </p>

            </div>

          </aside>

        </div>

        {/* Bottom action bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">

          <div>

            <p className="text-sm font-semibold text-[#0e4b53]">
              {createdBookId
                ? "Complete cover upload"
                : "Ready to add this book?"}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              {createdBookId
                ? "Retry the image upload to finish."
                : "Please review all book information before saving."}
            </p>

          </div>

          <div className="flex flex-wrap items-center gap-3">

            <button
              type="button"
              disabled={isSaving}
              onClick={handleCancel}
              className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                isSaving ||
                !hasSession ||
                (!createdBookId &&
                  (
                    isLoadingCategories ||
                    Boolean(categoryError) ||
                    categories.length === 0
                  ))
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0e4b53] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <Save size={18} />
              )}

              {isSaving
                ? submitStage || "Saving..."
                : createdBookId
                  ? "Retry Cover Upload"
                  : "Create Book"}
            </button>

          </div>

        </div>

      </form>

    </div>
  );
}
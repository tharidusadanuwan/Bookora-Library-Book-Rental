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
  Layers,
  Plus,
  Image,
  RefreshCw,
  Info,
} from "lucide-react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import { toast } from "sonner";
import { z } from "zod";

import { inventoryApi } from "../../api/inventory.api";
import { bookApi } from "../../api/book.api";
import { categoryApi } from "../../api/category.api";
import { bookManageApi } from "../../api/book-manage.api";
import { bookCreateApi } from "../../api/book-create.api";
import { adminSession } from "../../api/auth.session";

import BookCover from "../../components/books/BookCover";
import BookCoverUpload from "../../components/books/BookCoverUpload";

import {
  getBookInventory,
  BOOK_FORMATS,
} from "../../types/book.types";

import type { Book, BookFormat } from "../../types/book.types";
import type { Category } from "../../types/category.types";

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
  focus:border-[#0f6e6a]
  focus:ring-4 focus:ring-[#0f6e6a]/10
  disabled:bg-slate-50
  disabled:cursor-not-allowed
`;

function resolveCategoryId(
  book: Book,
  categories: Category[],
): string {
  if (book.categoryId) {
    return book.categoryId;
  }

  if (typeof book.category === "object") {
    return book.category?._id ?? "";
  }

  const matchedCategory = categories.find(
    (category) =>
      category._id === book.category ||
      category.name === book.category ||
      category.slug === book.category,
  );

  return matchedCategory?._id ?? "";
}

export default function EditBookPage() {
  const { id } = useParams<{ id: string }>();

  const navigate = useNavigate();

  const submissionLock = useRef(false);

  const [addingFormat, setAddingFormat] = useState(false);
  const [newFormat, setNewFormat] = useState<BookFormat | "">("");
  const [initialCopies, setInitialCopies] = useState("5");
  const [formatError, setFormatError] = useState("");
  const [book, setBook] = useState<Book | null>(null);

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [coverFile, setCoverFile] =
    useState<File | null>(null);

  const [isReplacingCover, setIsReplacingCover] =
    useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");

  const [submitStage, setSubmitStage] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const [detailsSaved, setDetailsSaved] =
    useState(false);

  // Load existing book and categories.
  useEffect(() => {
    const controller = new AbortController();

    async function loadBook() {
      setIsLoading(true);
      setLoadError("");
      setError("");

      try {
        if (!id) {
          throw new Error("Invalid book ID.");
        }

        const [bookData, categoryData] =
          await Promise.all([
            bookApi.getById(
              id,
              controller.signal,
            ),
            categoryApi.getAll(
              controller.signal,
            ),
          ]);

        if (controller.signal.aborted) return;

        const sortedCategories = [
          ...categoryData,
        ].sort(
          (a, b) =>
            a.sortOrder - b.sortOrder ||
            a.name.localeCompare(b.name),
        );

        setBook(bookData);
        setCategories(sortedCategories);

        setTitle(bookData.title);
        setAuthor(bookData.author);
        setDescription(
          bookData.description ?? "",
        );

        setCategoryId(
          resolveCategoryId(
            bookData,
            sortedCategories,
          ),
        );

        setCoverFile(null);
        setIsReplacingCover(false);
        setDetailsSaved(false);

      } catch (error) {
        if (controller.signal.aborted) return;

        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load book information.",
        );

      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadBook();

    return () => controller.abort();

  }, [id, refreshKey]);

  // Save updated book information.
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      submissionLock.current ||
      addingFormat ||
      !id ||
      !book
    ) {
      return;
    }

    setError("");

    if (!adminSession.getToken()) {
      setError(
        "Please sign in as an administrator.",
      );

      return;
    }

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

    const selectedCategory = categories.find(
      (category) =>
        category._id === categoryId,
    );

    const originalCategoryId =
      resolveCategoryId(book, categories);

    if (
      !selectedCategory ||
      (
        !selectedCategory.isActive &&
        categoryId !== originalCategoryId
      )
    ) {
      setError(
        "Please select a valid active category.",
      );

      return;
    }

    if (isReplacingCover && !coverFile) {
      setError(
        "Please select a replacement cover image.",
      );

      return;
    }

    submissionLock.current = true;
    setIsSaving(true);

    let informationUpdated = detailsSaved;

    try {
      // Update book information first.
      if (!detailsSaved) {
        setSubmitStage(
          "Updating book information...",
        );

        await bookManageApi.update(
          id,
          result.data,
        );

        informationUpdated = true;
        setDetailsSaved(true);
      }

      // Replace cover only when a new file is selected.
      if (coverFile) {
        setSubmitStage(
          "Uploading new cover...",
        );

        await bookCreateApi.uploadCover(
          id,
          coverFile,
        );
      }

      toast.success(
        "Book updated successfully.",
      );

      navigate("/books", {
        replace: true,
      });

    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to update book.";

      if (informationUpdated && coverFile) {
        setError(
          `Book information was saved, but the cover upload failed. ${message} You can retry the cover upload.`,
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

  async function handleAddFormat() {
    if (!id || !book || submissionLock.current || !newFormat) return;
    const quantity = Number(initialCopies);
    if (book.formats?.[newFormat] || !BOOK_FORMATS.some((format) => format === newFormat)) {
      setFormatError("Select a format that is not already registered.");
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000) {
      setFormatError("Enter a whole number between 1 and 10000.");
      return;
    }
    submissionLock.current = true;
    setIsSaving(true);
    setFormatError("");
    setSubmitStage("Adding format...");
    try {
      // Refresh before writing to avoid using an outdated format list.
      const latest = await bookApi.getById(id);
      if (latest.formats?.[newFormat]) {
        setBook(latest);
        setAddingFormat(false);
        toast.error("This format already exists. Use Manage Inventory.");
        return;
      }
      await inventoryApi.updateStock(id, {
        format: newFormat,
        totalCopies: quantity,
      });
      setAddingFormat(false);
      setNewFormat("");
      toast.success(`${newFormat} added successfully.`);
      // Refresh inventory without resetting unsaved metadata or cover edits.
      try {
        setBook(await bookApi.getById(id));
      } catch {
        setFormatError("Format saved, but inventory refresh failed. Reopen this book to see the latest stock.");
      }
    } catch (err) {
      setFormatError(err instanceof Error ? err.message : "Unable to add format.");
    } finally {
      submissionLock.current = false;
      setIsSaving(false);
      setSubmitStage("");
    }
  }

  function handleCancel() {
    if (isSaving) return;

    const hasChanges =
      book &&
      (
        title !== book.title ||
        author !== book.author ||
        description !==
          (book.description ?? "") ||
        categoryId !==
          resolveCategoryId(book, categories) ||
        coverFile !== null
      );

    if (
      hasChanges &&
      !window.confirm(
        detailsSaved
          ? "Book information has already been saved. Leave without completing the cover upload?"
          : "Discard your unsaved changes?",
      )
    ) {
      return;
    }

    navigate("/books");
  }

  // Loading state.
  if (isLoading) {
    return (
      <div className="flex min-h-100 flex-col items-center justify-center gap-4">

        <LoaderCircle
          size={36}
          className="animate-spin text-[#0f6e6a]"
        />

        <p className="text-sm text-slate-500">
          Loading book information...
        </p>

      </div>
    );
  }

  // Loading error state.
  if (loadError || !book) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center">

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertCircle size={30} />
        </div>

        <h1 className="text-xl font-bold text-[#0e4b53]">
          Unable to load book
        </h1>

        <p className="mt-3 text-sm text-slate-500">
          {loadError || "Book not found."}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">

          <Link
            to="/books"
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600"
          >
            Back to Books
          </Link>

          {!adminSession.getToken() ? (
            <Link
              to="/login"
              className="rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-semibold text-white"
            >
              Sign In
            </Link>
          ) : (
            <button
              type="button"
              onClick={() =>
                setRefreshKey(
                  (previous) => previous + 1,
                )
              }
              className="flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-semibold text-white"
            >
              <RefreshCw size={17} />

              Try Again
            </button>
          )}

        </div>

      </div>
    );
  }

  const inventory = getBookInventory(book);
  const missingFormats = BOOK_FORMATS.filter((format) => !book.formats?.[format]);

  const fieldsLocked =
    isSaving || detailsSaved;

  const originalCategoryId =
    resolveCategoryId(book, categories);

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
            Edit Book
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Update your library book information.
          </p>
        </div>

      </div>

      {/* Error message */}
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

      {/* Partial update notice */}
      {detailsSaved && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Book information has been saved.
          Complete the remaining cover upload.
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
                    Update the basic details of this book.
                  </p>
                </div>

              </div>

              <div className="space-y-5 p-5 sm:p-6">

                {/* Title */}
                <div>

                  <label
                    htmlFor="edit-book-title"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Book Title *
                  </label>

                  <input
                    id="edit-book-title"
                    type="text"
                    required
                    maxLength={200}
                    value={title}
                    disabled={fieldsLocked}
                    onChange={(event) =>
                      setTitle(event.target.value)
                    }
                    className={inputClass}
                  />

                </div>

                {/* Author */}
                <div>

                  <label
                    htmlFor="edit-book-author"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Author *
                  </label>

                  <input
                    id="edit-book-author"
                    type="text"
                    required
                    maxLength={150}
                    value={author}
                    disabled={fieldsLocked}
                    onChange={(event) =>
                      setAuthor(event.target.value)
                    }
                    className={inputClass}
                  />

                </div>

                {/* Category */}
                <div>

                  <div className="mb-2 flex items-center justify-between">

                    <label
                      htmlFor="edit-book-category"
                      className="text-sm font-semibold text-slate-700"
                    >
                      Category *
                    </label>

                    <Link
                      to="/categories"
                      className="text-xs font-semibold text-[#0f6e6a] hover:underline"
                    >
                      Manage Categories
                    </Link>

                  </div>

                  <select
                    id="edit-book-category"
                    required
                    value={categoryId}
                    disabled={fieldsLocked}
                    onChange={(event) =>
                      setCategoryId(
                        event.target.value,
                      )
                    }
                    className={inputClass}
                  >

                    <option value="">
                      Select a category
                    </option>

                    {categories
                      .filter(
                        (category) =>
                          category.isActive ||
                          category._id ===
                            originalCategoryId,
                      )
                      .map((category) => (
                        <option
                          key={category._id}
                          value={category._id}
                        >
                          {category.name}

                          {!category.isActive
                            ? " (Inactive)"
                            : ""}
                        </option>
                      ))}

                  </select>

                </div>

                {/* Description */}
                <div>

                  <label
                    htmlFor="edit-book-description"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Description *
                  </label>

                  <textarea
                    id="edit-book-description"
                    rows={7}
                    required
                    maxLength={5000}
                    value={description}
                    disabled={fieldsLocked}
                    onChange={(event) =>
                      setDescription(
                        event.target.value,
                      )
                    }
                    className={`${inputClass} resize-y leading-relaxed`}
                  />

                  <p className="mt-2 text-right text-xs text-slate-400">
                    {description.length}/5000 characters
                  </p>

                </div>

              </div>

            </section>

            {/* Current inventory */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

              <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-5">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
                  <Layers size={22} />
                </div>

                <div className="flex-1">

                  <h2 className="font-bold text-[#0e4b53]">
                    Current Inventory
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Existing inventory by book format.
                  </p>

                </div>

                <button
                  type="button"
                  disabled={isSaving || missingFormats.length === 0 || addingFormat}
                  onClick={() => {
                    setNewFormat(missingFormats[0] ?? "");
                    setInitialCopies("5");
                    setFormatError("");
                    setAddingFormat(true);
                  }}
                  className="flex items-center gap-2 rounded-lg bg-[#0f6e6a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0e4b53] disabled:opacity-50"
                >
                  <Plus size={16} /> Add Format
                </button>

                <Link
                  to="/inventory"
                  className="rounded-lg border border-[#c4d7d1] px-4 py-2 text-xs font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2]"
                >
                  Manage Inventory
                </Link>

              </div>

              <div className="space-y-5 p-5">

                <div className="grid gap-3 sm:grid-cols-3">

                  {[
                    {
                      label: "Total Copies",
                      value: inventory.totalCopies,
                    },
                    {
                      label: "Available Copies",
                      value: inventory.availableCopies,
                    },
                    {
                      label: "Unavailable Copies",
                      value:
                        inventory.totalCopies -
                        inventory.availableCopies,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-[#dce8e5] bg-[#f5f9f8] p-4"
                    >

                      <p className="text-2xl font-bold text-[#0e4b53]">
                        {item.value}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {item.label}
                      </p>

                    </div>
                  ))}

                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">

                  <table className="w-full whitespace-nowrap text-left text-sm">

                    <thead className="bg-[#f5f7f8] text-xs font-semibold text-slate-500">
                      <tr>
                        <th className="px-4 py-3">
                          Format
                        </th>
                        <th className="px-4 py-3">
                          Total
                        </th>
                        <th className="px-4 py-3">
                          Available
                        </th>
                        <th className="px-4 py-3">
                          Unavailable
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">

                      {Object.entries(
                        book.formats ?? {},
                      ).map(([format, stock]) => (
                        <tr key={format}>

                          <td className="px-4 py-4 font-semibold text-[#0e4b53]">
                            {format}
                          </td>

                          <td className="px-4 py-4 text-slate-600">
                            {stock.totalCopies}
                          </td>

                          <td className="px-4 py-4 font-semibold text-[#0f6e6a]">
                            {stock.availableCopies}
                          </td>

                          <td className="px-4 py-4 text-slate-600">
                            {stock.totalCopies -
                              stock.availableCopies}
                          </td>

                        </tr>
                      ))}

                    </tbody>

                  </table>

                </div>

                {addingFormat && (
                  <div className="space-y-4 rounded-xl border border-[#c4d7d1] bg-[#f5f9f8] p-4">
                    <h3 className="font-semibold text-[#0e4b53]">Add New Book Format</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="new-book-format" className="mb-2 block text-sm font-semibold text-slate-700">Book Format</label>
                        <select id="new-book-format" value={newFormat} disabled={isSaving} onChange={(event) => setNewFormat(event.target.value as BookFormat)} className={inputClass}>
                          {missingFormats.map((format) => <option key={format} value={format}>{format}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="initial-stock" className="mb-2 block text-sm font-semibold text-slate-700">Initial Stock Quantity</label>
                        <input id="initial-stock" type="number" min={1} max={10000} step={1} value={initialCopies} disabled={isSaving} onChange={(event) => setInitialCopies(event.target.value)} className={inputClass} />
                      </div>
                    </div>
                    <p className="text-xs text-slate-500">All initial copies will be available. Adding a format saves inventory immediately, separately from book details.</p>
                    <div className="flex justify-end gap-2">
                      <button type="button" disabled={isSaving} onClick={() => { setAddingFormat(false); setFormatError(""); }} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">Cancel</button>
                      <button type="button" disabled={isSaving || !newFormat || !Number.isInteger(Number(initialCopies)) || Number(initialCopies) < 1 || Number(initialCopies) > 10000} onClick={() => void handleAddFormat()} className="rounded-lg bg-[#0f6e6a] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{isSaving ? "Saving..." : "Add Format"}</button>
                    </div>
                  </div>
                )}
                {formatError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{formatError}</p>}

                <div className="flex items-start gap-2 rounded-xl bg-[#eaf2f2] p-4">

                  <Info
                    size={18}
                    className="shrink-0 text-[#0f6e6a]"
                  />

                  <p className="text-xs leading-relaxed text-slate-600">
                    Inventory quantities are managed
                    separately to protect existing
                    customer rentals.
                  </p>

                </div>

              </div>

            </section>

          </div>

          {/* Right column */}
          <aside className="space-y-5">

            {/* Current cover */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

              <div className="flex items-center gap-3 border-b border-slate-100 p-5">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
                  <Image size={21} />
                </div>

                <div>
                  <h2 className="font-bold text-[#0e4b53]">
                    Current Book Cover
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Existing library cover image.
                  </p>
                </div>

              </div>

              <div className="space-y-4 p-5">

                <BookCover
                  book={book}
                  className="mx-auto aspect-2/3 w-full max-w-65"
                />

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    setIsReplacingCover(true)
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#c4d7d1] px-4 py-3 text-sm font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-50"
                >
                  <RefreshCw size={17} />

                  Replace Cover
                </button>

                <p className="text-center text-xs text-slate-400">
                  Keep the current cover or upload
                  a replacement image.
                </p>

              </div>

            </section>

            {/* New cover upload */}
            {isReplacingCover && (
              <div className="space-y-3">

                <BookCoverUpload
                  file={coverFile}
                  onChange={setCoverFile}
                  disabled={isSaving}
                />

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    setCoverFile(null);
                    setIsReplacingCover(false);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Keep Existing Cover
                </button>

              </div>
            )}

            {/* Book metadata */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5">

              <h3 className="text-sm font-bold text-[#0e4b53]">
                Book Metadata
              </h3>

              <div className="mt-4 space-y-4 text-xs">

                <div>
                  <p className="text-slate-400">
                    Book ID
                  </p>

                  <p className="mt-1 break-all font-medium text-slate-600">
                    {book._id}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">
                    Created Date
                  </p>

                  <p className="mt-1 font-medium text-slate-600">
                    {new Date(
                      book.createdAt,
                    ).toLocaleDateString("en-GB")}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">
                    Last Updated
                  </p>

                  <p className="mt-1 font-medium text-slate-600">
                    {new Date(
                      book.updatedAt,
                    ).toLocaleDateString("en-GB")}
                  </p>
                </div>

              </div>

            </section>

          </aside>

        </div>

        {/* Bottom action bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">

          <div>

            <p className="text-sm font-semibold text-[#0e4b53]">
              Save book changes
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Review the updated information before saving.
            </p>

          </div>

          <div className="flex flex-wrap gap-3">

            <button
              type="button"
              disabled={isSaving}
              onClick={handleCancel}
              className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving || addingFormat}
              className="flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53] disabled:cursor-not-allowed disabled:opacity-50"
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
                : detailsSaved && coverFile
                  ? "Retry Cover Upload"
                  : "Save Changes"}

            </button>

          </div>

        </div>

      </form>

    </div>
  );
}

import {
  useEffect,
  useState,
} from "react";

import {
  BookOpen,
  BookCheck,
  BookX,
  Layers,
  Plus,
  Search,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import { bookManageApi } from "../../api/book-manage.api";

import DeleteBookModal from "../../components/books/DeleteBookModal";

import { toast } from "sonner";

import { bookApi } from "../../api/book.api";
import { categoryApi } from "../../api/category.api";
import { adminSession } from "../../api/auth.session";

import BookTable from "../../components/books/BookTable";
import BookDetailsModal from "../../components/books/BookDetailsModal";

import {
  BOOK_FORMATS,
  getBookInventory,
} from "../../types/book.types";

import type {
  Book,
  BookFormat,
  BookAvailability,
  BookPagination,
} from "../../types/book.types";

import type {
  Category,
} from "../../types/category.types";

const PAGE_SIZE = 10;

const selectClass = `
  h-12 rounded-xl border border-slate-200
  bg-white px-4 text-sm text-slate-600
  outline-none focus:border-[#0f6e6a]
`;

export default function BooksPage() {
  const navigate = useNavigate();

  const [deletingBook, setDeletingBook] =
    useState<Book | null>(null);
  const [books, setBooks] = useState<Book[]>([]);

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [pagination, setPagination] =
    useState<BookPagination>({
      totalItems: 0,
      totalPages: 0,
      currentPage: 1,
      limit: PAGE_SIZE,
    });

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [category, setCategory] = useState("");

  const [format, setFormat] =
    useState<BookFormat | "">("");

  const [availability, setAvailability] =
    useState<BookAvailability>("all");

  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState("");

  const [categoryError, setCategoryError] =
    useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedBook, setSelectedBook] =
    useState<Book | null>(null);

  const hasSession = Boolean(adminSession.getToken());

  // Debounce search requests.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  // Load dynamic categories.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const data = await categoryApi.getAll(
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setCategories(data);
          setCategoryError("");
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        setCategoryError(
          error instanceof Error
            ? error.message
            : "Unable to load categories.",
        );
      }
    }

    void loadCategories();

    return () => controller.abort();
  }, [refreshKey]);

  // Load books whenever filters or page change.
  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      setIsLoading(true);
      setError("");

      try {
        const data = await bookApi.getAll(
          {
            search: debouncedSearch,
            category: category || undefined,
            format: format || undefined,
            availability,
            page,
            limit: PAGE_SIZE,
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setBooks(data.books);
        setPagination(data.pagination);

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load library books.",
        );

      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadBooks();

    return () => controller.abort();

  }, [
    debouncedSearch,
    category,
    format,
    availability,
    page,
    refreshKey,
  ]);

  // Statistics for the currently loaded page.
  const availableBooks = books.filter(
    (book) =>
      getBookInventory(book).availableCopies > 0,
  ).length;

  const outOfStockBooks =
    books.length - availableBooks;

  const availableCopies = books.reduce(
    (total, book) =>
      total + getBookInventory(book).availableCopies,
    0,
  );

  const statistics = [
    {
      title: "Matching Books",
      value: pagination.totalItems,
      icon: BookOpen,
      color: "bg-[#eaf2f2] text-[#0f6e6a]",
      description: "All matching records",
    },
    {
      title: "Available Books",
      value: availableBooks,
      icon: BookCheck,
      color: "bg-emerald-50 text-emerald-700",
      description: "Current page",
    },
    {
      title: "Out of Stock",
      value: outOfStockBooks,
      icon: BookX,
      color: "bg-red-50 text-red-600",
      description: "Current page",
    },
    {
      title: "Available Copies",
      value: availableCopies,
      icon: Layers,
      color: "bg-blue-50 text-blue-700",
      description: "Current page",
    },
  ];

  function handleRefresh() {
    setRefreshKey((previous) => previous + 1);
  }

  function handleClearFilters() {
    setSearch("");
    setDebouncedSearch("");
    setCategory("");
    setFormat("");
    setAvailability("all");
    setPage(1);
  }

  function handleEdit(book: Book) {
    setSelectedBook(null);
    navigate(`/books/${encodeURIComponent(book._id)}/edit`);
  }

  function handleDelete(book: Book) {
    setSelectedBook(null);
    setDeletingBook(book);
  }

  async function handleConfirmDelete() {
    if (!deletingBook) return;

    await bookManageApi.remove(deletingBook._id);

    toast.success(
      `"${deletingBook.title}" was deleted successfully.`,
    );

    setDeletingBook(null);

    if (books.length === 1 && page > 1) {
      setPage((previous) => Math.max(1, previous - 1));
    }

    setRefreshKey((previous) => previous + 1);
  }

  const hasFilters = Boolean(
    search ||
      category ||
      format ||
      availability !== "all",
  );

  const totalPages = Math.max(
    1,
    pagination.totalPages,
  );

  const firstItem =
    pagination.totalItems === 0
      ? 0
      : (pagination.currentPage - 1) *
          pagination.limit +
        1;

  const lastItem = Math.min(
    pagination.currentPage * pagination.limit,
    pagination.totalItems,
  );

  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, index) =>
      Math.max(
        1,
        Math.min(page - 2, totalPages - 4),
      ) + index,
  );

  return (
    <div className="mx-auto max-w-400 space-y-7">

      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0e4b53] sm:text-3xl">
            All Books
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage your library collection and book availability.
          </p>
        </div>

        <Link
          to="/books/add"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0e4b53]"
        >
          <Plus size={19} />

          Add New Book
        </Link>

      </div>

      {/* Statistics cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >

              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.color}`}
              >
                <Icon size={23} />
              </div>

              <p className="mt-5 text-3xl font-bold text-[#0e4b53]">
                {isLoading || error
                  ? "—"
                  : item.value}
              </p>

              <p className="mt-2 text-sm font-medium text-slate-600">
                {item.title}
              </p>

              <p className="mt-1 text-[11px] text-slate-400">
                {item.description}
              </p>

            </div>
          );
        })}

      </div>

      {/* Library management table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        {/* Table heading */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">

          <div>
            <h2 className="text-lg font-bold text-[#0e4b53]">
              Library Collection
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Browse and manage your registered books.
            </p>
          </div>

          <button
            type="button"
            title="Refresh books"
            aria-label="Refresh books"
            disabled={isLoading || !hasSession}
            onClick={handleRefresh}
            className="rounded-xl border border-slate-200 p-3 text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={
                isLoading ? "animate-spin" : ""
              }
            />
          </button>

        </div>

        {/* Search and filters */}
        <div className="space-y-4 px-6 pb-6">

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <SlidersHorizontal size={15} />

            Search & Filters
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">

            {/* Search */}
            <div className="relative">

              <Search
                size={19}
                className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                aria-label="Search books"
                placeholder="Search title or author..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="h-12 w-full rounded-xl border border-slate-200 pr-4 pl-12 text-sm outline-none focus:border-[#0f6e6a] focus:ring-4 focus:ring-[#0f6e6a]/10"
              />

            </div>

            {/* Dynamic categories */}
            <select
              aria-label="Filter book category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All Categories</option>

              {categories.map((item) => (
                <option
                  key={item._id}
                  value={item.name}
                >
                  {item.name}
                  {!item.isActive ? " (Inactive)" : ""}
                </option>
              ))}
            </select>

            {/* Formats */}
            <select
              aria-label="Filter book format"
              value={format}
              onChange={(event) => {
                setFormat(
                  event.target.value as BookFormat | "",
                );

                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All Formats</option>

              {BOOK_FORMATS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            {/* Availability */}
            <select
              aria-label="Filter availability"
              value={availability}
              onChange={(event) => {
                setAvailability(
                  event.target.value as BookAvailability,
                );

                setPage(1);
              }}
              className={selectClass}
            >
              <option value="all">
                All Availability
              </option>

              <option value="available">
                Available Only
              </option>
            </select>

          </div>

          {categoryError && hasSession && (
            <p className="text-xs text-amber-600">
              Category filters unavailable: {categoryError}
            </p>
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-semibold text-[#0f6e6a] hover:underline"
            >
              Clear All Filters
            </button>
          )}

        </div>

        {/* Error state */}
        {error && (
          <div
            role="alert"
            className="mx-6 mb-6 flex flex-wrap items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
          >

            <AlertCircle
              size={20}
              className="shrink-0 text-amber-600"
            />

            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-800">
                Unable to load books
              </p>

              <p className="mt-1 text-xs text-amber-700">
                {error}
              </p>
            </div>

            {!hasSession ? (
              <Link
                to="/login"
                className="rounded-lg bg-[#0f6e6a] px-4 py-2 text-xs font-semibold text-white"
              >
                Sign In
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleRefresh}
                className="rounded-lg border border-amber-300 px-4 py-2 text-xs font-semibold text-amber-800"
              >
                Try Again
              </button>
            )}

          </div>
        )}

        {/* Book table */}
        {!error && (
          <BookTable
            books={books}
            isLoading={isLoading}
            onView={setSelectedBook}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-6 py-5">

          <p className="text-xs text-slate-500">
            {isLoading || error
              ? "Book data unavailable"
              : `Showing ${firstItem}–${lastItem} of ${pagination.totalItems} books`}
          </p>

          {!error &&
            !isLoading &&
            pagination.totalItems > 0 && (

            <div className="flex items-center gap-1.5">

              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() =>
                  setPage((previous) =>
                    Math.max(1, previous - 1),
                  )
                }
                className="rounded-lg border border-slate-200 p-2.5 text-slate-600 hover:bg-[#eaf2f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={17} />
              </button>

              {pageNumbers.map((number) => (
                <button
                  key={number}
                  type="button"
                  aria-current={
                    page === number ? "page" : undefined
                  }
                  onClick={() => setPage(number)}
                  className={`
                    h-9 min-w-9 rounded-lg px-3
                    text-sm font-semibold transition
                    ${
                      page === number
                        ? "bg-[#0f6e6a] text-white"
                        : "border border-slate-200 text-slate-600 hover:bg-[#eaf2f2]"
                    }
                  `}
                >
                  {number}
                </button>
              ))}

              <button
                type="button"
                aria-label="Next page"
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((previous) =>
                    Math.min(totalPages, previous + 1),
                  )
                }
                className="rounded-lg border border-slate-200 p-2.5 text-slate-600 hover:bg-[#eaf2f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={17} />
              </button>

            </div>
          )}

        </div>

      </section>

      {/* Book details modal */}
      {selectedBook && (
        <BookDetailsModal
          key={selectedBook._id}
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
          onEdit={handleEdit}
        />
      )}

      {/* Delete book confirmation modal */}
      {deletingBook && (
        <DeleteBookModal
          key={deletingBook._id}
          book={deletingBook}
          onClose={() => setDeletingBook(null)}
          onConfirm={handleConfirmDelete}
        />
      )}

    </div>
  );
}
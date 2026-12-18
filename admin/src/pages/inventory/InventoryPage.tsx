import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Layers,
  BookCheck,
  BookOpen,
  AlertTriangle,
  AlertCircle,
  Search,
  RefreshCw,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  PackageOpen,
  Pencil,
} from "lucide-react";

import { Link } from "react-router-dom";
import { toast } from "sonner";

import { bookApi } from "../../api/book.api";
import { categoryApi } from "../../api/category.api";
import { inventoryApi } from "../../api/inventory.api";
import { adminSession } from "../../api/auth.session";

import BookCover from "../../components/books/BookCover";

import AdjustStockModal from "../../components/inventory/AdjustStockModal";

import {
  BOOK_FORMATS,
  getCategoryName,
} from "../../types/book.types";

import type {
  Book,
  BookFormat,
  BookPagination,
} from "../../types/book.types";

import type {
  Category,
} from "../../types/category.types";

import {
  getStockStatus,
  getStockLabel,
  getStockColor,
} from "../../types/inventory.types";

import type {
  InventoryRow,
  StockStatus,
} from "../../types/inventory.types";

const PAGE_SIZE = 10;

const selectClass = `
  h-12 w-full rounded-xl
  border border-slate-200 bg-white
  px-4 text-sm text-slate-600
  outline-none focus:border-[#0f6e6a]
`;

export default function InventoryPage() {
  const [books, setBooks] =
    useState<Book[]>([]);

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

  const [category, setCategory] =
    useState("");

  const [format, setFormat] =
    useState<BookFormat | "">("");

  const [stockStatus, setStockStatus] =
    useState<StockStatus | "all">("all");

  const [page, setPage] = useState(1);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] = useState("");

  const [categoryError, setCategoryError] =
    useState("");

  const [selectedItem, setSelectedItem] =
    useState<InventoryRow | null>(null);

  const hasSession = Boolean(
    adminSession.getToken(),
  );

  // Debounce search.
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

        if (controller.signal.aborted) return;

        setCategories(data);
        setCategoryError("");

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

  // Load paginated books.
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
            availability: "all",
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
            : "Unable to load inventory.",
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
    page,
    refreshKey,
  ]);

  // Convert each book format into an inventory row.
  const inventoryRows = useMemo(() => {
    const rows: InventoryRow[] = [];

    for (const book of books) {
      for (const bookFormat of BOOK_FORMATS) {
        if (format && format !== bookFormat) {
          continue;
        }

        const stock = book.formats?.[bookFormat];

        if (!stock) continue;

        rows.push({
          book,
          format: bookFormat,
          totalCopies: stock.totalCopies,
          availableCopies: stock.availableCopies,

          unavailableCopies:
            stock.totalCopies -
            stock.availableCopies,

          status: getStockStatus(
            stock.availableCopies,
          ),
        });
      }
    }

    return rows;

  }, [books, format]);

  // Stock status filter for the loaded page.
  const filteredRows = useMemo(() => {
    if (stockStatus === "all") {
      return inventoryRows;
    }

    return inventoryRows.filter(
      (item) => item.status === stockStatus,
    );

  }, [inventoryRows, stockStatus]);

  // Inventory statistics for the loaded page.
  const statistics = useMemo(() => {
    const totalCopies = inventoryRows.reduce(
      (total, item) =>
        total + item.totalCopies,
      0,
    );

    const availableCopies = inventoryRows.reduce(
      (total, item) =>
        total + item.availableCopies,
      0,
    );

    const unavailableCopies = inventoryRows.reduce(
      (total, item) =>
        total + item.unavailableCopies,
      0,
    );

    const lowStock = inventoryRows.filter(
      (item) => item.status === "low-stock",
    ).length;

    const outOfStock = inventoryRows.filter(
      (item) => item.status === "out-of-stock",
    ).length;

    return [
      {
        title: "Total Copies",
        value: totalCopies,
        icon: Layers,
        color: "bg-[#eaf2f2] text-[#0f6e6a]",
      },
      {
        title: "Available Copies",
        value: availableCopies,
        icon: BookCheck,
        color: "bg-emerald-50 text-emerald-700",
      },
      {
        title: "Unavailable Copies",
        value: unavailableCopies,
        icon: BookOpen,
        color: "bg-blue-50 text-blue-700",
      },
      {
        title: "Low Stock Formats",
        value: lowStock,
        icon: AlertTriangle,
        color: "bg-amber-50 text-amber-700",
      },
      {
        title: "Out of Stock Formats",
        value: outOfStock,
        icon: PackageOpen,
        color: "bg-red-50 text-red-600",
      },
    ];

  }, [inventoryRows]);

  function handleRefresh() {
    setRefreshKey(
      (previous) => previous + 1,
    );
  }

  function handleClearFilters() {
    setSearch("");
    setDebouncedSearch("");
    setCategory("");
    setFormat("");
    setStockStatus("all");
    setPage(1);
  }

  async function handleSaveStock(
    totalCopies: number,
  ) {
    if (!selectedItem) return;

    await inventoryApi.updateStock(
      selectedItem.book._id,
      {
        format: selectedItem.format,
        totalCopies,
      },
    );

    toast.success(
      `Inventory updated for "${selectedItem.book.title}" (${selectedItem.format}).`,
    );

    setSelectedItem(null);

    handleRefresh();
  }

  const hasFilters = Boolean(
    search ||
    category ||
    format ||
    stockStatus !== "all",
  );

  const totalPages = Math.max(
    1,
    pagination.totalPages,
  );

  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },

    (_, index) =>
      Math.max(
        1,
        Math.min(
          page - 2,
          totalPages - 4,
        ),
      ) + index,
  );

  return (
    <div className="mx-auto max-w-400 space-y-7">

      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-2xl font-bold tracking-tight text-[#0e4b53] sm:text-3xl">
            Inventory Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor and manage your library stock levels.
          </p>

        </div>

        <button
          type="button"
          disabled={isLoading || !hasSession}
          onClick={handleRefresh}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-50"
        >

          <RefreshCw
            size={18}
            className={
              isLoading ? "animate-spin" : ""
            }
          />

          Refresh Inventory

        </button>

      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">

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
                Current page
              </p>

            </div>
          );
        })}

      </div>

      {/* Inventory table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        {/* Table heading */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">

          <div>

            <h2 className="text-lg font-bold text-[#0e4b53]">
              Library Inventory
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Manage inventory for each book format.
            </p>

          </div>

          <Link
            to="/books"
            className="rounded-xl border border-[#c4d7d1] px-4 py-2.5 text-xs font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2]"
          >
            View All Books
          </Link>

        </div>

        {/* Search and filters */}
        <div className="space-y-4 px-6 pb-6">

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">

            <SlidersHorizontal size={16} />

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
                aria-label="Search inventory"
                placeholder="Search title or author..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="h-12 w-full rounded-xl border border-slate-200 pr-4 pl-12 text-sm outline-none focus:border-[#0f6e6a] focus:ring-4 focus:ring-[#0f6e6a]/10"
              />

            </div>

            {/* Category filter */}
            <select
              aria-label="Filter inventory category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              className={selectClass}
            >

              <option value="">
                All Categories
              </option>

              {categories.map((item) => (
                <option
                  key={item._id}
                  value={item.name}
                >
                  {item.name}
                  {!item.isActive
                    ? " (Inactive)"
                    : ""}
                </option>
              ))}

            </select>

            {/* Format filter */}
            <select
              aria-label="Filter inventory format"
              value={format}
              onChange={(event) => {
                setFormat(
                  event.target.value as BookFormat | "",
                );

                setPage(1);
              }}
              className={selectClass}
            >

              <option value="">
                All Formats
              </option>

              {BOOK_FORMATS.map((item) => (
                <option
                  key={item}
                  value={item}
                >
                  {item}
                </option>
              ))}

            </select>

            {/* Stock status filter */}
            <select
              aria-label="Filter stock status"
              value={stockStatus}
              onChange={(event) =>
                setStockStatus(
                  event.target.value as StockStatus | "all",
                )
              }
              className={selectClass}
            >

              <option value="all">
                All Stock Levels
              </option>

              <option value="in-stock">
                In Stock
              </option>

              <option value="low-stock">
                Low Stock
              </option>

              <option value="out-of-stock">
                Out of Stock
              </option>

            </select>

          </div>

          {categoryError && hasSession && (
            <p className="text-xs text-amber-600">
              Category filters unavailable: {categoryError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">

            <p className="text-xs text-slate-400">
              Stock-level filters and statistics apply
              to the currently loaded page.
            </p>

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

        </div>

        {/* Error state */}
        {error ? (
          <div className="mx-6 mb-6 flex flex-wrap items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

            <AlertCircle
              size={21}
              className="shrink-0 text-amber-600"
            />

            <div className="flex-1">

              <p className="text-sm font-semibold text-amber-800">
                Unable to load inventory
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

        ) : isLoading ? (

          /* Loading state */
          <div className="flex min-h-80 flex-col items-center justify-center gap-4 border-t border-slate-100">

            <LoaderCircle
              size={32}
              className="animate-spin text-[#0f6e6a]"
            />

            <p className="text-sm text-slate-500">
              Loading inventory...
            </p>

          </div>

        ) : filteredRows.length === 0 ? (

          /* Empty state */
          <div className="flex min-h-80 flex-col items-center justify-center gap-3 border-t border-slate-100 p-6 text-center">

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf2f2] text-[#0f6e6a]">
              <PackageOpen size={30} />
            </div>

            <h3 className="font-bold text-[#0e4b53]">
              No inventory found
            </h3>

            <p className="max-w-sm text-sm text-slate-500">
              No inventory formats on this page match
              your selected filters.
            </p>

            {hasFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-2 rounded-lg bg-[#0f6e6a] px-4 py-2.5 text-xs font-semibold text-white"
              >
                Clear Filters
              </button>
            )}

          </div>

        ) : (

          /* Inventory data table */
          <div className="overflow-x-auto border-t border-slate-100">

            <table className="w-full min-w-250 text-left">

              <thead className="bg-[#f5f7f8]">

                <tr className="text-xs font-semibold text-slate-500">

                  <th className="px-6 py-4">
                    Book
                  </th>

                  <th className="px-4 py-4">
                    Format
                  </th>

                  <th className="px-4 py-4">
                    Total
                  </th>

                  <th className="px-4 py-4">
                    Available
                  </th>

                  <th className="px-4 py-4">
                    Unavailable
                  </th>

                  <th className="px-4 py-4">
                    Stock Level
                  </th>

                  <th className="px-4 py-4">
                    Status
                  </th>

                  <th className="px-6 py-4 text-right">
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredRows.map((item) => {
                  const stockPercentage =
                    item.totalCopies > 0
                      ? Math.min(
                          100,
                          Math.max(
                            0,
                            (
                              item.availableCopies /
                              item.totalCopies
                            ) * 100,
                          ),
                        )
                      : 0;

                  return (
                    <tr
                      key={`${item.book._id}-${item.format}`}
                      className="transition hover:bg-[#f8faf9]"
                    >

                      {/* Book information */}
                      <td className="px-6 py-4">

                        <div className="flex min-w-50 items-center gap-3">

                          <BookCover
                            book={item.book}
                            className="h-16 w-11 shrink-0"
                          />

                          <div className="min-w-0">

                            <p className="max-w-55 truncate text-sm font-semibold text-[#0e4b53]">
                              {item.book.title}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {item.book.author}
                            </p>

                            <p className="mt-1 text-[11px] text-[#0f6e6a]">
                              {getCategoryName(item.book)}
                            </p>

                          </div>

                        </div>

                      </td>

                      {/* Format */}
                      <td className="px-4 py-4">

                        <span className="whitespace-nowrap rounded-md bg-[#eaf2f2] px-2.5 py-1.5 text-xs font-medium text-[#0f6e6a]">
                          {item.format}
                        </span>

                      </td>

                      {/* Total copies */}
                      <td className="px-4 py-4 text-sm font-semibold text-[#0e4b53]">
                        {item.totalCopies}
                      </td>

                      {/* Available copies */}
                      <td className="px-4 py-4 text-sm font-semibold text-emerald-700">
                        {item.availableCopies}
                      </td>

                      {/* Unavailable copies */}
                      <td className="px-4 py-4 text-sm text-slate-600">
                        {item.unavailableCopies}
                      </td>

                      {/* Stock level */}
                      <td className="px-4 py-4">

                        <div className="w-28 space-y-2">

                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">

                            <div
                              className={`h-full rounded-full transition-all ${
                                item.status === "in-stock"
                                  ? "bg-[#0f6e6a]"
                                  : item.status === "low-stock"
                                    ? "bg-amber-500"
                                    : "bg-red-500"
                              }`}
                              style={{
                                width: `${stockPercentage}%`,
                              }}
                            />

                          </div>

                          <p className="text-[11px] text-slate-500">
                            {Math.round(stockPercentage)}%
                            {" "}available
                          </p>

                        </div>

                      </td>

                      {/* Stock status */}
                      <td className="px-4 py-4">

                        <span
                          className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-semibold ${getStockColor(item.status)}`}
                        >
                          {getStockLabel(item.status)}
                        </span>

                      </td>

                      {/* Adjust stock */}
                      <td className="px-6 py-4">

                        <div className="flex justify-end">

                          <button
                            type="button"
                            disabled={!hasSession}
                            onClick={() =>
                              setSelectedItem(item)
                            }
                            className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#c4d7d1] px-3 py-2 text-xs font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-50"
                          >

                            <Pencil size={15} />

                            Adjust Stock

                          </button>

                        </div>

                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-6 py-5">

          <div>

            <p className="text-xs text-slate-500">
              {isLoading || error
                ? "Inventory data unavailable"
                : `Showing ${filteredRows.length} format records on this page`}
            </p>

            {!isLoading && !error && (
              <p className="mt-1 text-[11px] text-slate-400">
                {pagination.totalItems} matching books
                {" · "}
                Page {pagination.currentPage} of {totalPages}
              </p>
            )}

          </div>

          {!isLoading &&
            !error &&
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
                  className="rounded-lg border border-slate-200 p-2.5 text-slate-600 hover:bg-[#eaf2f2] disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                </button>

                {pageNumbers.map((number) => (
                  <button
                    key={number}
                    type="button"
                    aria-current={
                      page === number
                        ? "page"
                        : undefined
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
                      Math.min(
                        totalPages,
                        previous + 1,
                      ),
                    )
                  }
                  className="rounded-lg border border-slate-200 p-2.5 text-slate-600 hover:bg-[#eaf2f2] disabled:opacity-40"
                >
                  <ChevronRight size={17} />
                </button>

              </div>
            )}

        </div>

      </section>

      {/* Inventory adjustment modal */}
      {selectedItem && (
        <AdjustStockModal
          key={`${selectedItem.book._id}-${selectedItem.format}`}
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onSave={handleSaveStock}
        />
      )}

    </div>
  );
}
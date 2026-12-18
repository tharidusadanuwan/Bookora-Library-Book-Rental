import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  BookOpen,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { BookCard } from "../../components/books/BookCard";
import { BookFilters } from "../../components/books/BookFilters";
import { BookPagination } from "../../components/books/BookPagination";

import { bookApi } from "../../api/book.api";
import { categoryApi } from "../../api/category.api";
import type { Category } from "../../types/category.types";

import {
  BOOK_FORMATS,
  DEFAULT_BOOK_FILTERS,
  type Book,
  type BookFormat,
  type BookFilterValues,
} from "../../types/book.types";

const PAGE_SIZE = 12;

export const BookCatalogPage = () => {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const [mobileFiltersOpen, setMobileFiltersOpen] =
    useState(false);

  const categoryParam =
    searchParams.get("category") ?? "";

  const formatParam =
    searchParams.get("format") ?? "";

  const filters: BookFilterValues = {
    search: searchParams.get("search") ?? "",

    category: categoryParam,

    format: BOOK_FORMATS.includes(
      formatParam as BookFormat,
    )
      ? (formatParam as BookFormat)
      : "",

    availability:
      searchParams.get("availability") === "available"
        ? "available"
        : "all",
  };

  const requestedPage = Number(
    searchParams.get("page") ?? 1,
  );

  const updateFilters = (
    nextFilters: BookFilterValues,
  ) => {
    const params = new URLSearchParams();

    if (nextFilters.search) {
      params.set("search", nextFilters.search);
    }

    if (nextFilters.category) {
      params.set("category", nextFilters.category);
    }

    if (nextFilters.format) {
      params.set("format", nextFilters.format);
    }

    if (nextFilters.availability === "available") {
      params.set("availability", "available");
    }

    params.set("page", "1");

    setSearchParams(params, { replace: true });
  };

  const [visibleBooks, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState("");
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const { search, category, format, availability } = filters;

  useEffect(() => {
    const controller = new AbortController();
    categoryApi.getAll(controller.signal).then((items) => {
      if (!controller.signal.aborted) { setCategories(items); setCategoryError(""); }
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setCategoryError(err instanceof Error ? err.message : "Unable to load categories.");
    });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const result = await bookApi.getAll({ search, category, format, availability }, page, PAGE_SIZE, controller.signal);
        if (controller.signal.aborted) return;
        setBooks(result.books);
        setTotalItems(result.pagination.totalItems);
        setTotalPages(Math.max(1, result.pagination.totalPages));
        if (page > Math.max(1, result.pagination.totalPages)) {
          setSearchParams((previous) => {
            const next = new URLSearchParams(previous);
            next.set("page", String(Math.max(1, result.pagination.totalPages)));
            return next;
          }, { replace: true });
        }
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Unable to load books.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [search, category, format, availability, page, retry, setSearchParams]);

  const handlePageChange = (nextPage: number) => {
    const params = new URLSearchParams(searchParams);

    params.set("page", String(nextPage));

    setSearchParams(params);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const hasActiveFilters = Boolean(
    filters.search ||
    filters.category ||
    filters.format ||
    filters.availability === "available",
  );

  return (
    <main className="w-full py-8 sm:py-12">

       {/* Catalog Header */}
<section
  className="
    relative isolate mb-8 overflow-hidden
    rounded-2xl border border-[#d4e3df]
    bg-linear-to-br from-[#f0f7f5]
    via-[#e4efec] to-[#c4d7d1]
  "
>
  {/* Decorative background */}
  <div
    aria-hidden="true"
    className="
      pointer-events-none absolute
      -top-40 -right-24
      h-125 w-125 rounded-full
      bg-white/25
    "
  />

  <div
    aria-hidden="true"
    className="
      pointer-events-none absolute
      -bottom-48 -right-10
      h-125 w-125 rounded-full
      border border-white/50
    "
  />

  <div
    aria-hidden="true"
    className="
      pointer-events-none absolute
      -bottom-40 right-0
      h-105 w-105 rounded-full
      border border-white/50
    "
  />

  {/* Header Content */}
  <div
    className="
      relative z-10 grid items-center
      gap-6 px-6 pt-10
      sm:px-10 sm:pt-12
      lg:min-h-80
      lg:grid-cols-[42%_58%]
      lg:gap-0 lg:px-12 lg:py-8
      xl:min-h-90
    "
  >
    {/* Left Text Content */}
    <div className="relative z-20 text-center lg:text-left">

      {/* Small Label */}
      <div
        className="
          mb-5 inline-flex items-center
          gap-2 rounded-full
          border border-[#0f6e6a]/10
          bg-white/60 px-4 py-2
        "
      >
        <BookOpen className="h-4 w-4 text-[#0f6e6a]" />

        <span
          className="
            text-[10px] font-bold uppercase
            tracking-[0.15em] text-[#0f6e6a]
            sm:text-xs
          "
        >
          Discover · Borrow · Read
        </span>
      </div>

      {/* Main Heading */}
      <h1
        className="
          text-3xl font-bold leading-[1.15]
          tracking-tight text-[#0e4b53]
          sm:text-4xl xl:text-5xl
        "
      >
        Explore Our

        <span className="block text-[#0f6e6a]">
          Book Collection.
        </span>
      </h1>

      {/* Description */}
      <p
        className="
          mx-auto mt-5 max-w-md
          text-sm leading-relaxed
          text-[#42686b]
          sm:text-base lg:mx-0
        "
      >
        Find your next favorite book from our
        collection and start your reading journey
        with Bookora.
      </p>

      {/* Decorative Accent */}
      <div
        className="
          mx-auto mt-6 h-1 w-12
          rounded-full bg-[#0f6e6a]
          lg:mx-0
        "
      />

    </div>

    {/* Right Book Image */}
    <div
      className="
        relative flex min-w-0
        items-center justify-center
        pb-6 lg:pb-0
      "
    >
      <img
        src="/assets/Catalog_Header.png"
        alt="Collection of popular book covers"
        className="
          relative z-10 h-auto w-full
          max-w-190 select-none
          object-contain
          lg:scale-110
        "
        draggable={false}
        fetchPriority="high"
      />
    </div>

  </div>
</section>

      {/* Main Catalog Layout */}
      <div className="grid items-start gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">

        {/* Filter Sidebar */}
        <div
          className={
            mobileFiltersOpen
              ? "block"
              : "hidden lg:block"
          }
        >
          {categoryError && <p role="alert" className="mb-3 text-sm text-red-600">{categoryError} <button type="button" onClick={() => setRetry(v => v + 1)} className="underline">Retry</button></p>}
          <BookFilters
            filters={filters}
            onChange={updateFilters}
            categories={categories}
          />
        </div>

        {/* Catalog Content */}
        <section className="min-w-0">

          {/* Search Bar */}
          <div className="flex items-center gap-3">
            <div className="relative min-w-0 flex-1">
              <Search
                className="
                  absolute left-4 top-1/2
                  h-5 w-5 -translate-y-1/2
                  text-[#0f6e6a]
                "
              />

              <input
                type="search"
                aria-label="Search books"
                placeholder="Search title, author or description..."
                value={filters.search}
                onChange={(event) =>
                  updateFilters({
                    ...filters,
                    search: event.target.value,
                  })
                }
                className="
                  h-12 w-full rounded-xl
                  border border-[#c4d7d1]
                  bg-white pl-12 pr-12
                  text-sm text-[#0e4b53]
                  outline-none
                  focus:border-[#0f6e6a]
                  focus:ring-2 focus:ring-[#0f6e6a]/10
                "
              />

              {filters.search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() =>
                    updateFilters({
                      ...filters,
                      search: "",
                    })
                  }
                  className="
                    absolute right-4 top-1/2
                    -translate-y-1/2
                    text-neutral-500
                    hover:text-[#0e4b53]
                  "
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Mobile Filter Toggle */}
            <button
              type="button"
              aria-expanded={mobileFiltersOpen}
              onClick={() =>
                setMobileFiltersOpen((value) => !value)
              }
              className="
                flex h-12 shrink-0 items-center
                justify-center gap-2 rounded-xl
                border border-[#c4d7d1] bg-white
                px-3 text-sm font-semibold
                text-[#0e4b53] lg:hidden
              "
            >
              <SlidersHorizontal className="h-5 w-5" />

              <span className="hidden sm:inline">
                Filters
              </span>
            </button>
          </div>

          {/* Results Information */}
          <div className="my-6 flex flex-wrap items-center justify-between gap-3">
            <p
              aria-live="polite"
              className="text-sm text-neutral-600"
            >
              Showing{" "}

              <span className="font-bold text-[#0e4b53]">
                {visibleBooks.length}
              </span>

              {" "}of{" "}

              <span className="font-bold text-[#0e4b53]">
                {totalItems}
              </span>

              {" "}books
            </p>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() =>
                  updateFilters({
                    ...DEFAULT_BOOK_FILTERS,
                  })
                }
                className="
                  text-xs font-semibold
                  text-[#0f6e6a] hover:underline
                "
              >
                Clear all filters
              </button>
            )}
          </div>

          {/* Book Cards */}
          {loading ? (
            <div role="status" className="rounded-xl bg-white p-12 text-center text-[#0f6e6a]">Loading books...</div>
          ) : error ? (
            <div role="alert" className="rounded-xl bg-white p-12 text-center text-red-600">{error}<button type="button" onClick={() => setRetry(v => v + 1)} className="mx-auto mt-4 block rounded-lg bg-[#0f6e6a] px-5 py-2 text-white">Try Again</button></div>
          ) : visibleBooks.length > 0 ? (
            <div
              className="
                grid grid-cols-1 gap-4
                min-[420px]:grid-cols-2
                xl:grid-cols-3
              "
            >
              {visibleBooks.map((book) => (
                <BookCard
                  key={book._id}
                  book={book}
                />
              ))}
            </div>
          ) : (
            /* Empty Search Results */
            <div
              className="
                flex min-h-[360px] flex-col
                items-center justify-center
                rounded-2xl border border-dashed
                border-[#c4d7d1] bg-white
                px-6 py-12 text-center
              "
            >
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#e8f1f1]">
                <BookOpen className="h-10 w-10 text-[#0f6e6a]" />
              </div>

              <h2 className="text-xl font-bold text-[#0e4b53]">
                No books found
              </h2>

              <p className="mt-3 max-w-sm text-sm leading-relaxed text-neutral-500">
                We couldn't find any books matching your
                search. Try a different keyword or
                change your filters.
              </p>

              <button
                type="button"
                onClick={() =>
                  updateFilters({
                    ...DEFAULT_BOOK_FILTERS,
                  })
                }
                className="
                  mt-6 rounded-lg bg-[#0f6e6a]
                  px-6 py-3 text-sm font-semibold
                  text-white hover:bg-[#0e4b53]
                "
              >
                Reset Filters
              </button>
            </div>
          )}

          {/* Pagination */}
          {!loading && !error && totalPages > 1 && <BookPagination
            page={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />}
        </section>
      </div>
    </main>
  );
};

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  BookOpen,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { apiClient, toApiError } from "../../../api/axios";

import { BookCover } from "../../../components/books/BookCover";

import type { Book } from "../../../types/book.types";

// Display only the latest 8 books
const ARRIVAL_LIMIT = 8;

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000/api/v1"
).replace(/\/+$/, "");

const API_ORIGIN = new URL(
  API_BASE_URL,
  window.location.origin,
).origin;

interface BooksResponse {
  success: boolean;
  message: string;
  data: {
    books: Book[];
  };
}

// Resolve relative book cover URLs
function resolveCoverUrl(
  coverUrl?: string | null,
): string | undefined {
  if (!coverUrl) return undefined;

  try {
    const url = new URL(
      coverUrl,
      `${API_ORIGIN}/`,
    );

    if (
      url.protocol !== "http:" &&
      url.protocol !== "https:"
    ) {
      return undefined;
    }

    return url.href;
  } catch {
    return undefined;
  }
}

export const NewArrivals = () => {
  const carouselRef = useRef<HTMLDivElement>(null);

  const [books, setBooks] = useState<Book[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retryCount, setRetryCount] = useState(0);

  const [canScrollLeft, setCanScrollLeft] =
    useState(false);

  const [canScrollRight, setCanScrollRight] =
    useState(false);

  // Load the latest 8 books from the backend
  useEffect(() => {
    const controller = new AbortController();

    const fetchBooks = async () => {
      setLoading(true);
      setError("");

      try {
        const response =
          await apiClient.get<BooksResponse>(
            "/books",
            {
              params: {
                page: 1,
                limit: ARRIVAL_LIMIT,
              },
              signal: controller.signal,
            },
          );

        const receivedBooks =
          response.data.data.books;

        if (!Array.isArray(receivedBooks)) {
          throw new Error(
            "Unexpected book API response.",
          );
        }

        // Resolve book cover URLs and enforce the limit
        const latestBooks = receivedBooks
          .slice(0, ARRIVAL_LIMIT)
          .map((book) => ({
            ...book,
            coverUrl: resolveCoverUrl(book.coverUrl),
          }));

        if (!controller.signal.aborted) {
          setBooks(latestBooks);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(toApiError(error).message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    const timer = window.setTimeout(() => {
      void fetchBooks();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [retryCount]);

  // Update carousel navigation buttons
  useEffect(() => {
    const carousel = carouselRef.current;

    if (!carousel) return;

    const updateScrollButtons = () => {
      const {
        scrollLeft,
        scrollWidth,
        clientWidth,
      } = carousel;

      setCanScrollLeft(scrollLeft > 5);

      setCanScrollRight(
        scrollLeft + clientWidth < scrollWidth - 5,
      );
    };

    updateScrollButtons();

    carousel.addEventListener(
      "scroll",
      updateScrollButtons,
      { passive: true },
    );

    const observer = new ResizeObserver(
      updateScrollButtons,
    );

    observer.observe(carousel);

    return () => {
      carousel.removeEventListener(
        "scroll",
        updateScrollButtons,
      );

      observer.disconnect();
    };
  }, [books, loading, error]);

  // Scroll to previous or next group
  const scrollBooks = (
    direction: "left" | "right",
  ) => {
    const carousel = carouselRef.current;

    if (!carousel) return;

    carousel.scrollBy({
      left:
        direction === "left"
          ? -carousel.clientWidth
          : carousel.clientWidth,
      behavior: "smooth",
    });
  };

  return (
    <section
      id="new-arrivals"
      className="
        mx-auto w-full max-w-[1440px]
        px-5 pb-12 pt-5
        sm:px-8 sm:pb-16
        lg:px-12
      "
    >
      {/* Section Header */}
      <div
        className="
          mb-6 flex flex-wrap items-center
          justify-between gap-4
        "
      >
        <h2
          className="
            text-2xl font-bold tracking-tight
            text-[#0e4b53] md:text-3xl
          "
        >
          New Arrivals
        </h2>

        <Link
          to="/books"
          className="
            inline-flex items-center gap-2
            text-sm font-semibold text-[#0f6e6a]
            transition-colors
            hover:text-[#0e4b53]
          "
        >
          View All Books

          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Loading State */}
      {loading && (
        <div
          role="status"
          className="
            flex min-h-[360px] flex-col
            items-center justify-center
            gap-4 rounded-xl bg-[#e8f1f1]
          "
        >
          <LoaderCircle
            className="
              h-9 w-9 animate-spin
              text-[#0f6e6a]
            "
          />

          <p className="text-sm text-[#0e4b53]">
            Loading new arrivals...
          </p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          role="alert"
          className="
            flex min-h-[300px] flex-col
            items-center justify-center
            rounded-xl border border-[#c4d7d1]
            bg-white px-6 py-10 text-center
          "
        >
          <AlertCircle
            className="mb-4 h-10 w-10 text-[#0f6e6a]"
          />

          <h3 className="text-lg font-bold text-[#0e4b53]">
            Unable to load books
          </h3>

          <p className="mt-2 text-sm text-neutral-500">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              setRetryCount((count) => count + 1)
            }
            className="
              mt-5 inline-flex items-center gap-2
              rounded-lg bg-[#0f6e6a]
              px-5 py-3 text-sm font-semibold
              text-white hover:bg-[#0e4b53]
            "
          >
            <RefreshCw className="h-4 w-4" />

            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && books.length === 0 && (
        <div
          className="
            flex min-h-[280px] flex-col
            items-center justify-center
            rounded-xl border border-dashed
            border-[#c4d7d1] bg-white
            px-6 py-10 text-center
          "
        >
          <BookOpen
            className="mb-4 h-12 w-12 text-[#0f6e6a]"
          />

          <h3 className="text-lg font-bold text-[#0e4b53]">
            New books are coming soon
          </h3>

          <p className="mt-2 text-sm text-neutral-500">
            Check back later to discover our latest books.
          </p>
        </div>
      )}

      {/* Book Carousel */}
      {!loading && !error && books.length > 0 && (
        <div className="relative">

          {/* Previous Button */}
          <button
            type="button"
            aria-label="Previous books"
            disabled={!canScrollLeft}
            onClick={() => scrollBooks("left")}
            className="
              absolute -left-4 top-[42%] z-10
              hidden h-10 w-10 -translate-y-1/2
              items-center justify-center
              rounded-full bg-[#0f6e6a]
              text-white shadow-md
              transition-colors
              hover:bg-[#0e4b53]
              disabled:cursor-not-allowed
              disabled:bg-[#e0ece9]
              disabled:text-[#0f6e6a]
              sm:flex lg:-left-5
            "
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* Scrollable Book Container */}
          <div
            ref={carouselRef}
            className="
              flex snap-x snap-mandatory
              gap-4 overflow-x-auto
              scroll-smooth pb-4 pt-1
              [scrollbar-width:none]
              [&::-webkit-scrollbar]:hidden
            "
          >
            {books.map((book) => {
              const formats = Object.entries(
                book.formats ?? {},
              );

              const isAvailable = formats.some(
                ([, inventory]) =>
                  inventory.availableCopies > 0,
              );

              return (
                <article
                  key={book._id}
                  className="
                    group flex shrink-0 snap-start
                    flex-col overflow-hidden
                    rounded-xl border
                    border-[#c4d7d1]/50
                    bg-white p-3.5 shadow-sm
                    transition-shadow
                    hover:shadow-md

                    basis-[calc((100%-16px)/2)]
                    sm:basis-[calc((100%-32px)/3)]
                    lg:basis-[calc((100%-48px)/4)]
                    xl:basis-[calc((100%-64px)/5)]
                  "
                >
                  {/* Book Cover */}
                  <Link
                    to={`/books/${book._id}`}
                    aria-label={`View ${book.title}`}
                    className="
                      block overflow-hidden
                      rounded-lg bg-[#f5f7f8]
                    "
                  >
                    <BookCover
                      book={book}
                      className="
                        w-full transition-transform
                        duration-300
                        group-hover:scale-[1.03]
                      "
                    />
                  </Link>

                  {/* Book Information */}
                  <div className="flex flex-1 flex-col pt-4">

                    {/* Book Title */}
                    <Link
                      to={`/books/${book._id}`}
                      title={book.title}
                      className="
                        line-clamp-2 min-h-11
                        text-sm font-bold
                        leading-[22px]
                        text-[#0e4b53]
                        hover:text-[#0f6e6a]
                        sm:text-base
                      "
                    >
                      {book.title}
                    </Link>

                    {/* Author */}
                    <p
                      title={book.author}
                      className="
                        mt-1 truncate text-xs
                        text-neutral-600
                        sm:text-sm
                      "
                    >
                      {book.author}
                    </p>

                    {/* Available Formats */}
                    <div
                      className="
                        mb-4 mt-3 flex min-h-7
                        flex-wrap items-start gap-1.5
                      "
                    >
                      {formats.map(
                        ([format, inventory]) => (
                          <span
                            key={format}
                            className={`
                              rounded-md px-2 py-1
                              text-[10px] font-semibold
                              ${
                                inventory.availableCopies > 0
                                  ? "bg-[#e0eeeb] text-[#0e4b53]"
                                  : "bg-neutral-100 text-neutral-400"
                              }
                            `}
                          >
                            {format}
                          </span>
                        ),
                      )}
                    </div>

                    {/* Rent Now Button */}
                    {isAvailable ? (
                      <Link
                        to={`/books/${book._id}`}
                        className="
                          mt-auto flex min-h-11
                          w-full items-center
                          justify-center gap-2
                          rounded-lg bg-[#0f6e6a]
                          px-3 py-3 text-sm
                          font-semibold text-white
                          transition-colors
                          hover:bg-[#0e4b53]
                        "
                      >
                        <ShoppingCart className="h-4 w-4" />

                        Rent Now
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="
                          mt-auto flex min-h-11
                          w-full cursor-not-allowed
                          items-center justify-center
                          rounded-lg bg-neutral-100
                          px-3 py-3 text-sm
                          font-semibold text-neutral-500
                        "
                      >
                        Unavailable
                      </button>
                    )}

                  </div>
                </article>
              );
            })}
          </div>

          {/* Next Button */}
          <button
            type="button"
            aria-label="Next books"
            disabled={!canScrollRight}
            onClick={() => scrollBooks("right")}
            className="
              absolute -right-4 top-[42%] z-10
              hidden h-10 w-10 -translate-y-1/2
              items-center justify-center
              rounded-full bg-[#0f6e6a]
              text-white shadow-md
              transition-colors
              hover:bg-[#0e4b53]
              disabled:cursor-not-allowed
              disabled:bg-[#e0ece9]
              disabled:text-[#0f6e6a]
              sm:flex lg:-right-5
            "
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Mobile Navigation */}
          <div className="mt-2 flex justify-center gap-3 sm:hidden">

            <button
              type="button"
              aria-label="Previous books"
              disabled={!canScrollLeft}
              onClick={() => scrollBooks("left")}
              className="
                flex h-9 w-9 items-center
                justify-center rounded-full
                bg-[#0f6e6a] text-white
                disabled:bg-[#e0ece9]
                disabled:text-[#0f6e6a]
              "
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              aria-label="Next books"
              disabled={!canScrollRight}
              onClick={() => scrollBooks("right")}
              className="
                flex h-9 w-9 items-center
                justify-center rounded-full
                bg-[#0f6e6a] text-white
                disabled:bg-[#e0ece9]
                disabled:text-[#0f6e6a]
              "
            >
              <ChevronRight className="h-5 w-5" />
            </button>

          </div>

        </div>
      )}
    </section>
  );
};

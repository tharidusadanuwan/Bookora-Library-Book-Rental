import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
} from "lucide-react";

import { BookCover } from "./BookCover";

import {
  BOOK_FORMATS,
  type Book,
} from "../../types/book.types";

interface BookCardProps {
  book: Book;
}

export const BookCard = ({ book }: BookCardProps) => {
  const availableCopies = Object.values(
    book.formats,
  ).reduce(
    (total, inventory) =>
      total + inventory.availableCopies,
    0,
  );

  const isAvailable = availableCopies > 0;

  return (
    <article
      className="
        group flex h-full min-w-0 flex-col
        overflow-hidden rounded-2xl
        border border-[#c4d7d1]/70
        bg-white transition-all duration-300
        hover:-translate-y-1 hover:shadow-lg
      "
    >
      {/* Cover Image */}
      <Link
        to={`/books/${book._id}`}
        aria-label={`View ${book.title}`}
        className="
          relative flex items-center justify-center
          overflow-hidden bg-[#e8f1f1] p-6
        "
      >
        <div className="w-full max-w-[150px] transition-transform duration-300 group-hover:scale-105">
          <BookCover book={book} />
        </div>

        <span
          className={`
            absolute right-3 top-3
            flex items-center gap-1
            rounded-full px-2.5 py-1
            text-[10px] font-semibold
            ${
              isAvailable
                ? "bg-white text-[#0f6e6a]"
                : "bg-neutral-200 text-neutral-600"
            }
          `}
        >
          {isAvailable ? (
            <CheckCircle2 className="h-3 w-3" />
          ) : (
            <Clock3 className="h-3 w-3" />
          )}

          {isAvailable ? "Available" : "Unavailable"}
        </span>
      </Link>

      {/* Book Information */}
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold text-[#0f6e6a]">
          {book.category}
        </p>

        <Link
          to={`/books/${book._id}`}
          className="mt-2"
        >
          <h2
            title={book.title}
            className="
              line-clamp-2 min-h-[44px]
              text-base font-bold leading-snug
              text-[#0e4b53] hover:text-[#0f6e6a]
            "
          >
            {book.title}
          </h2>
        </Link>

        <p className="mt-1 truncate text-sm text-neutral-500">
          {book.author}
        </p>

        {/* Supported Formats */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {BOOK_FORMATS.filter(
            (format) => book.formats[format],
          ).map((format) => (
            <span
              key={format}
              className="
                rounded-md bg-[#e8f1f1]
                px-2 py-1 text-[10px]
                font-medium text-[#0e4b53]
              "
            >
              {format}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-5">
          <Link
            to={`/books/${book._id}`}
            className="
              flex min-h-10 w-full items-center
              justify-center gap-2 rounded-lg
              bg-[#0f6e6a] px-3 py-2.5
              text-sm font-semibold text-white
              transition-colors hover:bg-[#0e4b53]
            "
          >
            View Book

            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
};
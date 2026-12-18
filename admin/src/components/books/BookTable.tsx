import {
  Eye,
  Pencil,
  Trash2,
  BookOpen,
  LoaderCircle,
} from "lucide-react";

import BookCover from "./BookCover";

import {
  getBookInventory,
  getCategoryName,
} from "../../types/book.types";

import type { Book } from "../../types/book.types";

interface BookTableProps {
  books: Book[];
  isLoading: boolean;
  onView: (book: Book) => void;
  onEdit: (book: Book) => void;
  onDelete: (book: Book) => void;
}

export default function BookTable({
  books,
  isLoading,
  onView,
  onEdit,
  onDelete,
}: BookTableProps) {
  if (isLoading) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center gap-3">
        <LoaderCircle
          size={32}
          className="animate-spin text-[#0f6e6a]"
        />

        <p className="text-sm text-slate-500">
          Loading library books...
        </p>
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center p-8 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf2f2] text-[#0f6e6a]">
          <BookOpen size={30} />
        </div>

        <h3 className="text-lg font-semibold text-[#0e4b53]">
          No books found
        </h3>

        <p className="mt-2 max-w-sm text-sm text-slate-500">
          Add a new book to your library or change
          your search and filter settings.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-250 text-left text-sm">

        <thead className="border-y border-slate-100 bg-[#f5f7f8] text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-6 py-4">Book Details</th>
            <th className="px-6 py-4">Category</th>
            <th className="px-6 py-4">Formats</th>
            <th className="px-6 py-4">Inventory</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4">Added Date</th>
            <th className="px-6 py-4 text-right">
              Actions
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">

          {books.map((book) => {
            const inventory = getBookInventory(book);

            const isAvailable =
              inventory.availableCopies > 0;

            const stockPercentage =
              inventory.totalCopies > 0
                ? Math.min(
                    100,
                    Math.max(
                      0,
                      (inventory.availableCopies /
                        inventory.totalCopies) *
                        100,
                    ),
                  )
                : 0;

            return (
              <tr
                key={book._id}
                className="transition-colors hover:bg-[#f8fbfa]"
              >

                {/* Cover and book information */}
                <td className="px-6 py-4">
                  <div className="flex items-center gap-4">

                    <BookCover book={book} />

                    <div className="min-w-0 max-w-55">
                      <button
                        type="button"
                        onClick={() => onView(book)}
                        className="line-clamp-2 text-left font-semibold text-[#0e4b53] hover:text-[#0f6e6a]"
                      >
                        {book.title}
                      </button>

                      <p className="mt-1 truncate text-xs text-slate-500">
                        {book.author}
                      </p>

                      <p className="mt-2 text-[10px] text-slate-400">
                        ID: {book._id.slice(-8).toUpperCase()}
                      </p>
                    </div>

                  </div>
                </td>

                {/* Category */}
                <td className="px-6 py-4">
                  <span className="inline-flex whitespace-nowrap rounded-lg bg-[#eaf2f2] px-3 py-1.5 text-xs font-medium text-[#0e4b53]">
                    {getCategoryName(book)}
                  </span>
                </td>

                {/* Formats */}
                <td className="px-6 py-4">
                  <div className="flex max-w-40 flex-wrap gap-1.5">

                    {Object.keys(book.formats ?? {}).map(
                      (format) => (
                        <span
                          key={format}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600"
                        >
                          {format}
                        </span>
                      ),
                    )}

                  </div>
                </td>

                {/* Inventory */}
                <td className="px-6 py-4">
                  <div className="min-w-28">

                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-[#0e4b53]">
                        {inventory.availableCopies}
                      </span>

                      <span className="text-xs text-slate-400">
                        / {inventory.totalCopies}
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{
                          width: `${stockPercentage}%`,
                        }}
                        className="h-full rounded-full bg-[#0f6e6a]"
                      />
                    </div>

                    <p className="mt-1.5 text-[10px] text-slate-400">
                      Available copies
                    </p>

                  </div>
                </td>

                {/* Availability */}
                <td className="px-6 py-4">
                  <span
                    className={`
                      inline-flex items-center gap-2
                      whitespace-nowrap rounded-full
                      px-3 py-1.5 text-xs font-semibold
                      ${
                        isAvailable
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-600"
                      }
                    `}
                  >
                    <span
                      className={`
                        h-1.5 w-1.5 rounded-full
                        ${
                          isAvailable
                            ? "bg-emerald-500"
                            : "bg-red-500"
                        }
                      `}
                    />

                    {isAvailable
                      ? "Available"
                      : "Out of Stock"}
                  </span>
                </td>

                {/* Date */}
                <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
                  {new Date(
                    book.createdAt,
                  ).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>

                {/* Actions */}
                <td className="px-6 py-4">
                  <div className="flex justify-end gap-2">

                    <button
                      type="button"
                      title="View book"
                      aria-label={`View ${book.title}`}
                      onClick={() => onView(book)}
                      className="rounded-lg bg-slate-100 p-2.5 text-slate-600 hover:bg-slate-200"
                    >
                      <Eye size={17} />
                    </button>

                    <button
                      type="button"
                      title="Edit book"
                      aria-label={`Edit ${book.title}`}
                      onClick={() => onEdit(book)}
                      className="rounded-lg bg-[#eaf2f2] p-2.5 text-[#0f6e6a] hover:bg-[#c4d7d1]"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      title="Delete book"
                      aria-label={`Delete ${book.title}`}
                      onClick={() => onDelete(book)}
                      className="rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 size={16} />
                    </button>

                  </div>
                </td>

              </tr>
            );
          })}

        </tbody>

      </table>
    </div>
  );
}
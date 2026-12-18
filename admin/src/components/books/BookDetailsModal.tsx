import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  X,
  BookOpen,
  Pencil,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import BookCover from "./BookCover";

import { bookApi } from "../../api/book.api";

import {
  getBookInventory,
  getCategoryName,
} from "../../types/book.types";

import type { Book } from "../../types/book.types";

interface BookDetailsModalProps {
  book: Book;
  onClose: () => void;
  onEdit: (book: Book) => void;
}

export default function BookDetailsModal({
  book,
  onClose,
  onEdit,
}: BookDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [details, setDetails] = useState(book);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDetails() {
      try {
        const data = await bookApi.getById(
          book._id,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setDetails(data);
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load book details.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadDetails();

    return () => controller.abort();
  }, [book._id]);

  const inventory = getBookInventory(details);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="book-details-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="
        fixed inset-0 m-auto
        max-h-[90dvh] w-[calc(100%-2rem)]
        max-w-3xl overflow-y-auto
        rounded-2xl border border-slate-200
        bg-white p-0 shadow-2xl
        backdrop:bg-black/50
        backdrop:backdrop-blur-sm
      "
    >

      {/* Header */}
      <div className="flex items-center gap-4 border-b border-slate-100 p-6">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
          <BookOpen size={24} />
        </div>

        <div className="flex-1">
          <h2
            id="book-details-title"
            className="text-xl font-bold text-[#0e4b53]"
          >
            Book Details
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            View book information and inventory.
          </p>
        </div>

        <button
          type="button"
          aria-label="Close book details"
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
        >
          <X size={22} />
        </button>

      </div>

      <div className="space-y-6 p-6">

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-700"
          >
            <AlertCircle
              size={18}
              className="shrink-0"
            />

            {error}
          </div>
        )}

        {/* Book information */}
        <div className="flex flex-col gap-6 sm:flex-row">

          <BookCover
            book={details}
            className="mx-auto h-60 w-40 sm:mx-0"
          />

          <div className="min-w-0 flex-1">

            <span className="inline-flex rounded-lg bg-[#eaf2f2] px-3 py-1.5 text-xs font-semibold text-[#0f6e6a]">
              {getCategoryName(details)}
            </span>

            <h3 className="mt-3 text-2xl font-bold text-[#0e4b53]">
              {details.title}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              By {details.author}
            </p>

            <h4 className="mt-5 text-sm font-semibold text-slate-700">
              Description
            </h4>

            {isLoading ? (
              <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />

                Loading description...
              </div>
            ) : (
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                {details.description ||
                  "No description available."}
              </p>
            )}

          </div>

        </div>

        {/* Inventory summary */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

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

        {/* Inventory formats */}
        <section>

          <h4 className="mb-4 text-sm font-semibold text-[#0e4b53]">
            Inventory by Format
          </h4>

          <div className="overflow-x-auto rounded-xl border border-slate-200">

            <table className="w-full whitespace-nowrap text-left text-sm">

              <thead className="bg-[#f5f7f8] text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3">Format</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Available</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {Object.entries(
                  details.formats ?? {},
                ).map(([format, stock]) => (
                  <tr key={format}>

                    <td className="px-4 py-4 font-medium text-slate-700">
                      {format}
                    </td>

                    <td className="px-4 py-4">
                      {stock.totalCopies}
                    </td>

                    <td className="px-4 py-4 font-semibold text-[#0f6e6a]">
                      {stock.availableCopies}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`
                          rounded-full px-3 py-1 text-xs
                          ${
                            stock.availableCopies > 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-600"
                          }
                        `}
                      >
                        {stock.availableCopies > 0
                          ? "Available"
                          : "Out of Stock"}
                      </span>
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>

        </section>

        <p className="break-all text-xs text-slate-400">
          Book ID: {details._id}
        </p>

      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 p-6">

        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
        >
          Close
        </button>

        <button
          type="button"
          onClick={() => onEdit(details)}
          className="flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53]"
        >
          <Pencil size={17} />

          Edit Book
        </button>

      </div>

    </dialog>
  );
}
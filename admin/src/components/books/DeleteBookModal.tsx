import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Trash2,
  AlertTriangle,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import BookCover from "./BookCover";

import {
  getCategoryName,
  getBookInventory,
} from "../../types/book.types";

import type { Book } from "../../types/book.types";

interface DeleteBookModalProps {
  book: Book;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function DeleteBookModal({
  book,
  onClose,
  onConfirm,
}: DeleteBookModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submissionLock = useRef(false);

  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  const inventory = getBookInventory(book);

  const unavailableCopies =
    inventory.totalCopies -
    inventory.availableCopies;

  const hasUnavailableCopies =
    unavailableCopies > 0;

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  async function handleDelete() {
    if (
      submissionLock.current ||
      hasUnavailableCopies
    ) {
      return;
    }

    submissionLock.current = true;

    setIsDeleting(true);
    setError("");

    try {
      await onConfirm();
      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete book.",
      );
    } finally {
      submissionLock.current = false;
      setIsDeleting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-book-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!isDeleting) {
          onClose();
        }
      }}
      className="
        fixed inset-0 m-auto
        max-h-[90dvh] w-[calc(100%-2rem)]
        max-w-md overflow-y-auto
        rounded-2xl border border-slate-200
        bg-white p-6 shadow-2xl
        backdrop:bg-black/50
        backdrop:backdrop-blur-sm
      "
    >

      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <Trash2 size={26} />
      </div>

      <h2
        id="delete-book-title"
        className="text-xl font-bold text-[#0e4b53]"
      >
        Delete Book?
      </h2>

      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        Are you sure you want to permanently delete
        this book from your library?
      </p>

      {/* Selected book */}
      <div className="mt-5 flex items-center gap-4 rounded-xl border border-slate-100 bg-[#f5f7f8] p-4">

        <BookCover
          book={book}
          className="h-20 w-14"
        />

        <div className="min-w-0 flex-1">

          <p className="font-semibold text-[#0e4b53]">
            {book.title}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            {book.author}
          </p>

          <p className="mt-2 text-xs font-medium text-[#0f6e6a]">
            {getCategoryName(book)}
          </p>

        </div>

      </div>

      {/* Warning */}
      <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4">

        <AlertTriangle
          size={20}
          className="shrink-0 text-red-600"
        />

        <p className="text-xs leading-relaxed text-red-700">
          This action cannot be undone. Books linked
          to existing rental records may be protected
          from deletion.
        </p>

      </div>

      {hasUnavailableCopies && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">

          <p className="text-sm font-semibold text-amber-800">
            Book cannot be deleted
          </p>

          <p className="mt-2 text-xs leading-relaxed text-amber-700">
            This book has {unavailableCopies} unavailable
            copies. Resolve its inventory or rental
            records before attempting deletion.
          </p>

        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >

          <AlertCircle
            size={18}
            className="shrink-0"
          />

          {error}

        </div>
      )}

      {/* Actions */}
      <div className="mt-6 flex justify-end gap-3">

        <button
          type="button"
          autoFocus
          disabled={isDeleting}
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={
            isDeleting ||
            hasUnavailableCopies
          }
          onClick={handleDelete}
          className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >

          {isDeleting ? (
            <LoaderCircle
              size={17}
              className="animate-spin"
            />
          ) : (
            <Trash2 size={17} />
          )}

          {isDeleting
            ? "Deleting..."
            : "Delete Book"}

        </button>

      </div>

    </dialog>
  );
}
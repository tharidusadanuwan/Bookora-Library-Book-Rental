import { useEffect, useRef, useState } from "react";

import {
  Trash2,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import type {
  Category,
} from "../../types/category.types";

interface DeleteCategoryModalProps {
  category: Category;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function DeleteCategoryModal({
  category,
  onClose,
  onConfirm,
}: DeleteCategoryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  async function handleDelete() {
    if (isDeleting) return;

    setIsDeleting(true);
    setError("");

    try {
      await onConfirm();
      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete category.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-category-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!isDeleting) onClose();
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
        id="delete-category-title"
        className="text-xl font-bold text-[#0e4b53]"
      >
        Delete Category?
      </h2>

      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        Are you sure you want to delete the category{" "}
        <strong>{category.name}</strong>?
        This action cannot be undone.
      </p>

      <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#f5f7f8] p-4">

        <AlertCircle
          size={19}
          className="shrink-0 text-slate-500"
        />

        <p className="text-xs leading-relaxed text-slate-500">
          Categories associated with existing books
          should not be deleted. Consider deactivating
          the category instead.
        </p>

      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
        >
          {error}
        </div>
      )}

      <div className="mt-6 flex justify-end gap-3">

        <button
          type="button"
          autoFocus
          disabled={isDeleting}
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={isDeleting}
          onClick={handleDelete}
          className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
        >
          {isDeleting && (
            <LoaderCircle
              size={17}
              className="animate-spin"
            />
          )}

          {isDeleting
            ? "Deleting..."
            : "Delete Category"}
        </button>

      </div>

    </dialog>
  );
}

import { useState } from "react";

import {
  Trash2,
  X,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

import { administratorApi } from "../../api/administrator.api";

import type {
  Administrator,
} from "../../types/administrator.types";

interface DeleteAdministratorModalProps {
  administrator: Administrator;
  onClose: () => void;
  onSuccess: () => void;
}

export default function DeleteAdministratorModal({
  administrator,
  onClose,
  onSuccess,
}: DeleteAdministratorModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    if (isDeleting) return;

    setIsDeleting(true);
    setError("");

    try {
      await administratorApi.remove(administrator._id);

      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete administrator.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-administrator-title"
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2
            id="delete-administrator-title"
            className="font-bold text-slate-800"
          >
            Delete Administrator
          </h2>

          <button
            type="button"
            aria-label="Close"
            disabled={isDeleting}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Trash2 size={28} />
          </div>

          <div className="text-center">
            <h3 className="text-lg font-bold text-slate-800">
              Are you sure?
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              You are about to permanently delete the following administrator account.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="font-semibold text-slate-800">
              {administrator.name}
            </p>

            <p className="mt-1 break-all text-sm text-slate-500">
              {administrator.email}
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-700">
            <AlertTriangle size={18} className="shrink-0" />

            This action cannot be undone. The administrator will
            no longer be able to access the admin portal.
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void handleDelete()}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {isDeleting ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Trash2 size={16} />
            )}

            {isDeleting ? "Deleting..." : "Delete Administrator"}
          </button>
        </div>
      </section>
    </div>
  );
}

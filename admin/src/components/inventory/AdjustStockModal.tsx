
import { useEffect, useRef, useState } from "react";
import {
  X,
  Layers,
  Minus,
  Plus,
  Save,
  Info,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import BookCover from "../books/BookCover";

import {
  getStockStatus,
  getStockLabel,
  getStockColor,
} from "../../types/inventory.types";

import type {
  InventoryRow,
} from "../../types/inventory.types";

interface AdjustStockModalProps {
  item: InventoryRow;
  onClose: () => void;
  onSave: (totalCopies: number) => Promise<void>;
}

const MAX_COPIES = 10000;

export default function AdjustStockModal({
  item,
  onClose,
  onSave,
}: AdjustStockModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const savingRef = useRef(false);

  const [totalCopies, setTotalCopies] = useState(
    String(item.totalCopies),
  );

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const unavailableCopies = item.unavailableCopies;
  const newTotal = Number(totalCopies);

  const isValid =
    totalCopies.trim() !== "" &&
    Number.isInteger(newTotal) &&
    newTotal >= unavailableCopies &&
    newTotal <= MAX_COPIES;

  const newAvailable = isValid
    ? newTotal - unavailableCopies
    : item.availableCopies;

  const adjustment = newTotal - item.totalCopies;
  const stockStatus = getStockStatus(newAvailable);

  const hasChanges =
    isValid && newTotal !== item.totalCopies;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  function changeQuantity(amount: number) {
    const current = Number.isFinite(newTotal)
      ? newTotal
      : item.totalCopies;

    setTotalCopies(
      String(
        Math.min(
          MAX_COPIES,
          Math.max(
            unavailableCopies,
            current + amount,
          ),
        ),
      ),
    );

    setError("");
  }

  async function handleSave() {
    if (!isValid || !hasChanges || savingRef.current) {
      return;
    }

    savingRef.current = true;
    setIsSaving(true);
    setError("");

    try {
      await onSave(newTotal);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update inventory.",
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();

        if (!savingRef.current) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
          <Layers size={24} />
        </div>

        <div className="flex-1">
          <h2 className="text-lg font-bold text-[#0e4b53]">
            Adjust Inventory
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Manage stock for the selected book format.
          </p>
        </div>

        <button
          type="button"
          aria-label="Close inventory editor"
          disabled={isSaving}
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      <div className="space-y-5 p-6">
        {/* Book information */}
        <div className="flex items-center gap-4 rounded-xl bg-[#f5f7f8] p-4">
          <BookCover
            book={item.book}
            className="h-20 w-14 shrink-0"
          />

          <div className="min-w-0">
            <h3 className="font-bold text-[#0e4b53]">
              {item.book.title}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {item.book.author}
            </p>

            <span className="mt-2 inline-block rounded-md bg-[#eaf2f2] px-3 py-1 text-xs font-semibold text-[#0f6e6a]">
              {item.format}
            </span>
          </div>
        </div>

        {/* Current inventory */}
        <div className="grid grid-cols-3 gap-2">
          {[
            {
              label: "Total",
              value: item.totalCopies,
            },
            {
              label: "Available",
              value: item.availableCopies,
            },
            {
              label: "Unavailable",
              value: unavailableCopies,
            },
          ].map((stock) => (
            <div
              key={stock.label}
              className="rounded-xl border border-slate-200 p-4 text-center"
            >
              <p className="text-xl font-bold text-[#0e4b53]">
                {stock.value}
              </p>

              <p className="mt-1 text-[11px] text-slate-500">
                {stock.label}
              </p>
            </div>
          ))}
        </div>

        {/* Current stock status */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600">
            Current Stock Status
          </span>

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStockColor(item.status)}`}
          >
            {getStockLabel(item.status)}
          </span>
        </div>

        {/* Total copies input */}
        <div>
          <label
            htmlFor="inventory-total"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            New Total Copies
          </label>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Decrease total copies"
              disabled={
                isSaving ||
                newTotal <= unavailableCopies
              }
              onClick={() => changeQuantity(-1)}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-30"
            >
              <Minus size={20} />
            </button>

            <input
              id="inventory-total"
              type="number"
              min={unavailableCopies}
              max={MAX_COPIES}
              step={1}
              disabled={isSaving}
              value={totalCopies}
              onChange={(event) => {
                setTotalCopies(event.target.value);
                setError("");
              }}
              className="h-12 min-w-0 flex-1 rounded-xl border border-slate-200 text-center text-lg font-bold text-[#0e4b53] outline-none focus:border-[#0f6e6a]"
            />

            <button
              type="button"
              aria-label="Increase total copies"
              disabled={
                isSaving ||
                newTotal >= MAX_COPIES
              }
              onClick={() => changeQuantity(1)}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-30"
            >
              <Plus size={20} />
            </button>
          </div>

          <p className="mt-2 text-xs text-slate-400">
            Minimum allowed: {unavailableCopies} copies.
          </p>
        </div>

        {/* Quick restock controls */}
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-600">
            Quick Restock
          </p>

          <div className="grid grid-cols-3 gap-2">
            {[5, 10, 20].map((quantity) => (
              <button
                key={quantity}
                type="button"
                disabled={isSaving}
                onClick={() => changeQuantity(quantity)}
                className="rounded-lg border border-[#c4d7d1] bg-[#f5f7f8] px-3 py-2.5 text-xs font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-50"
              >
                +{quantity} Copies
              </button>
            ))}
          </div>
        </div>

        {/* Available copies preview */}
        <div>
          <label
            htmlFor="inventory-available"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Estimated Available Copies
          </label>

          <input
            id="inventory-available"
            type="number"
            readOnly
            value={newAvailable}
            className="h-12 w-full rounded-xl border border-[#c4d7d1] bg-[#eaf2f2] px-4 text-center text-lg font-bold text-[#0f6e6a]"
          />

          <p className="mt-2 text-xs text-slate-500">
            Newly added copies become available automatically.
          </p>
        </div>

        {/* Inventory preview */}
        <div className="space-y-4 rounded-xl border border-[#c4d7d1] bg-[#eaf2f2] p-4">
          <div className="flex justify-between gap-3 text-xs">
            <span className="text-slate-600">
              Stock Adjustment
            </span>

            <strong className="text-[#0f6e6a]">
              {isValid
                ? `${adjustment > 0 ? "+" : ""}${adjustment} copies`
                : "—"}
            </strong>
          </div>

          <div className="flex justify-between gap-3 text-xs">
            <span className="text-slate-600">
              Available Copies
            </span>

            <strong className="text-[#0f6e6a]">
              {newAvailable}
            </strong>
          </div>

          <div className="flex justify-between gap-3 text-xs">
            <span className="text-slate-600">
              Protected Unavailable Copies
            </span>

            <strong className="text-[#0e4b53]">
              {unavailableCopies}
            </strong>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#c4d7d1] pt-3">
            <span className="text-xs font-semibold text-slate-600">
              New Stock Status
            </span>

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStockColor(stockStatus)}`}
            >
              {getStockLabel(stockStatus)}
            </span>
          </div>
        </div>

        {/* Validation */}
        {!isValid && (
          <p className="text-xs font-medium text-red-600">
            Enter a whole number between
            {" "}{unavailableCopies} and {MAX_COPIES}.
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            <AlertCircle size={17} className="shrink-0" />
            {error}
          </div>
        )}

        {/* Information */}
        <div className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
          <Info
            size={17}
            className="shrink-0 text-[#0f6e6a]"
          />

          <p>
            Inventory is updated independently for each
            book format. Existing unavailable copies
            remain protected. Rental returns and inventory
            corrections must be handled separately.
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 border-t border-slate-100 p-6">
        <button
          type="button"
          disabled={isSaving}
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={
            isSaving ||
            !isValid ||
            !hasChanges
          }
          onClick={() => void handleSave()}
          className="flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? (
            <LoaderCircle
              size={17}
              className="animate-spin"
            />
          ) : (
            <Save size={17} />
          )}

          {isSaving ? "Saving..." : "Save Inventory"}
        </button>
      </div>
    </dialog>
  );
}

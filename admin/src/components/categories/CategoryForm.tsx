
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  Tags,
  X,
  Plus,
  Save,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import CategoryIconPicker from "./CategoryIconPicker";

import { z } from "zod";

import type {
  Category,
  CategoryFormData,
} from "../../types/category.types";

interface CategoryFormProps {
  category: Category | null;
  onClose: () => void;
  onSubmit: (data: CategoryFormData) => Promise<void>;
}

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(100, "Name cannot exceed 100 characters."),

  icon: z
    .string()
    .trim()
    .min(1, "Please select a category icon.")
    .max(100)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Invalid icon name.",
    ),

  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters."),

  sortOrder: z
    .number()
    .int()
    .min(0, "Sort order cannot be negative.")
    .max(9999),

  isActive: z.boolean(),
});

const inputClass = `
  w-full rounded-xl border border-slate-200
  bg-white px-4 py-3 text-sm text-slate-700
  outline-none transition
  focus:border-[#0f6e6a]
  focus:ring-4 focus:ring-[#0f6e6a]/10
  disabled:opacity-60
`;

export default function CategoryForm({
  category,
  onClose,
  onSubmit,
}: CategoryFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [name, setName] = useState(
    category?.name ?? "",
  );

  // Selected category icon
  const [icon, setIcon] = useState(
    category?.icon ?? "book-open",
  );

  const [description, setDescription] = useState(
    category?.description ?? "",
  );

  const [sortOrder, setSortOrder] = useState(
    String(category?.sortOrder ?? 0),
  );

  const [isActive, setIsActive] = useState(
    category?.isActive ?? true,
  );

  const [isSaving, setIsSaving] = useState(false);

  const [error, setError] = useState("");

  const isEditing = Boolean(category);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isSaving) return;

    setError("");

    const result = categorySchema.safeParse({
      name,
      icon,
      description,
      sortOrder: Number(sortOrder),
      isActive,
    });

    if (!result.success) {
      setError(
        result.error.issues[0]?.message ||
          "Please check your category details.",
      );

      return;
    }

    setIsSaving(true);

    try {
      await onSubmit(result.data);

      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to save category.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="category-form-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!isSaving) onClose();
      }}
      className="
        fixed inset-0 m-auto
        max-h-[90dvh] w-[calc(100%-2rem)]
        max-w-xl overflow-y-auto
        rounded-2xl border border-slate-200
        bg-white p-0 shadow-2xl
        backdrop:bg-black/50
        backdrop:backdrop-blur-sm
      "
    >
      {/* Modal header */}
      <div className="flex items-center gap-4 border-b border-slate-100 p-6">

        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
          <Tags size={24} />
        </div>

        <div className="flex-1">
          <h2
            id="category-form-title"
            className="text-xl font-bold text-[#0e4b53]"
          >
            {isEditing
              ? "Edit Category"
              : "Add New Category"}
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            {isEditing
              ? "Update your category information."
              : "Create a category for your library."}
          </p>
        </div>

        <button
          type="button"
          aria-label="Close modal"
          disabled={isSaving}
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
        >
          <X size={20} />
        </button>

      </div>

      <form onSubmit={handleSubmit}>

        <div className="space-y-5 p-6">

          {/* Error message */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
              />

              {error}
            </div>
          )}

          {/* Category name */}
          <div>
            <label
              htmlFor="category-name"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Category Name

              <span className="ml-1 text-red-500">
                *
              </span>
            </label>

            <input
              id="category-name"
              type="text"
              value={name}
              maxLength={100}
              required
              autoFocus
              disabled={isSaving}
              placeholder="e.g. Science Fiction"
              onChange={(event) =>
                setName(event.target.value)
              }
              className={inputClass}
            />

            <p className="mt-2 text-xs text-slate-400">
              The category slug is generated by the server.
            </p>
          </div>

          {/* Category icon picker */}
          <CategoryIconPicker
            value={icon}
            onChange={setIcon}
            categoryName={name}
            disabled={isSaving}
          />

          {/* Description */}
          <div>
            <label
              htmlFor="category-description"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Description
            </label>

            <textarea
              id="category-description"
              rows={4}
              value={description}
              maxLength={500}
              disabled={isSaving}
              placeholder="Enter a short category description..."
              onChange={(event) =>
                setDescription(event.target.value)
              }
              className={`${inputClass} resize-y`}
            />

            <p className="mt-1 text-right text-xs text-slate-400">
              {description.length}/500
            </p>
          </div>

          {/* Sort order */}
          <div>
            <label
              htmlFor="category-sort-order"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Sort Order
            </label>

            <input
              id="category-sort-order"
              type="number"
              min={0}
              max={9999}
              step={1}
              required
              value={sortOrder}
              disabled={isSaving}
              onChange={(event) =>
                setSortOrder(event.target.value)
              }
              className={inputClass}
            />

            <p className="mt-2 text-xs text-slate-400">
              Lower numbers appear first.
            </p>
          </div>

          {/* Active status */}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-[#dce8e5] bg-[#f5f9f8] p-4">

            <div>
              <p className="text-sm font-semibold text-[#0e4b53]">
                Active Category
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Make this category available to customers.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-label="Active category"
              aria-checked={isActive}
              disabled={isSaving}
              onClick={() =>
                setIsActive((previous) => !previous)
              }
              className={`
                relative h-7 w-12 shrink-0
                rounded-full transition-colors
                ${
                  isActive
                    ? "bg-[#0f6e6a]"
                    : "bg-slate-300"
                }
              `}
            >
              <span
                className={`
                  absolute top-1 left-1
                  h-5 w-5 rounded-full bg-white
                  shadow-sm transition-transform
                  ${
                    isActive
                      ? "translate-x-5"
                      : "translate-x-0"
                  }
                `}
              />
            </button>

          </div>

        </div>

        {/* Modal footer */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 bg-slate-50 p-6">

          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53] disabled:opacity-60"
          >
            {isSaving ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : isEditing ? (
              <Save size={18} />
            ) : (
              <Plus size={18} />
            )}

            {isSaving
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Create Category"}
          </button>

        </div>

      </form>

    </dialog>
  );
}

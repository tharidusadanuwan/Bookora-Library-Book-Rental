import {
  Tags,
  Pencil,
  Trash2,
  Power,
  SearchX,
  LoaderCircle,
} from "lucide-react";

import type {
  Category,
} from "../../types/category.types";

interface CategoryTableProps {
  categories: Category[];
  isLoading: boolean;
  busyId: string | null;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  onToggleStatus: (category: Category) => void;
}

export default function CategoryTable({
  categories,
  isLoading,
  busyId,
  onEdit,
  onDelete,
  onToggleStatus,
}: CategoryTableProps) {
  if (isLoading) {
    return (
      <div className="flex min-h-75 flex-col items-center justify-center gap-3">

        <LoaderCircle
          size={30}
          className="animate-spin text-[#0f6e6a]"
        />

        <p className="text-sm text-slate-500">
          Loading categories...
        </p>

      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="flex min-h-75 flex-col items-center justify-center p-8 text-center">

        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf2f2] text-[#0f6e6a]">
          <SearchX size={30} />
        </div>

        <h3 className="text-lg font-semibold text-[#0e4b53]">
          No categories found
        </h3>

        <p className="mt-2 max-w-sm text-sm text-slate-500">
          Create a new category or change your search
          and filter settings.
        </p>

      </div>
    );
  }

  return (
    <div className="overflow-x-auto">

      <table className="w-full min-w-200 text-left text-sm">

        <thead className="border-y border-slate-100 bg-[#f5f7f8] text-xs font-semibold uppercase tracking-wide text-slate-500">

          <tr>
            <th className="px-6 py-4">Category</th>
            <th className="px-6 py-4">Description</th>
            <th className="px-6 py-4">Sort Order</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4">Created</th>
            <th className="px-6 py-4 text-right">
              Actions
            </th>
          </tr>

        </thead>

        <tbody className="divide-y divide-slate-100">

          {categories.map((category) => (
            <tr
              key={category._id}
              className="transition-colors hover:bg-[#f8fbfa]"
            >

              {/* Name and slug */}
              <td className="px-6 py-5">

                <div className="flex items-center gap-3">

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
                    <Tags size={20} />
                  </div>

                  <div>
                    <p className="font-semibold text-[#0e4b53]">
                      {category.name}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {category.slug}
                    </p>
                  </div>

                </div>

              </td>

              {/* Description */}
              <td className="px-6 py-5">
                <p
                  title={category.description || ""}
                  className="max-w-55 truncate text-slate-500"
                >
                  {category.description ||
                    "No description"}
                </p>
              </td>

              {/* Sort order */}
              <td className="px-6 py-5">
                <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  {category.sortOrder}
                </span>
              </td>

              {/* Status */}
              <td className="px-6 py-5">

                <span
                  className={`
                    inline-flex items-center gap-2
                    rounded-full px-3 py-1.5
                    text-xs font-semibold
                    ${
                      category.isActive
                        ? "bg-[#e5f3ed] text-[#0f6e6a]"
                        : "bg-slate-100 text-slate-500"
                    }
                  `}
                >
                  <span
                    className={`
                      h-1.5 w-1.5 rounded-full
                      ${
                        category.isActive
                          ? "bg-[#0f6e6a]"
                          : "bg-slate-400"
                      }
                    `}
                  />

                  {category.isActive
                    ? "Active"
                    : "Inactive"}
                </span>

              </td>

              {/* Created date */}
              <td className="whitespace-nowrap px-6 py-5 text-xs text-slate-500">

                {new Date(
                  category.createdAt,
                ).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}

              </td>

              {/* Actions */}
              <td className="px-6 py-5">

                <div className="flex justify-end gap-2">

                  <button
                    type="button"
                    title="Edit category"
                    aria-label={`Edit ${category.name}`}
                    disabled={busyId !== null}
                    onClick={() => onEdit(category)}
                    className="rounded-lg bg-[#eaf2f2] p-2.5 text-[#0f6e6a] hover:bg-[#c4d7d1] disabled:opacity-50"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    title={
                      category.isActive
                        ? "Deactivate category"
                        : "Activate category"
                    }
                    aria-label={`${
                      category.isActive
                        ? "Deactivate"
                        : "Activate"
                    } ${category.name}`}
                    disabled={busyId !== null}
                    onClick={() =>
                      onToggleStatus(category)
                    }
                    className="rounded-lg bg-slate-100 p-2.5 text-slate-600 hover:bg-slate-200 disabled:opacity-50"
                  >
                    {busyId === category._id ? (
                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                      />
                    ) : (
                      <Power size={16} />
                    )}
                  </button>

                  <button
                    type="button"
                    title="Delete category"
                    aria-label={`Delete ${category.name}`}
                    disabled={busyId !== null}
                    onClick={() => onDelete(category)}
                    className="rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                  </button>

                </div>

              </td>

            </tr>
          ))}

        </tbody>

      </table>

    </div>
  );
}
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Tags,
  Plus,
  Search,
  CheckCircle,
  Archive,
  RefreshCw,
  AlertCircle,
  ArrowDownUp,
} from "lucide-react";

import { Link } from "react-router-dom";
import { toast } from "sonner";

import { categoryApi } from "../../api/category.api";
import { adminSession } from "../../api/auth.session";

import CategoryForm from "../../components/categories/CategoryForm";
import CategoryTable from "../../components/categories/CategoryTable";
import DeleteCategoryModal from "../../components/categories/DeleteCategoryModal";

import type {
  Category,
  CategoryFormData,
  CategoryStatus,
} from "../../types/category.types";

type SortOption = "order" | "name" | "newest";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>(
    [],
  );

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [status, setStatus] =
    useState<CategoryStatus>("all");

  const [sort, setSort] =
    useState<SortOption>("order");

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);

  const [deletingCategory, setDeletingCategory] =
    useState<Category | null>(null);

  const [busyId, setBusyId] =
    useState<string | null>(null);

  const hasSession = Boolean(adminSession.getToken());

  // Load categories from the backend.
  const loadCategories = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setError("");

      try {
        const data = await categoryApi.getAll(signal);

        if (!signal?.aborted) {
          setCategories(data);
        }
      } catch (error) {
        if (signal?.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load categories.",
        );
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
  const controller = new AbortController();

  const timer = window.setTimeout(() => {
    if (!controller.signal.aborted) {
      void loadCategories(controller.signal);
    }
  }, 0);

  return () => {
    window.clearTimeout(timer);
    controller.abort();
  };
}, [loadCategories]);

  // Category statistics.
  const activeCount = categories.filter(
    (category) => category.isActive,
  ).length;

  const inactiveCount =
    categories.length - activeCount;

  const statistics = [
    {
      title: "Total Categories",
      value: categories.length,
      icon: Tags,
      color: "bg-[#eaf2f2] text-[#0f6e6a]",
    },
    {
      title: "Active Categories",
      value: activeCount,
      icon: CheckCircle,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Inactive Categories",
      value: inactiveCount,
      icon: Archive,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  // Search, filter and sort.
  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    return categories
      .filter((category) => {
        const matchesSearch =
          !query ||
          category.name.toLowerCase().includes(query) ||
          category.slug.toLowerCase().includes(query) ||
          (category.description ?? "")
            .toLowerCase()
            .includes(query);

        const matchesStatus =
          status === "all" ||
          (status === "active" && category.isActive) ||
          (status === "inactive" && !category.isActive);

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (sort === "name") {
          return a.name.localeCompare(b.name);
        }

        if (sort === "newest") {
          return (
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
          );
        }

        return (
          a.sortOrder - b.sortOrder ||
          a.name.localeCompare(b.name)
        );
      });
  }, [categories, search, status, sort]);

  // Open add category form.
  function handleAdd() {
    setEditingCategory(null);
    setIsFormOpen(true);
  }

  // Open edit category form.
  function handleEdit(category: Category) {
    setEditingCategory(category);
    setIsFormOpen(true);
  }

  // Close category form.
  function handleCloseForm() {
    setIsFormOpen(false);
    setEditingCategory(null);
  }

  // Create or update category.
  async function handleSave(data: CategoryFormData) {
    if (editingCategory) {
      await categoryApi.update(
        editingCategory._id,
        data,
      );

      toast.success("Category updated successfully.");
    } else {
      await categoryApi.create(data);

      toast.success("Category created successfully.");
    }

    await loadCategories();
  }

  // Activate or deactivate category.
  async function handleToggleStatus(
    category: Category,
  ) {
    if (busyId) return;

    setBusyId(category._id);

    try {
      await categoryApi.updateStatus(
        category._id,
        !category.isActive,
      );

      toast.success(
        category.isActive
          ? "Category deactivated successfully."
          : "Category activated successfully.",
      );

      await loadCategories();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update category status.",
      );
    } finally {
      setBusyId(null);
    }
  }

  // Delete category.
  async function handleDelete() {
    if (!deletingCategory) return;

    await categoryApi.remove(deletingCategory._id);

    toast.success("Category deleted successfully.");

    await loadCategories();
  }

  return (
    <div className="mx-auto max-w-400 space-y-7">

      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0e4b53] sm:text-3xl">
            Categories
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Organize and manage your library categories.
          </p>
        </div>

        <button
          type="button"
          disabled={!hasSession || busyId !== null}
          onClick={handleAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0e4b53] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={19} />

          Add Category
        </button>

      </div>

      {/* Category statistics */}
      <div className="grid gap-4 sm:grid-cols-3">

        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >

              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.color}`}
              >
                <Icon size={23} />
              </div>

              <p className="mt-5 text-3xl font-bold text-[#0e4b53]">
                {isLoading || error
                  ? "—"
                  : item.value}
              </p>

              <p className="mt-2 text-sm font-medium text-slate-500">
                {item.title}
              </p>

            </div>
          );
        })}

      </div>

      {/* Category management table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        {/* Table header */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">

          <div>
            <h2 className="text-lg font-bold text-[#0e4b53]">
              All Categories
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              View and manage your book categories.
            </p>
          </div>

          <button
            type="button"
            aria-label="Refresh categories"
            title="Refresh categories"
            disabled={
              isLoading ||
              !hasSession ||
              busyId !== null
            }
            onClick={() => void loadCategories()}
            className="rounded-xl border border-slate-200 p-3 text-[#0f6e6a] transition hover:bg-[#eaf2f2] disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={
                isLoading ? "animate-spin" : ""
              }
            />
          </button>

        </div>

        {/* Search and filters */}
        <div className="flex flex-col gap-3 px-6 pb-6 lg:flex-row">

          {/* Search */}
          <div className="relative flex-1">

            <Search
              size={19}
              className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              aria-label="Search categories"
              placeholder="Search categories..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="h-12 w-full rounded-xl border border-slate-200 pr-4 pl-12 text-sm outline-none focus:border-[#0f6e6a] focus:ring-4 focus:ring-[#0f6e6a]/10"
            />

          </div>

          {/* Status filter */}
          <select
            aria-label="Filter category status"
            value={status}
            onChange={(event) =>
              setStatus(
                event.target.value as CategoryStatus,
              )
            }
            className="h-12 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-600 outline-none focus:border-[#0f6e6a]"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          {/* Sorting */}
          <div className="relative">

            <ArrowDownUp
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
            />

            <select
              aria-label="Sort categories"
              value={sort}
              onChange={(event) =>
                setSort(
                  event.target.value as SortOption,
                )
              }
              className="h-12 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm text-slate-600 outline-none focus:border-[#0f6e6a]"
            >
              <option value="order">Sort Order</option>
              <option value="name">Name A–Z</option>
              <option value="newest">Newest First</option>
            </select>

          </div>

        </div>

        {/* Error or authentication notice */}
        {error && (
          <div
            role="alert"
            className="mx-6 mb-6 flex flex-wrap items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
          >

            <AlertCircle
              size={20}
              className="shrink-0 text-amber-600"
            />

            <div className="flex-1">

              <p className="text-sm font-semibold text-amber-800">
                Unable to load categories
              </p>

              <p className="mt-1 text-xs leading-relaxed text-amber-700">
                {error}
              </p>

            </div>

            {!hasSession ? (
              <Link
                to="/login"
                className="rounded-lg bg-[#0f6e6a] px-4 py-2 text-xs font-semibold text-white"
              >
                Sign In
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void loadCategories()}
                className="rounded-lg border border-amber-300 px-4 py-2 text-xs font-semibold text-amber-800"
              >
                Try Again
              </button>
            )}

          </div>
        )}

        {/* Category table */}
{!error && (
  <div className="h-[300px] overflow-auto">
    <CategoryTable
      categories={filteredCategories}
      isLoading={isLoading}
      busyId={busyId}
      onEdit={handleEdit}
      onDelete={setDeletingCategory}
      onToggleStatus={(category) =>
        void handleToggleStatus(category)
      }
    />
  </div>
)}

        {/* Table footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">

          <p className="text-xs text-slate-500">
            {error || isLoading
              ? "Category data unavailable"
              : `Showing ${filteredCategories.length} of ${categories.length} categories`}
          </p>

          {(search || status !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("all");
              }}
              className="text-xs font-semibold text-[#0f6e6a] hover:underline"
            >
              Clear Filters
            </button>
          )}

        </div>

      </section>

      {/* Add and edit category modal */}
      {isFormOpen && (
        <CategoryForm
          category={editingCategory}
          onClose={handleCloseForm}
          onSubmit={handleSave}
        />
      )}

      {/* Delete confirmation modal */}
      {deletingCategory && (
        <DeleteCategoryModal
          category={deletingCategory}
          onClose={() => setDeletingCategory(null)}
          onConfirm={handleDelete}
        />
      )}

    </div>
  );
}
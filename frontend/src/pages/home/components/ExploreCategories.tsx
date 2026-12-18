
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowRight,
  BookOpen,
  Ellipsis,
  AlertCircle,
  RefreshCw,
  FolderOpen,
} from "lucide-react";

import {
  DynamicIcon,
  iconNames,
} from "lucide-react/dynamic";

import type { IconName } from "lucide-react/dynamic";

import { categoryApi } from "../../../api/category.api";

import type { Category } from "../../../types/category.types";

// Maximum number of category cards before the More button.
const MAX_VISIBLE_CATEGORIES = 7;

// Validate database icon names against the Lucide icon library.
const availableIcons = new Set<string>(iconNames);

// Resolve the icon name dynamically from the database.
function resolveIconName(icon?: string): IconName {
  if (icon && availableIcons.has(icon)) {
    return icon as IconName;
  }

  return "book-open";
}

// Reusable dynamic category icon.
function CategoryIcon({ icon }: { icon?: string }) {
  return (
    <DynamicIcon
      name={resolveIconName(icon)}
      size={30}
      strokeWidth={1.7}
      className="
        shrink-0 text-[#0e4b53]
        transition-transform duration-200
        group-hover:scale-110
      "
      fallback={() => (
        <BookOpen
          size={30}
          strokeWidth={1.7}
          className="text-[#0e4b53]"
        />
      )}
    />
  );
}

// Shared category card design.
const categoryCardClass = `
  group flex h-[92px] min-w-[112px]
  flex-col items-center justify-center
  gap-2 rounded-xl px-3 py-3
  text-[#102c36]
  transition-all duration-200
  hover:bg-[#c4d7d1]
  focus-visible:outline-2
  focus-visible:outline-[#0f6e6a]
`;

export const ExploreCategories = () => {
  const [categories, setCategories] =
    useState<Category[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [showAll, setShowAll] =
    useState(false);

  // Fetch active categories from the backend.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      setIsLoading(true);
      setError("");

      try {
        const data = await categoryApi.getAll(
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setCategories(data);
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load categories.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    const timer = window.setTimeout(() => {
      void loadCategories();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [refreshKey]);

  // Determine whether additional categories exist.
  const hasMore =
    categories.length > MAX_VISIBLE_CATEGORIES;

  // Show the first seven categories by default.
  const visibleCategories = showAll
    ? categories
    : categories.slice(0, MAX_VISIBLE_CATEGORIES);

  return (
    <section
      id="categories"
      className="
        mx-auto w-full max-w-[1440px]
        px-5 py-6
        sm:px-8
        lg:px-12 lg:py-8
      "
    >
      {/* Section Header */}
      <div
        className="
          mb-4 flex items-center
          justify-between gap-3
        "
      >
        <h2
          className="
            text-xl font-bold tracking-tight
            text-[#102c36]
            sm:text-2xl
            lg:text-[28px]
          "
        >
          Explore by Category
        </h2>

        <Link
          to="/books"
          className="
            inline-flex shrink-0 items-center
            gap-2 text-xs font-semibold
            text-[#0f6e6a]
            transition-colors
            hover:text-[#0e4b53]
            sm:text-sm
          "
        >
          <span className="hidden sm:inline">
            View All Categories
          </span>

          <span className="sm:hidden">
            View All
          </span>

          <ArrowRight size={16} />
        </Link>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div
          role="status"
          aria-label="Loading categories"
          className="
            grid grid-flow-col
            auto-cols-[112px] gap-2.5
            overflow-hidden
            lg:grid-flow-row
            lg:grid-cols-8
          "
        >
          {Array.from({ length: 8 }).map(
            (_, index) => (
              <div
                key={index}
                className="
                  flex h-[92px]
                  animate-pulse flex-col
                  items-center justify-center
                  gap-2 rounded-xl
                  bg-[#eaf2f2]
                "
              >
                <div
                  className="
                    h-8 w-8 rounded-md
                    bg-[#c4d7d1]
                  "
                />

                <div
                  className="
                    h-3 w-16 rounded
                    bg-[#c4d7d1]
                  "
                />
              </div>
            ),
          )}
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div
          role="alert"
          className="
            flex flex-col items-center
            justify-center gap-3
            rounded-xl border
            border-red-100 bg-white
            px-6 py-8 text-center
          "
        >
          <AlertCircle
            size={28}
            className="text-red-500"
          />

          <h3
            className="
              font-semibold text-[#0e4b53]
            "
          >
            Unable to load categories
          </h3>

          <p className="text-sm text-slate-500">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              setRefreshKey(
                (previous) => previous + 1,
              )
            }
            className="
              inline-flex items-center
              gap-2 rounded-lg
              bg-[#0f6e6a] px-4 py-2
              text-sm font-medium
              text-white
              transition-colors
              hover:bg-[#0e4b53]
            "
          >
            <RefreshCw size={15} />

            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading &&
        !error &&
        categories.length === 0 && (
          <div
            className="
              flex flex-col items-center
              justify-center gap-3
              rounded-xl bg-[#eaf2f2]
              px-6 py-8 text-center
            "
          >
            <FolderOpen
              size={32}
              className="text-[#0f6e6a]"
            />

            <h3
              className="
                font-semibold text-[#0e4b53]
              "
            >
              No categories available
            </h3>

            <p className="text-sm text-slate-500">
              New categories will appear here soon.
            </p>
          </div>
        )}

      {/* Dynamic Category Cards */}
      {!isLoading &&
        !error &&
        categories.length > 0 && (
          <div
            id="category-card-list"
            className={
              showAll
                ? `
                  grid grid-cols-2
                  gap-2.5 sm:grid-cols-4
                  md:grid-cols-6
                  lg:grid-cols-8
                `
                : `
                  grid grid-flow-col
                  auto-cols-[112px]
                  gap-2.5
                  overflow-x-auto
                  overscroll-x-contain
                  pb-2
                  [scrollbar-width:none]
                  [&::-webkit-scrollbar]:hidden
                  sm:auto-cols-[135px]
                  lg:grid-flow-row
                  lg:grid-cols-8
                  lg:overflow-visible
                  lg:pb-0
                `
            }
          >
            {visibleCategories.map(
              (category, index) => (
                <Link
                  key={category._id}
                  to={`/books?category=${encodeURIComponent(
                    category.name,
                  )}`}
                  title={category.name}
                  className={`
                    ${categoryCardClass}
                    ${
                      index === 0
                        ? "bg-[#c5e1dd]"
                        : "bg-[#eaf2f2]"
                    }
                  `}
                >
                  {/* Dynamic icon from MongoDB */}
                  <CategoryIcon
                    icon={category.icon}
                  />

                  {/* Dynamic category name */}
                  <span
                    className="
                      line-clamp-2
                      text-center
                      text-xs font-semibold
                      leading-tight
                      sm:text-[13px]
                    "
                  >
                    {category.name}
                  </span>
                </Link>
              ),
            )}

            {/* More / Show Less Card */}
            {hasMore && (
              <button
                type="button"
                aria-expanded={showAll}
                aria-controls="category-card-list"
                onClick={() =>
                  setShowAll(
                    (previous) => !previous,
                  )
                }
                className={`
                  ${categoryCardClass}
                  bg-[#eaf2f2]
                `}
              >
                <Ellipsis
                  size={30}
                  strokeWidth={1.8}
                  className="
                    text-[#0e4b53]
                    transition-transform
                    duration-200
                    group-hover:scale-110
                  "
                />

                <span
                  className="
                    text-center
                    text-xs font-semibold
                    sm:text-[13px]
                  "
                >
                  {showAll ? "Show Less" : "More"}
                </span>
              </button>
            )}
          </div>
        )}
    </section>
  );
};

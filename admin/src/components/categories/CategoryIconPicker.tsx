
import { useMemo, useState } from "react";

import {
  BookOpen,
  Search,
  Check,
} from "lucide-react";

import {
  DynamicIcon,
  iconNames,
} from "lucide-react/dynamic";

import type { IconName } from "lucide-react/dynamic";

interface CategoryIconPickerProps {
  value: string;
  onChange: (icon: string) => void;
  categoryName?: string;
  disabled?: boolean;
}

const availableIcons = new Set<string>(iconNames);

const recommendedIcons = [
  "book-open",
  "library-big",
  "graduation-cap",
  "book-image",
  "laptop",
  "chart-no-axes-combined",
  "sprout",
  "microscope",
  "landmark",
  "search",
  "heart",
  "brain",
  "globe",
  "palette",
  "music",
  "flask-conical",
  "camera",
  "calculator",
  "briefcase-business",
  "languages",
  "rocket",
  "leaf",
  "plane",
  "utensils",
];

export function CategoryIcon({
  name,
  size = 24,
  className = "",
}: {
  name?: string;
  size?: number;
  className?: string;
}) {
  const iconName = (
    name && availableIcons.has(name)
      ? name
      : "book-open"
  ) as IconName;

  return (
    <DynamicIcon
      name={iconName}
      size={size}
      strokeWidth={1.7}
      className={className}
      fallback={() => (
        <BookOpen
          size={size}
          strokeWidth={1.7}
          className={className}
        />
      )}
    />
  );
}

export default function CategoryIconPicker({
  value,
  onChange,
  categoryName = "",
  disabled = false,
}: CategoryIconPickerProps) {
  const [search, setSearch] = useState("");

  const [showAll, setShowAll] = useState(false);

  const filteredIcons = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-");

    if (query) {
      return iconNames.filter((name) =>
        name.includes(query),
      );
    }

    if (showAll) {
      return [...iconNames];
    }

    return recommendedIcons.filter((name) =>
      availableIcons.has(name),
    );
  }, [search, showAll]);

  const [visibleCount, setVisibleCount] =
    useState(48);

  const visibleIcons = filteredIcons.slice(
    0,
    visibleCount,
  );

  return (
    <fieldset
      disabled={disabled}
      className="space-y-3"
    >
      <legend className="mb-2 text-sm font-semibold text-[#0e4b53]">
        Category Icon
      </legend>

      {/* Selected icon preview */}
      <div className="flex items-center gap-4 rounded-xl border border-[#c4d7d1] bg-[#eaf2f2] p-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white text-[#0e4b53]">
          <CategoryIcon
            name={value}
            size={32}
          />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#0e4b53]">
            {categoryName || "Category Preview"}
          </p>

          <p className="mt-1 break-all text-xs text-slate-500">
            {value || "book-open"}
          </p>
        </div>
      </div>

      {/* Search icons */}
      <div className="relative">
        <Search
          size={17}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          type="search"
          aria-label="Search category icons"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setVisibleCount(48);
          }}
          placeholder="Search icons..."
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#0f6e6a]"
        />
      </div>

      {/* Icon selection controls */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">
          {search
            ? `${filteredIcons.length} icons found`
            : showAll
              ? "All available icons"
              : "Recommended icons"}
        </p>

        <button
          type="button"
          onClick={() => {
            setShowAll((previous) => !previous);
            setSearch("");
            setVisibleCount(48);
          }}
          className="text-xs font-semibold text-[#0f6e6a] hover:underline"
        >
          {showAll
            ? "Recommended"
            : "View All Icons"}
        </button>
      </div>

      {/* Scrollable icon grid */}
      <div className="max-h-[240px] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 p-2">
        {visibleIcons.length > 0 ? (
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
            {visibleIcons.map((name) => {
              const isSelected = value === name;

              return (
                <button
                  key={name}
                  type="button"
                  title={name}
                  aria-label={`Select ${name} icon`}
                  aria-pressed={isSelected}
                  onClick={() => onChange(name)}
                  className={`
                    relative flex h-14
                    items-center justify-center
                    rounded-lg border
                    transition-colors
                    ${
                      isSelected
                        ? "border-[#0f6e6a] bg-[#c5e1dd] text-[#0e4b53]"
                        : "border-transparent bg-[#f5f7f8] text-slate-600 hover:bg-[#eaf2f2]"
                    }
                  `}
                >
                  <CategoryIcon
                    name={name}
                    size={23}
                  />

                  {isSelected && (
                    <span className="absolute right-1 top-1 rounded-full bg-[#0f6e6a] p-0.5 text-white">
                      <Check size={10} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-slate-500">
            No matching icons found.
          </p>
        )}

        {filteredIcons.length > visibleCount && (
          <button
            type="button"
            onClick={() =>
              setVisibleCount(
                (previous) => previous + 48,
              )
            }
            className="mt-3 w-full rounded-lg bg-[#eaf2f2] py-2 text-xs font-semibold text-[#0f6e6a]"
          >
            Load More Icons
          </button>
        )}
      </div>

      <p className="text-xs text-slate-400">
        This icon will appear on the customer
        homepage.
      </p>
    </fieldset>
  );
}

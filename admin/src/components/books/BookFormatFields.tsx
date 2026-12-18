import {
  Book,
  BookOpen,
  Tablet,
  Layers,
  Check,
} from "lucide-react";

import type {
  BookFormat,
} from "../../types/book.types";

import type {
  FormatFields,
} from "../../types/book-create.types";

interface BookFormatFieldsProps {
  formats: FormatFields;
  onChange: (formats: FormatFields) => void;
  disabled?: boolean;
}

const formatOptions = [
  {
    name: "Hardcover",
    description: "Premium hardbound edition",
    icon: Book,
  },
  {
    name: "Paperback",
    description: "Standard softcover edition",
    icon: BookOpen,
  },
  {
    name: "E-Book",
    description: "Digital book edition",
    icon: Tablet,
  },
] as const;

export default function BookFormatFields({
  formats,
  onChange,
  disabled = false,
}: BookFormatFieldsProps) {
  function toggleFormat(format: BookFormat) {
    onChange({
      ...formats,
      [format]: {
        ...formats[format],
        enabled: !formats[format].enabled,
      },
    });
  }

  function updateCopies(
    format: BookFormat,
    value: string,
  ) {
    onChange({
      ...formats,
      [format]: {
        ...formats[format],
        totalCopies: Number(value),
      },
    });
  }

  const selectedFormats = Object.values(
    formats,
  ).filter((format) => format.enabled);

  const totalCopies = selectedFormats.reduce(
    (total, format) =>
      total + format.totalCopies,
    0,
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 p-5">

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
          <Layers size={22} />
        </div>

        <div>
          <h2 className="font-bold text-[#0e4b53]">
            Book Formats & Inventory
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Select at least one format and enter
            the stock quantity.
          </p>
        </div>

      </div>

      <div className="space-y-4 p-5">

        {formatOptions.map((option) => {
          const Icon = option.icon;
          const field = formats[option.name];

          return (
            <div
              key={option.name}
              className={`
                rounded-xl border p-4 transition
                ${
                  field.enabled
                    ? "border-[#c4d7d1] bg-[#f5f9f8]"
                    : "border-slate-200 bg-white"
                }
              `}
            >

              <button
                type="button"
                role="checkbox"
                aria-checked={field.enabled}
                disabled={disabled}
                onClick={() =>
                  toggleFormat(option.name)
                }
                className="flex w-full items-center gap-3 text-left disabled:opacity-60"
              >

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
                  <Icon size={23} />
                </div>

                <div className="flex-1">

                  <p className="text-sm font-semibold text-[#0e4b53]">
                    {option.name}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {option.description}
                  </p>

                </div>

                <div
                  className={`
                    flex h-6 w-6 shrink-0
                    items-center justify-center
                    rounded-md border transition
                    ${
                      field.enabled
                        ? "border-[#0f6e6a] bg-[#0f6e6a] text-white"
                        : "border-slate-300 bg-white"
                    }
                  `}
                >
                  {field.enabled && (
                    <Check size={17} />
                  )}
                </div>

              </button>

              {field.enabled && (
                <div className="mt-5 grid gap-4 border-t border-[#dce8e5] pt-4 sm:grid-cols-2">

                  <div>

                    <label
                      htmlFor={`copies-${option.name}`}
                      className="mb-2 block text-xs font-semibold text-slate-600"
                    >
                      Total Copies *
                    </label>

                    <input
                      id={`copies-${option.name}`}
                      type="number"
                      min={1}
                      max={10000}
                      step={1}
                      required
                      disabled={disabled}
                      value={field.totalCopies}
                      onChange={(event) =>
                        updateCopies(
                          option.name,
                          event.target.value,
                        )
                      }
                      className="h-11 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#0f6e6a]"
                    />

                  </div>

                  <div>

                    <label
                      htmlFor={`available-${option.name}`}
                      className="mb-2 block text-xs font-semibold text-slate-600"
                    >
                      Initial Available Copies
                    </label>

                    <input
                      id={`available-${option.name}`}
                      type="number"
                      value={field.totalCopies}
                      readOnly
                      className="h-11 w-full rounded-lg border border-[#dce8e5] bg-[#eaf2f2] px-4 text-sm font-semibold text-[#0f6e6a] outline-none"
                    />

                  </div>

                </div>
              )}

            </div>
          );
        })}

        {/* Inventory summary */}
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#0e4b53] p-5 text-white">

          <div>
            <p className="text-xs text-white/70">
              Selected Formats
            </p>

            <p className="mt-2 text-2xl font-bold">
              {selectedFormats.length}
            </p>
          </div>

          <div className="border-l border-white/20 pl-5">
            <p className="text-xs text-white/70">
              Total Initial Copies
            </p>

            <p className="mt-2 text-2xl font-bold">
              {totalCopies}
            </p>
          </div>

        </div>

        <p className="text-xs leading-relaxed text-slate-400">
          All copies are initially available for rental.
          Inventory will be updated when customers
          rent or return books.
        </p>

      </div>

    </section>
  );
}
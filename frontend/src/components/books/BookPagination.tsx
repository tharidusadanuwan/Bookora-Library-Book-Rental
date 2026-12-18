import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface BookPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const BookPagination = ({
  page,
  totalPages,
  onPageChange,
}: BookPaginationProps) => {
  if (totalPages <= 1) {
    return null;
  }

  const firstPage = Math.max(
    1,
    Math.min(page - 2, totalPages - 4),
  );

  const lastPage = Math.min(
    totalPages,
    firstPage + 4,
  );

  const pages = Array.from(
    { length: lastPage - firstPage + 1 },
    (_, index) => firstPage + index,
  );

  const buttonClass = `
    flex h-10 min-w-10 items-center
    justify-center rounded-lg border
    border-[#c4d7d1] px-3 text-sm
    font-semibold transition-colors
    disabled:cursor-not-allowed
    disabled:opacity-40
  `;

  return (
    <nav
      aria-label="Book catalog pagination"
      className="mt-10 flex flex-wrap items-center justify-center gap-2"
    >
      {/* Previous */}
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={`${buttonClass} bg-white text-[#0e4b53] hover:bg-[#e8f1f1]`}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      {/* Page Numbers */}
      {pages.map((pageNumber) => (
        <button
          key={pageNumber}
          type="button"
          aria-current={
            page === pageNumber ? "page" : undefined
          }
          onClick={() => onPageChange(pageNumber)}
          className={`
            ${buttonClass}
            ${
              page === pageNumber
                ? "border-[#0f6e6a] bg-[#0f6e6a] text-white"
                : "bg-white text-[#0e4b53] hover:bg-[#e8f1f1]"
            }
          `}
        >
          {pageNumber}
        </button>
      ))}

      {/* Next */}
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className={`${buttonClass} bg-white text-[#0e4b53] hover:bg-[#e8f1f1]`}
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </nav>
  );
};
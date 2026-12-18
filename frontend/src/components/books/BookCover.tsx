import { useState } from "react";
import { BookOpen } from "lucide-react";

import type { Book } from "../../types/book.types";

interface BookCoverProps {
  book: Book;
  className?: string;
}

const categoryColors = {
  Fiction: "bg-[#0e4b53]",
  "Non-Fiction": "bg-[#6d7052]",
  Academic: "bg-[#344c67]",
  Comics: "bg-[#59445e]",
};

export const BookCover = ({
  book,
  className = "",
}: BookCoverProps) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(
    null,
  );

  return (
    <div
      className={`
        relative aspect-[2/3] w-full
        overflow-hidden rounded-md
        shadow-md ${className}
      `}
    >
      {book.coverUrl && failedUrl !== book.coverUrl ? (
        <img
          src={book.coverUrl}
          alt={`Cover of ${book.title}`}
          loading="lazy"
          onError={() => setFailedUrl(book.coverUrl ?? null)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className={`
            relative flex h-full w-full
            flex-col items-center justify-between
            overflow-hidden px-4 py-6 text-white
            ${categoryColors[book.category as keyof typeof categoryColors] ?? "bg-[#0e4b53]"}
          `}
        >
          <div className="absolute inset-y-0 left-0 w-2 bg-black/15" />

          <div className="absolute inset-3 rounded-sm border border-white/20" />

          <BookOpen
            strokeWidth={1.4}
            className="relative h-8 w-8 opacity-80"
          />

          <div className="relative text-center">
            <p className="mb-3 text-[9px] uppercase tracking-[0.2em] text-white/70">
              Bookora Collection
            </p>

            <h3 className="text-lg font-bold leading-tight">
              {book.title}
            </h3>
          </div>

          <p className="relative text-center text-xs text-white/80">
            {book.author}
          </p>
        </div>
      )}
    </div>
  );
};
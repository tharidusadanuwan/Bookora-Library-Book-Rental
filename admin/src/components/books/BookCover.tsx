import { useState } from "react";
import { BookOpen } from "lucide-react";

import type { Book } from "../../types/book.types";

interface BookCoverProps {
  book: Book;
  className?: string;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

function resolveCoverUrl(book: Book): string {
  const apiOrigin = new URL(API_BASE_URL).origin;

  if (book.coverUrl) {
    return new URL(
      book.coverUrl,
      `${API_BASE_URL}/`,
    ).href;
  }

  if (book.coverImageId) {
    return `${apiOrigin}/api/v1/books/${encodeURIComponent(
      book._id,
    )}/cover`;
  }

  return "";
}

export default function BookCover({
  book,
  className = "",
}: BookCoverProps) {
  const [failedUrl, setFailedUrl] = useState("");

  const imageUrl = resolveCoverUrl(book);

  const showImage =
    imageUrl && failedUrl !== imageUrl;

  return (
    <div
      className={`
        relative flex shrink-0 items-center
        justify-center overflow-hidden rounded-lg
        border border-slate-200 bg-[#eaf2f2]
        ${className || "h-20 w-14"}
      `}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt={`${book.title} cover`}
          loading="lazy"
          onError={() => setFailedUrl(imageUrl)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 p-2 text-[#0f6e6a]">
          <BookOpen size={23} strokeWidth={1.5} />

          <span className="line-clamp-2 text-center text-[8px] font-medium">
            {book.title}
          </span>
        </div>
      )}
    </div>
  );
}
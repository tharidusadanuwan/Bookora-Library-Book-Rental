import { Link } from "react-router-dom";

import {
  Minus,
  Plus,
  Trash2,
} from "lucide-react";

import { BookCover } from "../books/BookCover";

import {
  RENTAL_CONFIG,
  formatCurrency,
} from "../../config/rental.config";

import type {
  CartItem as CartItemType,
} from "../../types/cart.types";

interface CartItemProps {
  item: CartItemType;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

export const CartItem = ({
  item,
  onQuantityChange,
  onRemove,
}: CartItemProps) => {
  const availableCopies = item.book
    ? (item.book.formats[item.format as keyof typeof item.book.formats]?.availableCopies ?? 0)
    : 0;

  const itemTotal = item.book
    ? item.quantity * (RENTAL_CONFIG.rentalFee + RENTAL_CONFIG.deposit)
    : 0;

  const quantityButtonClass = `
    flex h-9 w-9 items-center
    justify-center text-[#0e4b53]
    transition-colors
    hover:bg-[#e8f1f1]
    disabled:cursor-not-allowed
    disabled:opacity-40
  `;

  return (
    <article
      className="
        flex flex-wrap items-start gap-4
        rounded-2xl border border-[#c4d7d1]/70
        bg-white p-4 sm:p-5
      "
    >
      {/* Book Cover */}
      <Link
        to={`/books/${item.bookId}`}
        className="w-[85px] shrink-0 sm:w-[100px]"
      >
        <BookCover book={item.book || {
          _id: item.bookId,
          title: "",
          author: "",
          description: "",
          category: "",
          coverImageId: null,
          formats: {},
        }} />
      </Link>

      {/* Book Information */}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-[#0f6e6a]">
          {item.book?.category ?? ""}
        </p>

        <Link to={`/books/${item.bookId}`}>
          <h2 className="mt-1 text-base font-bold text-[#0e4b53] hover:text-[#0f6e6a] sm:text-lg">
            {item.book?.title ?? "Book"}
          </h2>
        </Link>

        <p className="mt-1 text-sm text-neutral-500">
          {item.book?.author ?? ""}
        </p>

        <span className="mt-3 inline-flex rounded-md bg-[#e8f1f1] px-2.5 py-1 text-xs font-medium text-[#0e4b53]">
          {item.format}
        </span>

        <p className="mt-2 text-xs text-neutral-500">
          {availableCopies} copies available
        </p>

        {item.quantity > availableCopies && (
          <p className="mt-2 text-xs text-red-600">
            Please reduce the rental quantity.
          </p>
        )}

        {/* Quantity Controls */}
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center overflow-hidden rounded-lg border border-[#c4d7d1]">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={item.quantity <= 1}
              onClick={() =>
                onQuantityChange(item.quantity - 1)
              }
              className={quantityButtonClass}
            >
              <Minus className="h-4 w-4" />
            </button>

            <span className="flex h-9 w-10 items-center justify-center border-x border-[#c4d7d1] text-sm font-semibold text-[#0e4b53]">
              {item.quantity}
            </span>

            <button
              type="button"
              aria-label="Increase quantity"
              disabled={
                item.quantity >= availableCopies
              }
              onClick={() =>
                onQuantityChange(item.quantity + 1)
              }
              className={quantityButtonClass}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onRemove}
            className="flex items-center gap-1.5 text-xs font-medium text-red-500 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
            Remove
          </button>
        </div>
      </div>

      {/* Price */}
      <div className="w-full border-t border-[#c4d7d1]/50 pt-3 text-right sm:w-auto sm:border-0 sm:pt-0">
        <p className="text-lg font-bold text-[#0e4b53]">
          {formatCurrency(itemTotal)}
        </p>

        <p className="mt-1 text-xs text-neutral-500">
          Rental + deposit
        </p>

        <p className="mt-2 text-xs text-neutral-500">
          {formatCurrency(
            RENTAL_CONFIG.rentalFee +
            RENTAL_CONFIG.deposit,
          )}{" "}
          per copy
        </p>
      </div>
    </article>
  );
};
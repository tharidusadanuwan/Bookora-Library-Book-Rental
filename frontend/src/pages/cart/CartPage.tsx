import { useState } from "react";

import { Link } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  ShoppingCart,
  Trash2,
  AlertCircle,
} from "lucide-react";

import { useCart } from "../../hooks/useCart";

import { CartItem } from "../../components/cart/CartItem";

import { CartSummary } from "../../components/cart/CartSummary";

export const CartPage = () => {
  const {
    items,
    totals,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [error, setError] = useState("");

  const handleAction = async (
  action: () => Promise<void>,
): Promise<void> => {
  setError("");

  try {
    await action();
  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "Unable to update your rental cart.",
    );
  }
};

  const hasUnavailableItems = items.some(
    (item) =>
      item.book &&
      item.quantity >
      (
        item.book.formats[item.format as keyof typeof item.book.formats]
          ?.availableCopies ?? 0
      ),
  );

  return (
    <main className="w-full py-8 sm:py-12">
      {/* Back Navigation */}
      <Link
        to="/books"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0f6e6a] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Continue Browsing
      </Link>

      {/* Page Heading */}
      <section className="mb-8 rounded-2xl bg-[#e8f1f1] px-6 py-10 sm:px-10">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white">
            <ShoppingCart className="h-7 w-7 text-[#0f6e6a]" />
          </div>

          <div>
            <h1 className="text-3xl font-bold text-[#0e4b53]">
              Your Rental Cart
            </h1>

            <p className="mt-2 text-sm text-neutral-600">
              Review your selected books and rental
              quantities.
            </p>
          </div>
        </div>
      </section>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {items.length === 0 ? (
        /* Empty Cart */
        <section className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-[#c4d7d1] bg-white px-6 py-12 text-center">
          <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-[#e8f1f1]">
            <ShoppingCart className="h-12 w-12 text-[#0f6e6a]" />
          </div>

          <h2 className="text-2xl font-bold text-[#0e4b53]">
            Your cart is empty
          </h2>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-neutral-500">
            Explore our collection and add your
            favorite books to start your reading
            journey.
          </p>

          <Link
            to="/books"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53]"
          >
            Browse Books
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px] xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* Cart Items */}
          <section className="min-w-0">
            <div className="mb-5 flex items-center justify-between gap-4">
              <p className="text-sm text-neutral-600">
                <span className="font-bold text-[#0e4b53]">
                  {totals.totalItems}
                </span>{" "}
                books in your cart
              </p>

              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Remove all books from your rental cart?",
                    )
                  ) {
                    handleAction(clearCart);
                  }
                }}
                className="flex items-center gap-2 text-xs font-semibold text-red-500 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
                Clear Cart
              </button>
            </div>

            <div className="space-y-4">
              {items.map((item) => (
                <CartItem
                  key={`${item.bookId}-${item.format}`}
                  item={item}
                  onQuantityChange={(quantity) =>
                    handleAction(() =>
                      updateQuantity(
                        item.bookId,
                        item.format,
                        quantity,
                      ),
                    )
                  }
                  onRemove={() =>
                    handleAction(() =>
                      removeItem(
                        item.bookId,
                        item.format,
                      ),
                    )
                  }
                />
              ))}
            </div>
          </section>

          {/* Order Summary */}
          <CartSummary totals={totals}>
            {hasUnavailableItems ? (
              <p className="rounded-lg bg-red-50 p-3 text-center text-xs text-red-600">
                Update unavailable quantities before
                proceeding to checkout.
              </p>
            ) : (
              <Link
                to="/checkout"
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0f6e6a] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0e4b53]"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}

            <Link
              to="/books"
              className="mt-4 block text-center text-sm font-medium text-[#0f6e6a] hover:underline"
            >
              Continue Shopping
            </Link>
          </CartSummary>
        </div>
      )}
    </main>
  );
};
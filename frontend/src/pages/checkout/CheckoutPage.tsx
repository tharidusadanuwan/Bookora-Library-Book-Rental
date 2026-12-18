import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  UserRound,
  Mail,
  CreditCard,
  CalendarDays,
  ShoppingCart,
} from "lucide-react";

import { authSession } from "../../api/auth.session";

import { useCart } from "../../hooks/useCart";

import { BookCover } from "../../components/books/BookCover";

import { CartSummary } from "../../components/cart/CartSummary";

import {
  RENTAL_CONFIG,
  formatCurrency,
} from "../../config/rental.config";

export const CheckoutPage = () => {
  const { items, totals, loading, error } = useCart();

  const customer = authSession.getToken()
    ? authSession.getUser()
    : null;

  // Stable reference time for checkout calculations to avoid impure Date calls during render
  const [now] = useState(() => new Date());
  const rentalDate = now;
  const dueDate = useMemo(() => new Date(
    now.getTime() +
      RENTAL_CONFIG.rentalPeriodDays *
        24 * 60 * 60 * 1000,
  ), [now]);

  const formatDate = (date: Date) =>
    date.toLocaleDateString("en-LK", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<
    "MOCK_CARD" | "CASH_ON_COLLECTION" | null
  >(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitting = useRef(false);
  const hasUnavailableItems = items.some(
    (item) => !item.book || item.quantity >
      (item.book.formats[item.format]?.availableCopies ?? 0),
  );

  const handleCheckout = async () => {
    if (submitting.current || loading || error || hasUnavailableItems || !items.length) return;
    const token = authSession.getToken();
    if (!token || !customer) {
      setErrorMessage("Please sign in to complete your rental.");
      return;
    }
    if (!selectedPaymentMethod) {
      setErrorMessage("Please select a payment method.");
      return;
    }
    submitting.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
      if (!baseUrl) throw new Error("Checkout API URL is not configured.");
      const storageKey = `bookora_checkout_${customer._id}`;
      const signature = JSON.stringify({
        paymentMethod: selectedPaymentMethod,
        items: items.map(item => `${item.bookId}:${item.format}:${item.quantity}`).sort(),
      });
      const stored = sessionStorage.getItem(storageKey);
      const previous: { signature: string; key: string } | null = stored ? JSON.parse(stored) : null;
      const idempotencyKey = previous?.signature === signature
        ? previous.key : crypto.randomUUID();
      sessionStorage.setItem(storageKey, JSON.stringify({ signature, key: idempotencyKey }));

      const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/orders/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ paymentMethod: selectedPaymentMethod, idempotencyKey }),
      });
      const text = await response.text();
      let result: { success?: boolean; message?: string; data?: { orderId?: string } };
      try {
        result = JSON.parse(text);
      } catch {
        throw new Error(`Invalid checkout response (HTTP ${response.status}). Check your rental orders before retrying.`);
      }
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || `Checkout failed (HTTP ${response.status}).`);
      }
      const orderId = result.data?.orderId;
      if (typeof orderId !== "string" || !/^[0-9a-f]{24}$/i.test(orderId)) {
        throw new Error("Order confirmation is incomplete. Check your rental orders before retrying.");
      }
      sessionStorage.removeItem(storageKey);
      window.location.href = `/orders/success/${encodeURIComponent(orderId)}`;
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Checkout failed. Check your rental orders before retrying.");
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  if (loading || error) {
    return <main className="py-12 text-center text-[#0e4b53]" role="status">{error || "Loading your rental cart..."}</main>;
  }

  if (items.length === 0) {
    return (
      <main className="py-12">
        <section className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-[#c4d7d1] bg-white p-8 text-center">
          <ShoppingCart className="mb-5 h-16 w-16 text-[#0f6e6a]" />

          <h1 className="text-2xl font-bold text-[#0e4b53]">
            Your cart is empty
          </h1>

          <p className="mt-3 text-sm text-neutral-500">
            Add books to your cart before checking out.
          </p>

          <Link
            to="/books"
            className="mt-6 rounded-xl bg-[#0f6e6a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53]"
          >
            Browse Books
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="w-full py-8 sm:py-12">
      {/* Back Navigation */}
      <Link
        to="/cart"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0f6e6a] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Rental Cart
      </Link>

      {/* Heading */}
      <section className="mb-8 rounded-2xl bg-[#e8f1f1] px-6 py-10 sm:px-10">
        <h1 className="text-3xl font-bold text-[#0e4b53]">
          Checkout
        </h1>

        <p className="mt-3 text-sm text-neutral-600">
          Review your rental information and order
          summary.
        </p>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          {/* Customer Information */}
          <section className="rounded-2xl border border-[#c4d7d1] bg-white p-6">
            <div className="mb-5 flex items-center gap-3">
              <UserRound className="h-6 w-6 text-[#0f6e6a]" />

              <h2 className="text-lg font-bold text-[#0e4b53]">
                Customer Information
              </h2>
            </div>

            {customer ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-[#f5f7f8] p-4">
                  <p className="text-xs text-neutral-500">
                    Full Name
                  </p>

                  <p className="mt-2 break-words text-sm font-semibold text-[#0e4b53]">
                    {customer.name}
                  </p>
                </div>

                <div className="rounded-xl bg-[#f5f7f8] p-4">
                  <p className="flex items-center gap-2 text-xs text-neutral-500">
                    <Mail className="h-4 w-4" />
                    Email Address
                  </p>

                  <p className="mt-2 break-all text-sm font-semibold text-[#0e4b53]">
                    {customer.email}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#e8f1f1] p-5">
                <p className="text-sm font-semibold text-[#0e4b53]">
                  Sign in to complete your rental.
                </p>

                <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                  A customer account is required to
                  place orders and receive rental
                  confirmations.
                </p>

                <Link
                  to="/?auth=login"
                  className="mt-4 inline-flex rounded-lg bg-[#0f6e6a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0e4b53]"
                >
                  Sign In
                </Link>
              </div>
            )}
          </section>

          {/* Rental Period */}
          <section className="rounded-2xl border border-[#c4d7d1] bg-white p-6">
            <div className="mb-5 flex items-center gap-3">
              <CalendarDays className="h-6 w-6 text-[#0f6e6a]" />

              <h2 className="text-lg font-bold text-[#0e4b53]">
                Rental Information
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Estimated Rental Date",
                  value: formatDate(rentalDate),
                },
                {
                  label: "Rental Period",
                  value: `${RENTAL_CONFIG.rentalPeriodDays} Days`,
                },
                {
                  label: "Estimated Due Date",
                  value: formatDate(dueDate),
                },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="rounded-xl bg-[#f5f7f8] p-4"
                >
                  <p className="text-xs text-neutral-500">
                    {label}
                  </p>

                  <p className="mt-2 text-sm font-semibold text-[#0e4b53]">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Rental Books */}
          <section className="rounded-2xl border border-[#c4d7d1] bg-white p-6">
            <h2 className="mb-5 text-lg font-bold text-[#0e4b53]">
              Rental Books
            </h2>

            <div className="divide-y divide-[#c4d7d1]/60">
              {items.map((item) => (
                <div
                  key={`${item.bookId}-${item.format}`}
                  className="flex items-center gap-4 py-4"
                >
                  <div className="w-16 shrink-0">
                    <BookCover book={item.book || {
                      _id: item.bookId,
                      title: "",
                      author: "",
                      description: "",
                      category: "",
                      coverImageId: null,
                      formats: {},
                    }} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-[#0e4b53]">
                      {item.book?.title ?? "Book"}
                    </h3>

                    <p className="mt-1 text-xs text-neutral-500">
                      {item.format}
                    </p>

                    <p className="mt-1 text-xs text-neutral-500">
                      Quantity: {item.quantity}
                    </p>
                  </div>

                  <p className="shrink-0 text-sm font-bold text-[#0e4b53]">
                    {formatCurrency(
                      item.quantity *
                        (
                          RENTAL_CONFIG.rentalFee +
                          RENTAL_CONFIG.deposit
                        ),
                    )}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Payment Method */}
          <section className="rounded-2xl border border-[#c4d7d1] bg-white p-6">
            <div className="mb-5 flex items-center gap-3">
              <CreditCard className="h-6 w-6 text-[#0f6e6a]" />

              <h2 className="text-lg font-bold text-[#0e4b53]">
                Payment Method
              </h2>
            </div>

            <div className="space-y-4">
              {/* Mock Card Option */}
              <button
                type="button"
                disabled={isSubmitting}
                className={
                  "w-full text-left rounded-xl border px-4 py-3 cursor-pointer select-none disabled:opacity-60 " +
                  (selectedPaymentMethod === "MOCK_CARD"
                    ? "border-[#0f6e6a] bg-[#e8f1f1]"
                    : "border-transparent bg-transparent")
                }
                onClick={() => setSelectedPaymentMethod("MOCK_CARD")}
                aria-pressed={selectedPaymentMethod === "MOCK_CARD"}
                key="mock-card"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#0f6e6a] flex items-center justify-center text-white text-sm font-semibold">
                    M
                  </div>

                  <div>
                    <p className="text-sm font-bold text-[#0e4b53]">
                      Mock Credit / Debit Card
                    </p>

                    <p className="mt-1 text-xs text-neutral-600">
                      Complete your order using our demo payment system.
                    </p>
                  </div>
                </div>
              </button>

              {/* Cash on Collection Option */}
              <button
                type="button"
                disabled={isSubmitting}
                className={
                  "w-full text-left rounded-xl border px-4 py-3 cursor-pointer select-none disabled:opacity-60 " +
                  (selectedPaymentMethod === "CASH_ON_COLLECTION"
                    ? "border-[#0f6e6a] bg-[#e8f1f1]"
                    : "border-transparent bg-transparent")
                }
                onClick={() => setSelectedPaymentMethod("CASH_ON_COLLECTION")}
                aria-pressed={selectedPaymentMethod === "CASH_ON_COLLECTION"}
                key="cash-on-collection"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#6b46c1] flex items-center justify-center text-white text-sm font-semibold">
                    C
                  </div>

                  <div>
                    <p className="text-sm font-bold text-[#0e4b53]">
                      Cash on Collection
                    </p>

                    <p className="mt-1 text-xs text-neutral-600">
                      Payment due upon book collection.
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </section>
        </div>

        {/* Order Summary */}
        <CartSummary totals={totals}>
          <button
            type="button"
            disabled={!customer || !selectedPaymentMethod || isSubmitting || hasUnavailableItems}
            onClick={handleCheckout}
            className={`flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors ${
              customer && selectedPaymentMethod && !isSubmitting && !hasUnavailableItems
                ? "bg-[#0f6e6a]"
                : "bg-[#0f6e6a] opacity-50"
            }`}
          >
            {isSubmitting
              ? (
                <span>Confirming rental order...</span>
              )
              : (
                <>
                  Confirm Rental Order
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
          </button>

          {hasUnavailableItems && (
            <p className="mt-3 text-sm text-red-600">Some books are unavailable. Please update your cart.</p>
          )}

          {errorMessage && (
            <p role="alert" className="mt-3 text-center text-sm text-red-600">
              {errorMessage}
            </p>
          )}
        </CartSummary>
      </div>
    </main>
  );
};
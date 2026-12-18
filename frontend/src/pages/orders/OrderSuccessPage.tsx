import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ClipboardList,
  ArrowRight,
  CalendarDays,
  CreditCard,
  Package,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { formatCurrency } from "../../config/rental.config";
import { orderApi, type Order } from "../../api/order.api";

import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { BookCover } from "../../components/books/BookCover";
import { getBookCoverUrl } from "../../utils/bookCover";

const formatDate = (
  dateString?: string | Date | null,
) => {
  if (!dateString) return "—";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-LK", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Colombo",
  });
};

const getPaymentMethodLabel = (
  method?: string,
) => {
  switch (method) {
    case "CASH_ON_COLLECTION":
      return "Cash on Collection";

    case "MOCK_CARD":
      return "Credit / Debit Card (Mock)";

    default:
      return method
        ? method.replace(/_/g, " ")
        : "N/A";
  }
};

const getPaymentStatusBadge = (
  status?: string,
) => {
  const statuses: Record<
    string,
    { label: string; color: string; dot: string }
  > = {
    PAID: {
      label: "Paid",
      color: "bg-green-50 text-green-700",
      dot: "bg-green-500",
    },

    PENDING: {
      label: "Pending",
      color: "bg-yellow-50 text-yellow-700",
      dot: "bg-yellow-500",
    },

    FAILED: {
      label: "Failed",
      color: "bg-red-50 text-red-700",
      dot: "bg-red-500",
    },

    REFUNDED: {
      label: "Refunded",
      color: "bg-blue-50 text-blue-700",
      dot: "bg-blue-500",
    },

    PARTIALLY_REFUNDED: {
      label: "Partially Refunded",
      color: "bg-blue-50 text-blue-700",
      dot: "bg-blue-500",
    },

    VOIDED: {
      label: "Voided",
      color: "bg-slate-100 text-slate-600",
      dot: "bg-slate-500",
    },
  };

  const config = status
    ? statuses[status]
    : undefined;

  if (!config) {
    return (
      <span className="inline-flex rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-500">
        {status?.replace(/_/g, " ") ?? "N/A"}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${config.color}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${config.dot}`}
      />

      {config.label}
    </span>
  );
};

const getOrderStatusLabel = (
  status: Order["status"],
) => {
  switch (status) {
    case "PENDING_COLLECTION":
      return "Pending Collection";

    case "ACTIVE":
      return "Active";

    case "RETURNED":
      return "Returned";

    case "CANCELLED":
      return "Cancelled";

    case "OVERDUE":
      return "Overdue";

    default:
      return "Unknown";
  }
};

export const OrderSuccessPage = () => {
  const { id } = useParams();

  const [order, setOrder] =
    useState<Order | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadOrder = async () => {
      setLoading(true);
      setError(null);

      if (!id) {
        setOrder(null);
        setError("Order ID not provided");
        setLoading(false);
        return;
      }

      try {
        const response =
          await orderApi.getOrderById(id);

        if (!response.success) {
          throw new Error(
            response.message ||
              "Failed to load order",
          );
        }

        if (!cancelled) {
          setOrder(response.data.order);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setOrder(null);

          setError(
            err instanceof Error
              ? err.message
              : "Failed to load order details. Please try again.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    const timeout = window.setTimeout(() => {
      void loadOrder();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [id, retryCount]);

  const handleRetry = () => {
    setError(null);
    setLoading(true);
    setRetryCount((previous) => previous + 1);
  };

  if (loading) {
    return (
      <main className="w-full py-12 sm:py-16">
        <section className="mx-auto max-w-2xl rounded-2xl border border-[#c4d7d1] bg-white p-8 text-center sm:p-12">
          <LoadingSpinner label="Loading order details..." />

          <p className="mt-4 text-sm text-neutral-500">
            Loading order details...
          </p>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="w-full py-12 sm:py-16">
        <section className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-red-50 p-8 text-center sm:p-12">
          <AlertCircle className="mx-auto mb-4 h-16 w-16 text-red-500" />

          <h1 className="text-2xl font-bold text-red-700">
            Unable to Load Order
          </h1>

          <p className="mt-3 text-sm text-red-600">
            {error}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>

            <Link
              to="/my-rental-orders"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c4d7d1] bg-white px-6 py-3 text-sm font-semibold text-[#0e4b53] hover:bg-[#f5f7f8]"
            >
              View My Orders
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="w-full py-12 sm:py-16">
        <section className="mx-auto max-w-2xl rounded-2xl border border-[#c4d7d1] bg-white p-8 text-center sm:p-12">
          <ClipboardList className="mx-auto mb-4 h-16 w-16 text-neutral-400" />

          <h1 className="text-2xl font-bold text-neutral-500">
            Order Not Found
          </h1>

          <p className="mt-3 text-sm text-neutral-500">
            The requested order could not be found.
          </p>

          <Link
            to="/my-rental-orders"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f6e6a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53]"
          >
            View My Orders
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
    );
  }

  const isPendingCollection =
    order.status === "PENDING_COLLECTION";

  const isCancelled =
    order.status === "CANCELLED";

  const totalQuantity = order.orderItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  const totalRentalFee = order.orderItems.reduce(
    (sum, item) =>
      sum + item.rentalFee * item.quantity,
    0,
  );

  const totalDeposit = order.orderItems.reduce(
    (sum, item) =>
      sum + item.deposit * item.quantity,
    0,
  );

  return (
    <main className="w-full py-8 sm:py-12">
      <section className="mx-auto max-w-3xl">

        {/* Success Header */}

        <div
          className={`mb-8 rounded-2xl p-8 text-center text-white ${
            isCancelled
              ? "bg-gradient-to-r from-slate-600 to-slate-800"
              : "bg-gradient-to-r from-[#0f6e6a] to-[#0e4b53]"
          }`}
        >
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white/20">
            {isCancelled ? (
              <AlertCircle className="h-10 w-10" />
            ) : (
              <ClipboardList className="h-10 w-10" />
            )}
          </div>

          <h1 className="text-3xl font-bold">
            {isCancelled
              ? "Order Cancelled"
              : "Order Confirmed"}
          </h1>

          <p className="mt-2 text-lg opacity-90">
            {isCancelled
              ? "This rental order has been cancelled."
              : "Your rental order has been placed successfully."}
          </p>

          <div className="mt-4">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold ${
                isPendingCollection
                  ? "bg-amber-100 text-amber-800"
                  : "bg-white/20 text-white"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-current" />

              {getOrderStatusLabel(order.status)}
            </span>
          </div>

          <p className="mt-4 break-all font-mono text-sm opacity-80">
            Order ID: {order._id}
          </p>
        </div>

        {/* Order Details */}

        <div className="space-y-6">

          {/* Payment Information */}

          <div className="rounded-2xl border border-[#c4d7d1] bg-white p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#0e4b53]">
              <CreditCard className="h-6 w-6" />
              Payment Information
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

              <div className="rounded-xl bg-[#f5f7f8] p-4">
                <p className="text-xs text-neutral-500">
                  Payment Reference
                </p>

                <p className="mt-1 break-all font-mono text-sm font-semibold text-[#0e4b53]">
                  {order.paymentReference ?? "N/A"}
                </p>
              </div>

              <div className="rounded-xl bg-[#f5f7f8] p-4">
                <p className="text-xs text-neutral-500">
                  Payment Method
                </p>

                <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                  {getPaymentMethodLabel(
                    order.paymentMethod,
                  )}
                </p>
              </div>

              <div className="rounded-xl bg-[#f5f7f8] p-4">
                <p className="text-xs text-neutral-500">
                  Payment Status
                </p>

                <div className="mt-1">
                  {getPaymentStatusBadge(
                    order.paymentStatus,
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-[#f5f7f8] p-4">
                <p className="text-xs text-neutral-500">
                  Total Amount
                </p>

                <p className="mt-1 text-sm font-bold text-[#0e4b53]">
                  {formatCurrency(order.totalFee)}
                </p>
              </div>
            </div>

            {/* Cash Payment Information */}

            {isPendingCollection &&
              order.paymentMethod ===
                "CASH_ON_COLLECTION" &&
              order.paymentStatus === "PENDING" && (
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />

                  <div>
                    <p className="text-sm font-semibold text-amber-800">
                      Payment Due on Collection
                    </p>

                    <p className="mt-1 text-sm text-amber-700">
                      Please pay{" "}
                      {formatCurrency(order.totalFee)}{" "}
                      when collecting your books.
                    </p>
                  </div>
                </div>
              )}

            {/* Refund Information */}

            {typeof order.refundedAmount ===
              "number" &&
              order.refundedAmount > 0 && (
                <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <p className="text-xs text-blue-600">
                    Refunded Amount
                  </p>

                  <p className="mt-1 text-sm font-bold text-blue-800">
                    {formatCurrency(
                      order.refundedAmount,
                    )}
                  </p>

                  {order.refundedAt && (
                    <p className="mt-1 text-xs text-blue-600">
                      Refund date:{" "}
                      {formatDate(order.refundedAt)}
                    </p>
                  )}
                </div>
              )}
          </div>

          {/* Rental Period */}

          <div className="rounded-2xl border border-[#c4d7d1] bg-white p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#0e4b53]">
              <CalendarDays className="h-6 w-6" />
              Rental Period
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">

              <div className="rounded-xl bg-[#f5f7f8] p-4">
                <p className="text-xs text-neutral-500">
                  Rental Date
                </p>

                <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                  {isPendingCollection
                    ? "Awaiting collection"
                    : formatDate(order.rentalDate)}
                </p>
              </div>

              <div className="rounded-xl bg-[#f5f7f8] p-4">
                <p className="text-xs text-neutral-500">
                  Rental Period
                </p>

                <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                  {order.rentalPeriodDays} Days
                </p>
              </div>

              <div className="rounded-xl bg-[#f5f7f8] p-4">
                <p className="text-xs text-neutral-500">
                  Due Date
                </p>

                <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                  {isPendingCollection
                    ? "Assigned on collection"
                    : formatDate(order.dueDate)}
                </p>
              </div>
            </div>

            {/* Pending Collection Notice */}

            {isPendingCollection && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#c4d7d1] bg-[#eaf2f2] p-4">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#0f6e6a]" />

                <div>
                  <p className="text-sm font-semibold text-[#0e4b53]">
                    Awaiting Book Collection
                  </p>

                  <p className="mt-1 text-sm leading-relaxed text-gray-600">
                    Your {order.rentalPeriodDays}-day
                    rental period begins when you
                    collect your books. Your rental
                    date and due date will be
                    confirmed upon collection.
                  </p>
                </div>
              </div>
            )}

            {/* Returned Information */}

            {order.status === "RETURNED" &&
              order.returnedAt && (
                <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
                  <p className="text-sm font-semibold text-green-800">
                    Books Returned
                  </p>

                  <p className="mt-1 text-sm text-green-700">
                    Returned on{" "}
                    {formatDate(order.returnedAt)}
                  </p>
                </div>
              )}

            {/* Cancellation Information */}

            {isCancelled && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm font-semibold text-red-700">
                  Rental Order Cancelled
                </p>

                {order.cancelledAt && (
                  <p className="mt-1 text-sm text-red-600">
                    Cancelled on{" "}
                    {formatDate(order.cancelledAt)}
                  </p>
                )}

                {order.cancellationReason && (
                  <p className="mt-1 text-sm text-red-600">
                    Reason:{" "}
                    {order.cancellationReason}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Rented Books */}

          <div className="rounded-2xl border border-[#c4d7d1] bg-white p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#0e4b53]">
              <Package className="h-6 w-6" />
              {isPendingCollection
                ? "Reserved Books"
                : "Rented Books"}
            </h2>

            <div className="mt-4 divide-y divide-[#c4d7d1]/60">
              {order.orderItems.map((item) => (
                <div
                  key={`${item.bookId}-${item.format}`}
                  className="flex flex-wrap items-center gap-4 py-4 sm:flex-nowrap"
                >
                  <div className="w-16 shrink-0">
                    <BookCover
                      book={{
                        _id: item.bookId,
                        title: item.title,
                        author: "",
                        description: "",
                        category: "",
                        coverImageId: null,
                        coverUrl: getBookCoverUrl(
                          item.bookId,
                        ),
                        formats: {},
                      }}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-[#0e4b53]">
                      {item.title}
                    </h3>

                    <p className="mt-1 text-xs text-neutral-500">
                      {item.format}
                    </p>

                    <p className="mt-1 text-xs text-neutral-500">
                      Quantity: {item.quantity}
                    </p>
                  </div>

                  <div className="w-full shrink-0 text-right sm:w-auto">
                    <p className="text-sm font-bold text-[#0e4b53]">
                      {formatCurrency(item.totalFee)}
                    </p>

                    <p className="mt-1 text-xs text-neutral-500">
                      Rental:{" "}
                      {formatCurrency(item.rentalFee)}{" "}
                      × {item.quantity}
                    </p>

                    <p className="text-xs text-neutral-500">
                      Deposit:{" "}
                      {formatCurrency(item.deposit)}{" "}
                      × {item.quantity}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cost Breakdown */}

          <div className="rounded-2xl border border-[#c4d7d1] bg-white p-6">
            <h2 className="text-lg font-bold text-[#0e4b53]">
              Cost Breakdown
            </h2>

            <div className="mt-4 space-y-3">

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-neutral-600">
                  Rental Fee ({totalQuantity} items)
                </span>

                <span className="font-semibold text-[#0e4b53]">
                  {formatCurrency(totalRentalFee)}
                </span>
              </div>

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-neutral-600">
                  Refundable Deposit ({totalQuantity} items)
                </span>

                <span className="font-semibold text-[#0e4b53]">
                  {formatCurrency(totalDeposit)}
                </span>
              </div>

              <div className="flex justify-between gap-4 border-t border-[#c4d7d1] pt-3">
                <span className="text-lg font-bold text-[#0e4b53]">
                  Total
                </span>

                <span className="text-lg font-bold text-[#0e4b53]">
                  {formatCurrency(order.totalFee)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center">
          <Link
            to="/my-rental-orders"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c4d7d1] bg-white px-6 py-3 text-sm font-semibold text-[#0e4b53] hover:bg-[#f5f7f8]"
          >
            View My Rental Orders
          </Link>

          <Link
            to="/books"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f6e6a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53]"
          >
            Continue Browsing
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
};

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  X,
  ShoppingBag,
  User,
  CalendarDays,
  BookOpen,
  CheckCircle,
  LoaderCircle,
  AlertCircle,
  CreditCard,
  PackageCheck,
  XCircle,
} from "lucide-react";

import { toast } from "sonner";

import { rentalApi } from "../../api/rental.api";

import {
  formatCurrency,
  getRentalDateLabel,
  getDueDateLabel,
  formatDate,
  getOrderCustomer,
  getRentalStatus,
  getStatusLabel,
  getStatusColor,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
} from "../../types/rental.types";

import type {
  RentalOrder,
} from "../../types/rental.types";

interface OrderDetailsModalProps {
  orderId: string;
  onClose: () => void;
  onUpdated: () => void;
}

export default function OrderDetailsModal({
  orderId,
  onClose,
  onUpdated,
}: OrderDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submissionLock = useRef(false);

  const [order, setOrder] =
    useState<RentalOrder | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [activeAction, setActiveAction] =
    useState<"collect" | "cancel" | "return" | null>(
      null,
    );

  const isReturning = activeAction !== null;

  const [showCancellation, setShowCancellation] =
    useState(false);

  const [cancellationReason, setCancellationReason] =
    useState("");

  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    rentalApi
      .getOrderById(orderId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setOrder(data);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load order.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [orderId]);

  async function executeAction(
    action: "collect" | "cancel" | "return",
    reason?: string,
  ) {
    if (!order || submissionLock.current) {
      return;
    }

    const currentStatus = getRentalStatus(order);

    if (
      (action === "collect" || action === "cancel") &&
      currentStatus !== "PENDING_COLLECTION"
    ) {
      return;
    }

    if (
      action === "return" &&
      currentStatus !== "ACTIVE" &&
      currentStatus !== "OVERDUE"
    ) {
      return;
    }

    submissionLock.current = true;
    setActiveAction(action);
    setError("");

    try {
      switch (action) {
        case "collect":
          await rentalApi.collectOrder(order._id);

          toast.success(
            "Book collection confirmed successfully.",
          );
          break;

        case "cancel":
          await rentalApi.cancelOrder(
            order._id,
            reason ?? "",
          );

          toast.success(
            "Rental order cancelled successfully.",
          );
          break;

        case "return":
          await rentalApi.returnOrder(order._id);

          toast.success(
            "Rental return processed successfully.",
          );
          break;
      }

      onUpdated();
      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to process rental order.",
      );
    } finally {
      submissionLock.current = false;
      setActiveAction(null);
    }
  }

  async function handleCollect() {
    if (
      !order ||
      order.status !== "PENDING_COLLECTION" ||
      submissionLock.current
    ) {
      return;
    }

    const validPayment =
      (order.paymentMethod === "CASH_ON_COLLECTION" &&
        order.paymentStatus === "PENDING") ||
      (order.paymentMethod === "MOCK_CARD" &&
        order.paymentStatus === "PAID") ||
      (order.paymentMethod === "CASH_ON_COLLECTION" &&
        order.paymentStatus === "PAID");

    if (!validPayment) {
      setError(
        "Verify the payment record before confirming collection.",
      );
      return;
    }

    const message =
      order.paymentMethod === "CASH_ON_COLLECTION" &&
      order.paymentStatus === "PENDING"
        ? `Confirm that all books have been collected and ${formatCurrency(order.totalFee)} has been received in cash?`
        : "Confirm that the customer has collected all books?";

    if (!window.confirm(message)) {
      return;
    }

    await executeAction("collect");
  }

  async function handleCancel() {
    if (
      !order ||
      order.status !== "PENDING_COLLECTION" ||
      submissionLock.current
    ) {
      return;
    }

    const reason = cancellationReason.trim();

    if (!reason) {
      setError("Please enter a cancellation reason.");
      return;
    }

    if (reason.length > 512) {
      setError(
        "Cancellation reason cannot exceed 512 characters.",
      );
      return;
    }

    const confirmed = window.confirm(
      "Cancel this rental order? Reserved inventory will be restored and the associated payment will be voided or refunded as applicable.",
    );

    if (!confirmed) {
      return;
    }

    await executeAction("cancel", reason);
  }

  async function handleReturn() {
    if (!order || submissionLock.current) {
      return;
    }

    const currentStatus = getRentalStatus(order);

    if (
      currentStatus !== "ACTIVE" &&
      currentStatus !== "OVERDUE"
    ) {
      return;
    }

    const message =
      order.paymentStatus === "PAID"
        ? "Confirm that all books have been returned and any cash deposit has been handed back to the customer? This will restore inventory and record the deposit refund (simulated for mock card payments)."
        : "Confirm that all books have been returned? No paid payment record is available for an automatic deposit refund.";

    if (!window.confirm(message)) {
      return;
    }

    await executeAction("return");
  }

  const customer = order
    ? getOrderCustomer(order)
    : undefined;

  const status = order
    ? getRentalStatus(order)
    : "UNKNOWN";

  const canCollect =
    status === "PENDING_COLLECTION";

  const canCancel =
    status === "PENDING_COLLECTION";

  const canReturn =
    status === "ACTIVE" ||
    status === "OVERDUE";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="order-details-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!isReturning) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 p-6">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
          <ShoppingBag size={24} />
        </div>

        <div className="min-w-0 flex-1">
          <h2
            id="order-details-title"
            className="text-lg font-bold text-[#0e4b53]"
          >
            Rental Order Details
          </h2>

          <p className="mt-1 break-all text-xs text-slate-500">
            Order ID: {orderId}
          </p>
        </div>

        <button
          type="button"
          aria-label="Close"
          disabled={isReturning}
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
        >
          <X size={22} />
        </button>

      </div>

      <div className="space-y-6 p-6">

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-600"
          >
            <AlertCircle
              size={18}
              className="shrink-0"
            />
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="flex min-h-60 items-center justify-center">
            <LoaderCircle
              size={32}
              className="animate-spin text-[#0f6e6a]"
            />
          </div>
        ) : order && (
          <>

            {/* Status */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-600">
                Order Status
              </p>

              <span
                className={`rounded-full px-4 py-2 text-xs font-semibold ${getStatusColor(status)}`}
              >
                {getStatusLabel(status)}
              </span>
            </div>

            {status === "CANCELLED" && order.cancellationReason && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Cancellation Reason</p>
                <p className="mt-1 text-sm text-slate-700">{order.cancellationReason}</p>
              </div>
            )}

            {/* Customer information */}
            <section className="rounded-xl border border-slate-200 p-5">

              <h3 className="mb-4 flex items-center gap-2 font-semibold text-[#0e4b53]">
                <User size={19} />
                Customer Information
              </h3>

              <p className="text-sm font-semibold text-slate-700">
                {customer?.name ||
                  "Customer details unavailable"}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                {customer?.email || "—"}
              </p>

            </section>

            {/* Rental dates */}
            <section className="rounded-xl border border-slate-200 p-5">

              <h3 className="mb-4 flex items-center gap-2 font-semibold text-[#0e4b53]">
                <CalendarDays size={19} />
                Rental Information
              </h3>

              <div className="grid grid-cols-2 gap-5">

                {[
                  {
                    label: "Order Date",
                    value: formatDate(order.orderDate),
                  },
                  {
                    label: "Rental Date",
                    value: getRentalDateLabel(order),
                  },
                  {
                    label: "Due Date",
                    value: getDueDateLabel(order),
                  },
                  {
                    label: "Rental Period",
                    value: `${order.rentalPeriodDays} days`,
                  },
                  {
                    label: "Returned Date",
                    value: formatDate(order.returnedAt),
                  },
                ].map((item) => (
                  <div key={item.label}>
                    <p className="text-xs text-slate-400">
                      {item.label}
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {item.value}
                    </p>
                  </div>
                ))}

              </div>

            </section>

            {/* Payment Information */}

            <section className="rounded-xl border border-slate-200 p-5">
              <div className="mb-4 flex items-center gap-2">
                <CreditCard
                  size={20}
                  className="text-[#0f6e6a]"
                />

                <h3 className="font-bold text-[#0e4b53]">
                  Payment Information
                </h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">

                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">
                    Payment Reference
                  </p>

                  <p className="mt-1 break-all text-sm font-semibold text-[#0e4b53]">
                    {order.paymentReference ?? "N/A"}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">
                    Payment Method
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                    {getPaymentMethodLabel(
                      order.paymentMethod,
                    )}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">
                    Payment Status
                  </p>

                  <span
                    className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                      order.paymentStatus === "PAID"
                        ? "bg-emerald-50 text-emerald-700"
                        : order.paymentStatus === "PENDING"
                          ? "bg-amber-50 text-amber-700"
                          : order.paymentStatus === "FAILED"
                            ? "bg-red-50 text-red-700"
                            : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {getPaymentStatusLabel(
                      order.paymentStatus,
                    )}
                  </span>
                </div>

                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">
                    Total Amount
                  </p>

                  <p className="mt-1 text-lg font-bold text-[#0e4b53]">
                    {formatCurrency(order.totalFee)}
                  </p>
                </div>

                {order.paidAt && (
                  <div className="rounded-lg bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">
                      Payment Date
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                      {formatDate(order.paidAt)}
                    </p>
                  </div>
                )}

                {typeof order.refundedAmount === "number" &&
                  order.refundedAmount > 0 && (
                    <div className="rounded-lg bg-blue-50 p-4">
                      <p className="text-xs text-blue-600">
                        Recorded Refund
                      </p>

                      <p className="mt-1 font-bold text-blue-700">
                        {formatCurrency(
                          order.refundedAmount,
                        )}
                      </p>

                      {order.refundedAt && (
                        <p className="mt-1 text-xs text-blue-600">
                          {formatDate(order.refundedAt)}
                        </p>
                      )}
                    </div>
                  )}
              </div>

              {canCollect &&
                order.paymentMethod === "CASH_ON_COLLECTION" &&
                order.paymentStatus === "PENDING" && (
                  <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-semibold text-amber-800">
                      Payment Due on Collection
                    </p>

                    <p className="mt-1 text-sm text-amber-700">
                      Collect {formatCurrency(order.totalFee)} from
                      the customer before confirming collection.
                    </p>
                  </div>
                )}
            </section>

            {/* Rented books */}
            <section className="overflow-hidden rounded-xl border border-slate-200">

              <h3 className="flex items-center gap-2 border-b border-slate-100 p-5 font-semibold text-[#0e4b53]">
                <BookOpen size={19} />
                Rented Books
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-sm">

                  <thead className="bg-[#f5f7f8] text-xs text-slate-500">
                    <tr>
                      <th className="p-4">Book</th>
                      <th className="p-4">Qty</th>
                      <th className="p-4">Rental Fee</th>
                      <th className="p-4">Deposit</th>
                      <th className="p-4">Total</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {(order.orderItems ?? []).map(
                      (item, index) => (
                        <tr key={`${item.bookId}-${item.format}-${index}`}>

                          <td className="p-4">
                            <p className="font-semibold text-[#0e4b53]">
                              {item.title}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {item.format}
                            </p>
                          </td>

                          <td className="p-4">
                            {item.quantity}
                          </td>

                          <td className="p-4">
                            {formatCurrency(item.rentalFee)}
                          </td>

                          <td className="p-4">
                            {formatCurrency(item.deposit)}
                          </td>

                          <td className="p-4 font-semibold text-[#0f6e6a]">
                            {formatCurrency(item.totalFee)}
                          </td>

                        </tr>
                      ),
                    )}

                  </tbody>

                </table>
              </div>

            </section>

            {/* Order total */}
            <div className="flex items-center justify-between rounded-xl bg-[#0e4b53] p-5 text-white">

              <div>
                <p className="text-sm font-semibold">
                  Order Total
                </p>

                <p className="mt-1 text-xs text-white/70">
                  Recorded rental fees and deposits
                </p>
              </div>

              <p className="text-xl font-bold">
                {formatCurrency(order.totalFee)}
              </p>

            </div>

            {/* Cancellation Form */}

            {canCancel && showCancellation && (
              <section className="rounded-xl border border-red-200 bg-red-50 p-5">
                <div className="flex items-center gap-2">
                  <XCircle
                    size={20}
                    className="text-red-600"
                  />

                  <h3 className="font-bold text-red-700">
                    Cancel Rental Order
                  </h3>
                </div>

                <p className="mt-2 text-sm text-red-600">
                  Cancelling this order will release the reserved
                  books and update the associated payment record.
                </p>

                <label
                  htmlFor="cancellation-reason"
                  className="mt-4 block text-sm font-medium text-slate-700"
                >
                  Cancellation Reason
                </label>

                <textarea
                  id="cancellation-reason"
                  value={cancellationReason}
                  onChange={(event) =>
                    setCancellationReason(event.target.value)
                  }
                  disabled={isReturning}
                  maxLength={512}
                  rows={3}
                  placeholder="Enter the reason for cancelling this order..."
                  className="mt-2 w-full resize-none rounded-xl border border-red-200 bg-white p-3 text-sm outline-none focus:border-red-400"
                />

                <p className="mt-1 text-right text-xs text-slate-500">
                  {cancellationReason.length}/512
                </p>

                <div className="mt-4 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    disabled={isReturning}
                    onClick={() => {
                      setShowCancellation(false);
                      setCancellationReason("");
                      setError("");
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600"
                  >
                    Keep Order
                  </button>

                  <button
                    type="button"
                    disabled={
                      isReturning ||
                      !cancellationReason.trim()
                    }
                    onClick={() => void handleCancel()}
                    className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {activeAction === "cancel" ? (
                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                      />
                    ) : (
                      <XCircle size={16} />
                    )}

                    Confirm Cancellation
                  </button>
                </div>
              </section>
            )}

          </>
        )}

      </div>

      {/* Order Management Actions */}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 p-6">

        <button
          type="button"
          disabled={isReturning}
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Close
        </button>

        {canCancel && !showCancellation && (
          <button
            type="button"
            disabled={isReturning}
            onClick={() => {
              setError("");
              setShowCancellation(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            <XCircle size={18} />

            Cancel Order
          </button>
        )}

        {canCollect && !showCancellation && (
          <button
            type="button"
            disabled={isReturning}
            onClick={() => void handleCollect()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeAction === "collect" ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <PackageCheck size={18} />
            )}

            {activeAction === "collect"
              ? "Confirming..."
              : "Confirm Collection"}
          </button>
        )}

        {canReturn && (
          <button
            type="button"
            disabled={isReturning}
            onClick={() => void handleReturn()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeAction === "return" ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <CheckCircle size={18} />
            )}

            {activeAction === "return"
              ? "Processing..."
              : "Confirm Return"}
          </button>
        )}
      </div>

    </dialog>
  );
}
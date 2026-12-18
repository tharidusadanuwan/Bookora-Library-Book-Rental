import { useRef, useState } from "react";
import { X } from "lucide-react";

import { BookCover } from "../../components/books/BookCover";
import { formatCurrency } from "../../config/rental.config";
import { orderApi, type Order } from "../../api/order.api";
import { getBookCoverUrl } from "../../utils/bookCover";

interface RentalOrderDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  onOrderUpdated: (order: Order) => void;
}

export const RentalOrderDetailsModal = ({
  isOpen,
  onClose,
  order,
  onOrderUpdated,
}: RentalOrderDetailsModalProps) => {
  // Stable reference time for overdue calculation to avoid impure Date calls during render
  const [now] = useState(() => Date.now());

  const [reason, setReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  if (!isOpen || !order) return null;

  const canCancel = order.status === "PENDING_COLLECTION";
  const close = () => { if (!lock.current) onClose(); };
  const handleCancel = async () => {
    if (!canCancel || lock.current || !reason.trim() || reason.trim().length > 512) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await orderApi.cancelOrder(order._id, reason.trim());
      if (!response.success) throw new Error(response.message || "Cancellation failed.");
      onOrderUpdated(response.data.order);
      setShowCancel(false);
      setReason("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to cancel order. Reopen details to verify its status.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString || !Number.isFinite(new Date(dateString).getTime())) return "—";
    try {
      return new Date(dateString).toLocaleDateString("en-LK", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Colombo",
      });
    } catch {
      return dateString;
    }
  };

  const getStatusBadge = (
  status: string,
  dueDate?: string,
) => {
  const isOverdue =
    status === "ACTIVE" &&
    dueDate &&
    new Date(dueDate).getTime() < now;

  const effectiveStatus = isOverdue
    ? "OVERDUE"
    : status;

  // Keep your existing status badge code below.

    switch (effectiveStatus) {
      case "PENDING_COLLECTION":
        return <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">Pending Collection</span>;
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f1f1] px-3 py-1 text-xs font-semibold text-[#0f6e6a]">
            <span className="relative flex h-2 w-2 rounded-full bg-[#0f6e6a] animate-pulse" />
            Active
          </span>
        );
      case "RETURNED":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            Returned
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            Cancelled
          </span>
        );
      case "OVERDUE":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            Overdue
          </span>
        );
      default:
        return <span className="text-xs font-medium text-neutral-500">{status}</span>;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071f23]/65 backdrop-blur-sm"
      onClick={close}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c4d7d1] px-6 py-4">
          <h2 id="modal-title" className="text-xl font-bold text-[#0e4b53]">
            Order Details
          </h2>
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className="rounded-lg p-2 text-neutral-500 hover:bg-[#c4d7d1]/40"
            aria-label="Close order details"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Order Header */}
          <div className="rounded-xl bg-[#f5f7f8] p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-xs text-neutral-500">Order ID</p>
                <p className="font-mono text-sm font-semibold text-[#0e4b53]">
                  {order._id}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {getStatusBadge(order.status, order.dueDate)}
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-[#f5f7f8] p-4">
              <p className="text-xs text-neutral-500">Order Date</p>
              <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                {formatDate(order.orderDate)}
              </p>
            </div>
            {(
              <div className="rounded-xl bg-[#f5f7f8] p-4">
                <p className="text-xs text-neutral-500">Rental Date</p>
                <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                  {canCancel ? "Awaiting collection" : formatDate(order.rentalDate)}
                </p>
              </div>
            )}
            {(
              <div
                className={`rounded-xl p-4 ${
                  order.status === "ACTIVE" && order.dueDate && new Date(order.dueDate).getTime() < now
                    ? "bg-red-50 border border-red-200"
                    : "bg-[#f5f7f8]"
                }`}
              >
                <p className="text-xs text-neutral-500">Due Date</p>
                <p className={`mt-1 text-sm font-semibold ${
                  order.status === "ACTIVE" && order.dueDate && new Date(order.dueDate).getTime() < now
                    ? "text-red-600"
                    : "text-[#0e4b53]"
                }`}>
                  {canCancel ? "Not assigned" : formatDate(order.dueDate)}
                  {order.status === "ACTIVE" && order.dueDate && new Date(order.dueDate).getTime() < now && <span className="ml-1">(Overdue)</span>}
                </p>
              </div>
            )}
            {order.returnedAt && (
              <div className="rounded-xl bg-[#f5f7f8] p-4 sm:col-span-2">
                <p className="text-xs text-neutral-500">Returned Date</p>
                <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                  {formatDate(order.returnedAt)}
                </p>
              </div>
            )}
          </div>

          {/* Rental Period */}
          <div className="rounded-xl bg-[#e8f1f1] p-4">
            <div className="flex items-center gap-3">
              <span className="h-6 w-6 shrink-0 text-[#0f6e6a]" />
              <div>
                <p className="text-sm font-semibold text-[#0e4b53]">
                  {order.rentalPeriodDays}-Day Rental Period
                </p>
                <p className="mt-1 text-xs text-neutral-600">
                  {canCancel ? "Your rental period begins upon collection." : order.status === "CANCELLED" ? "This reservation has been cancelled." : "Return books by the assigned due date."}
                </p>
              </div>
            </div>
          </div>

          {/* Payment information */}
          <section className="rounded-xl border border-[#c4d7d1] p-5">
            <h3 className="mb-4 text-lg font-bold text-[#0e4b53]">Payment Information</h3>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              {[
                ["Payment Reference", order.paymentReference ?? "Not available"],
                ["Payment Method", order.paymentMethod === "CASH_ON_COLLECTION" ? "Cash on Collection" : order.paymentMethod === "MOCK_CARD" ? "Credit / Debit Card (Mock)" : "Not available"],
                ["Payment Status", order.paymentStatus?.replaceAll("_", " ") ?? "Not available"],
                ["Total Amount", formatCurrency(order.totalAmount ?? order.totalFee)],
                ...(order.paidAt ? [["Paid Date", formatDate(order.paidAt)]] : []),
                ...(typeof order.refundedAmount === "number" && order.refundedAmount > 0 ? [["Recorded Refund", formatCurrency(order.refundedAmount)]] : []),
                ...(order.refundedAt ? [["Refund Date", formatDate(order.refundedAt)]] : []),
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-[#f5f7f8] p-3">
                  <dt className="text-xs text-neutral-500">{label}</dt>
                  <dd className="mt-1 break-all font-semibold text-[#0e4b53]">{value}</dd>
                </div>
              ))}
            </dl>
            {order.paymentStatus === "VOIDED" && <p className="mt-3 text-sm text-neutral-600">Payment voided; no payment collected.</p>}
            {order.paymentMethod === "MOCK_CARD" && !!order.refundedAmount && <p className="mt-3 text-sm text-neutral-600">Mock payment refund recorded. No real money transferred.</p>}
          </section>
          {order.status === "CANCELLED" && (
            <section className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              <p className="font-semibold">Order cancelled</p>
              {order.cancelledAt && <p>{formatDate(order.cancelledAt)}</p>}
              {order.cancellationReason && <p className="break-words">Reason: {order.cancellationReason}</p>}
            </section>
          )}
          {/* Order Items */}
          <div>
            <h3 className="mb-4 text-lg font-bold text-[#0e4b53]">
              Rented Books ({order.orderItems.length})
            </h3>
            <div className="space-y-4">
              {order.orderItems.map((item, index) => (
                <div
                  key={`${item.bookId}-${item.format}-${index}`}
                  className="rounded-xl border border-[#c4d7d1] bg-white p-4"
                >
                  <div className="flex gap-4">
                    <div className="w-20 shrink-0">
                      <BookCover
  book={{
    _id: item.bookId,
    title: item.title,
    author: "",
    description: "",
    category: "",
    coverImageId: item.book?.coverImageId ?? null,
    coverUrl: getBookCoverUrl(item.bookId),
    formats: {},
  }}
/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-[#0e4b53] truncate">
                        {item.title}
                      </h4>
                      <p className="mt-1 text-xs text-neutral-500">
                        Format: {item.format}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        Quantity: {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#0e4b53]">
                        {formatCurrency(item.totalFee)}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {formatCurrency(item.rentalFee)} rental +
                        {formatCurrency(item.deposit)} deposit
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Summary */}
          <div className="rounded-xl border border-[#c4d7d1] bg-white p-5">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-neutral-600">Subtotal</span>
                <span className="font-medium text-[#0e4b53]">
                  {formatCurrency(order.orderItems.reduce((sum, item) => sum + item.rentalFee * item.quantity, 0))}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-600">Deposits (refundable)</span>
                <span className="font-medium text-[#0e4b53]">
                  {formatCurrency(order.orderItems.reduce((sum, item) => sum + item.deposit * item.quantity, 0))}
                </span>
              </div>
              <div className="border-t border-[#c4d7d1] pt-2" />
              <div className="flex justify-between text-lg font-bold text-[#0e4b53]">
                <span>Total</span>
                <span>{formatCurrency(order.totalFee)}</span>
              </div>
            </div>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {canCancel && showCancel && (
            <section className="rounded-xl border border-red-200 bg-red-50 p-4">
              <h3 className="font-semibold text-red-700">Cancel Rental Order</h3>
              <p className="mt-2 text-sm text-neutral-600">This releases your reserved books and updates the payment record. This action cannot be undone.</p>
              <label htmlFor="cancel-reason" className="mt-4 block text-sm font-medium">Cancellation reason</label>
              <textarea id="cancel-reason" rows={3} maxLength={512} disabled={busy} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-2 w-full rounded-lg border border-red-200 bg-white p-3 text-sm" />
              <p className="text-right text-xs text-neutral-500">{reason.length}/512</p>
              <div className="mt-3 flex flex-wrap justify-end gap-3">
                <button type="button" disabled={busy} onClick={() => { setShowCancel(false); setReason(""); setError(""); }} className="rounded-lg border bg-white px-4 py-2 text-sm">Keep Order</button>
                <button type="button" disabled={busy || !reason.trim()} onClick={() => void handleCancel()} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Cancelling..." : "Confirm Cancellation"}</button>
              </div>
            </section>
          )}
          <div className="flex flex-wrap justify-end gap-3 border-t border-[#c4d7d1] pt-4">
            {canCancel && !showCancel && <button type="button" onClick={() => setShowCancel(true)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Cancel Order</button>}
            <button type="button" disabled={busy} onClick={close} className="rounded-lg bg-[#0f6e6a] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Close</button>
          </div>
        </div>
      </div>
    </div>
  );
};
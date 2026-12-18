import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  X,
  User,
  BookOpen,
  LoaderCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { rentalApi } from "../../api/rental.api";

import {
  formatCurrency,
  getRentalDateLabel,
  getDueDateLabel,
  formatDate,
  getRentalStatus,
  getStatusColor,
  getStatusLabel,
} from "../../types/rental.types";

import type {
  Customer,
  RentalOrder,
  Pagination,
} from "../../types/rental.types";

interface CustomerDetailsModalProps {
  customerId: string;
  onClose: () => void;
}

export default function CustomerDetailsModal({
  customerId,
  onClose,
}: CustomerDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [customer, setCustomer] =
    useState<Customer | null>(null);

  const [orders, setOrders] =
    useState<RentalOrder[]>([]);

  const [pagination, setPagination] =
    useState<Pagination>({
      totalItems: 0,
      totalPages: 0,
      currentPage: 1,
      limit: 10,
    });

  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isLoadingOrders, setIsLoadingOrders] =
    useState(true);

  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  // Load customer profile.
  useEffect(() => {
    const controller = new AbortController();

    rentalApi
      .getCustomerById(
        customerId,
        controller.signal,
      )
      .then((data) => {
        if (!controller.signal.aborted) {
          setCustomer(data);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load customer.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [customerId]);

  // Load paginated rental history.
  useEffect(() => {
    const controller = new AbortController();

    async function loadHistory() {
      setIsLoadingOrders(true);
      setHistoryError("");

      try {
        const data = await rentalApi.getCustomerOrders(
          customerId,
          page,
          10,
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setOrders(data.orders);
        setPagination(data.pagination);

      } catch (error) {
        if (controller.signal.aborted) return;

        setHistoryError(
          error instanceof Error
            ? error.message
            : "Unable to load rental history.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingOrders(false);
        }
      }
    }

    void loadHistory();

    return () => controller.abort();
  }, [customerId, page]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="customer-details-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >

      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 p-6">

        <h2
          id="customer-details-title"
          className="text-lg font-bold text-[#0e4b53]"
        >
          Customer Profile
        </h2>

        <button
          type="button"
          aria-label="Close customer profile"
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
            className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-600"
          >
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="flex min-h-40 items-center justify-center">
            <LoaderCircle
              size={32}
              className="animate-spin text-[#0f6e6a]"
            />
          </div>
        ) : customer && (
          <>

            {/* Customer profile */}
            <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-[#dce8e5] bg-[#f5f9f8] p-5">

              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#c4d7d1] text-[#0e4b53]">
                <User size={36} />
              </div>

              <div className="min-w-0 flex-1">

                <h3 className="text-xl font-bold text-[#0e4b53]">
                  {customer.name}
                </h3>

                <p className="mt-1 break-all text-sm text-slate-500">
                  {customer.email}
                </p>

                <p className="mt-2 text-xs text-[#0f6e6a]">
                  Member since {formatDate(customer.createdAt)}
                </p>

              </div>

            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 gap-4">

              <div className="rounded-xl border border-slate-200 p-5">
                <p className="text-xs text-slate-500">
                  Total Rental Orders
                </p>

                <p className="mt-2 text-3xl font-bold text-[#0e4b53]">
                  {customer.totalOrders ??
                    (
                      isLoadingOrders || historyError
                        ? "—"
                        : pagination.totalItems
                    )}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-5">
                <p className="text-xs text-slate-500">
                  Active Rentals
                </p>

                <p className="mt-2 text-3xl font-bold text-[#0f6e6a]">
                  {customer.activeRentals ?? "—"}
                </p>
              </div>

            </div>

            {/* Customer metadata */}
            <div className="rounded-xl border border-slate-200 p-5">

              <h3 className="font-semibold text-[#0e4b53]">
                Account Information
              </h3>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">

                <div>
                  <p className="text-xs text-slate-400">
                    Customer ID
                  </p>

                  <p className="mt-1 break-all text-sm text-slate-600">
                    {customer._id}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Registration Date
                  </p>

                  <p className="mt-1 text-sm text-slate-600">
                    {formatDate(customer.createdAt)}
                  </p>
                </div>

              </div>

            </div>

          </>
        )}

        {/* Rental history */}
        <section className="overflow-hidden rounded-xl border border-slate-200">

          <h3 className="flex items-center gap-2 border-b border-slate-100 p-5 font-semibold text-[#0e4b53]">
            <BookOpen size={19} />
            Rental History
          </h3>

          {historyError ? (
            <p className="p-5 text-sm text-red-600">
              {historyError}
            </p>
          ) : isLoadingOrders ? (
            <div className="flex justify-center p-8">
              <LoaderCircle
                size={26}
                className="animate-spin text-[#0f6e6a]"
              />
            </div>
          ) : orders.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              This customer has no rental orders yet.
            </p>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full whitespace-nowrap text-left text-sm">

                <thead className="bg-[#f5f7f8] text-xs text-slate-500">
                  <tr>
                    <th className="p-4">Order ID</th>
                    <th className="p-4">Rental Date</th>
                    <th className="p-4">Due Date</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {orders.map((order) => {
                    const status = getRentalStatus(order);

                    return (
                      <tr key={order._id}>

                        <td className="p-4 font-semibold text-[#0e4b53]">
                          #{order._id.slice(-8).toUpperCase()}
                        </td>

                        <td className="p-4 text-slate-600">
                          {getRentalDateLabel(order)}
                        </td>

                        <td className="p-4 text-slate-600">
                          {getDueDateLabel(order)}
                        </td>

                        <td className="p-4 font-semibold text-[#0f6e6a]">
                          {formatCurrency(order.totalFee)}
                        </td>

                        <td className="p-4">
                          <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusColor(status)}`}>
                            {getStatusLabel(status)}
                          </span>
                        </td>

                      </tr>
                    );
                  })}

                </tbody>

              </table>

            </div>
          )}

          {!isLoadingOrders &&
            !historyError &&
            pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 p-4">

                <button
                  type="button"
                  aria-label="Previous rental history page"
                  disabled={page <= 1}
                  onClick={() =>
                    setPage((previous) => previous - 1)
                  }
                  className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>

                <p className="text-xs text-slate-500">
                  Page {page} of {pagination.totalPages}
                </p>

                <button
                  type="button"
                  aria-label="Next rental history page"
                  disabled={page >= pagination.totalPages}
                  onClick={() =>
                    setPage((previous) => previous + 1)
                  }
                  className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>

              </div>
            )}

        </section>

      </div>

      <div className="flex justify-end border-t border-slate-100 p-6">

        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-[#0f6e6a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53]"
        >
          Close Profile
        </button>

      </div>

    </dialog>
  );
}
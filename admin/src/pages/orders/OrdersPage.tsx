import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ShoppingBag,
  BookOpen,
  CheckCircle,
  Clock,
  Search,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { Link } from "react-router-dom";

import { rentalApi } from "../../api/rental.api";
import { adminSession } from "../../api/auth.session";

import OrderDetailsModal from "../../components/orders/OrderDetailsModal";

import {
  formatCurrency,
  getRentalDateLabel,
  getDueDateLabel,
  getOrderCustomer,
  getRentalStatus,
  getStatusLabel,
  getStatusColor,
} from "../../types/rental.types";

import type {
  RentalOrder,
  RentalStatus,
  Pagination,
} from "../../types/rental.types";

const PAGE_SIZE = 10;

export default function OrdersPage() {
  const [orders, setOrders] =
    useState<RentalOrder[]>([]);

  const [pagination, setPagination] =
    useState<Pagination>({
      totalItems: 0,
      totalPages: 0,
      currentPage: 1,
      limit: PAGE_SIZE,
    });

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [status, setStatus] =
    useState<RentalStatus | "all">("all");

  const [page, setPage] = useState(1);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [selectedOrderId, setSelectedOrderId] =
    useState<string | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] = useState("");

  const hasSession = Boolean(
    adminSession.getToken(),
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      setIsLoading(true);
      setError("");

      try {
        const data = await rentalApi.getOrders(
          {
            search: debouncedSearch || undefined,
            status:
              status === "all"
                ? undefined
                : status,
            page,
            limit: PAGE_SIZE,
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setOrders(data.orders);
        setPagination(data.pagination);

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load rental orders.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadOrders();

    return () => controller.abort();

  }, [
    debouncedSearch,
    status,
    page,
    refreshKey,
  ]);

  const statistics = useMemo(() => [
    {
      label: "Matching Orders",
      value: pagination.totalItems,
      icon: ShoppingBag,
      color: "bg-[#eaf2f2] text-[#0f6e6a]",
      scope: "All matching records",
    },
    {
      label: "Active Rentals",
      value: orders.filter(
        (order) => getRentalStatus(order) === "ACTIVE",
      ).length,
      icon: BookOpen,
      color: "bg-emerald-50 text-emerald-700",
      scope: "Current page",
    },
    {
      label: "Returned Orders",
      value: orders.filter(
        (order) => getRentalStatus(order) === "RETURNED",
      ).length,
      icon: CheckCircle,
      color: "bg-blue-50 text-blue-700",
      scope: "Current page",
    },
    {
      label: "Overdue Rentals",
      value: orders.filter(
        (order) => getRentalStatus(order) === "OVERDUE",
      ).length,
      icon: Clock,
      color: "bg-red-50 text-red-600",
      scope: "Current page",
    },
  ], [orders, pagination.totalItems]);

  function refreshOrders() {
    setRefreshKey((previous) => previous + 1);
  }

  const totalPages = Math.max(
    1,
    pagination.totalPages,
  );

  return (
    <div className="mx-auto max-w-400 space-y-7">

      {/* Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold text-[#0e4b53] sm:text-3xl">
            Rental Orders
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor customer rentals, due dates and book returns.
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading || !hasSession}
          onClick={refreshOrders}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={isLoading ? "animate-spin" : ""}
          />
          Refresh Orders
        </button>

      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.color}`}>
                <Icon size={23} />
              </div>

              <p className="mt-5 text-3xl font-bold text-[#0e4b53]">
                {isLoading || error ? "—" : item.value}
              </p>

              <p className="mt-2 text-sm font-medium text-slate-600">
                {item.label}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {item.scope}
              </p>
            </div>
          );
        })}

      </div>

      {/* Orders table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        <div className="space-y-5 p-6">

          <div>
            <h2 className="text-lg font-bold text-[#0e4b53]">
              All Rental Orders
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Search, view and manage rental records.
            </p>
          </div>

          {/* Filters */}
          <div className="grid gap-3 md:grid-cols-[2fr_1fr]">

            <div className="relative">
              <Search
                size={19}
                className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                aria-label="Search rental orders"
                placeholder="Search order ID or customer..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="h-12 w-full rounded-xl border border-slate-200 pr-4 pl-12 text-sm outline-none focus:border-[#0f6e6a]"
              />
            </div>

            <select
              aria-label="Filter order status"
              value={status}
              onChange={(event) => {
                setStatus(
                  event.target.value as RentalStatus | "all",
                );

                setPage(1);
              }}
              className="h-12 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-600 outline-none focus:border-[#0f6e6a]"
            >
              <option value="all">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="RETURNED">Returned</option>
              <option value="OVERDUE">Overdue</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

          </div>

          {(search || status !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDebouncedSearch("");
                setStatus("all");
                setPage(1);
              }}
              className="text-xs font-semibold text-[#0f6e6a] hover:underline"
            >
              Clear Filters
            </button>
          )}

        </div>

        {error ? (
          <div className="m-6 flex flex-wrap items-start gap-3 rounded-xl bg-red-50 p-4 text-red-700">

            <AlertCircle size={20} />

            <p className="flex-1 text-sm">{error}</p>

            {!hasSession ? (
              <Link
                to="/login"
                className="rounded-lg bg-[#0f6e6a] px-4 py-2 text-xs font-semibold text-white"
              >
                Sign In
              </Link>
            ) : (
              <button
                type="button"
                onClick={refreshOrders}
                className="text-sm font-semibold underline"
              >
                Retry
              </button>
            )}

          </div>
        ) : isLoading ? (
          <div className="flex min-h-80 flex-col items-center justify-center gap-3">
            <LoaderCircle
              size={32}
              className="animate-spin text-[#0f6e6a]"
            />
            <p className="text-sm text-slate-500">
              Loading rental orders...
            </p>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex min-h-80 flex-col items-center justify-center gap-3 p-6 text-center">
            <ShoppingBag
              size={40}
              className="text-[#0f6e6a]"
            />
            <h3 className="font-bold text-[#0e4b53]">
              No rental orders found
            </h3>
            <p className="text-sm text-slate-500">
              Rental orders will appear here when customers complete checkout.
            </p>
          </div>
        ) : (
          <div className="max-h-[400px] overflow-auto overscroll-contain border-t border-slate-100">

            <table className="w-full min-w-250 text-left">

              <thead className="sticky top-0 z-10 bg-[#f5f7f8] text-xs text-slate-500">
                <tr>
                  <th className="p-4">Order ID</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Books</th>
                  <th className="p-4">Rental Date</th>
                  <th className="p-4">Due Date</th>
                  <th className="p-4">Total Fee</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {orders.map((order) => {
                  const customer = getOrderCustomer(order);
                  const orderStatus = getRentalStatus(order);

                  const quantity = (
                    order.orderItems ?? []
                  ).reduce(
                    (total, item) => total + item.quantity,
                    0,
                  );

                  return (
                    <tr
                      key={order._id}
                      className="hover:bg-[#f8faf9]"
                    >

                      <td className="p-4">
                        <p
                          title={order._id}
                          className="font-semibold text-[#0e4b53]"
                        >
                          #{order._id.slice(-8).toUpperCase()}
                        </p>
                      </td>

                      <td className="p-4">
                        <p className="text-sm font-semibold text-slate-700">
                          {customer?.name || "Unknown customer"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {customer?.email || "—"}
                        </p>
                      </td>

                      <td className="p-4 text-sm text-slate-600">
                        {quantity}
                      </td>

                      <td className="whitespace-nowrap p-4 text-sm text-slate-600">
                        {getRentalDateLabel(order)}
                      </td>

                      <td className={`whitespace-nowrap p-4 text-sm ${
                        orderStatus === "OVERDUE"
                          ? "font-semibold text-red-600"
                          : "text-slate-600"
                      }`}>
                        {getDueDateLabel(order)}
                      </td>

                      <td className="whitespace-nowrap p-4 text-sm font-semibold text-[#0f6e6a]">
                        {formatCurrency(order.totalFee)}
                      </td>

                      <td className="p-4">
                        <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusColor(orderStatus)}`}>
                          {getStatusLabel(orderStatus)}
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedOrderId(order._id)
                            }
                            className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#c4d7d1] px-3 py-2 text-xs font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2]"
                          >
                            <Eye size={16} />
                            View Order
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

          </div>
        )}

        {/* Pagination */}
        {!isLoading && !error && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 p-6">

            <p className="text-xs text-slate-500">
              {pagination.totalItems} matching orders
            </p>

            <div className="flex items-center gap-3">

              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() =>
                  setPage((previous) => previous - 1)
                }
                className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              <span className="text-sm text-slate-600">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                aria-label="Next page"
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
                className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>

            </div>

          </div>
        )}

      </section>

      {selectedOrderId && (
        <OrderDetailsModal
          key={selectedOrderId}
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onUpdated={refreshOrders}
        />
      )}

    </div>
  );
}
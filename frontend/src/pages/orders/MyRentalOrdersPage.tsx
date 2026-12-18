import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  BookOpen,
  CalendarDays,
  AlertCircle,
  Search,
  ChevronDown,
  CheckCircle2,
  ArrowRight,
  Package,
  XCircle,
} from "lucide-react";

import { Container } from "../../components/common/Container";
import { RentalOrderDetailsModal } from "../../components/orders/RentalOrderDetailsModal";
import { orderApi, type Order, type OrderStats } from "../../api/order.api";

import { BookCover } from "../../components/books/BookCover";
import { getBookCoverUrl } from "../../utils/bookCover";

import { formatCurrency } from "../../config/rental.config";

type RentalStatus =
  | "ALL"
  | "PENDING_COLLECTION"
  | "ACTIVE"
  | "RETURNED"
  | "OVERDUE"
  | "CANCELLED";

const STATUS_OPTIONS: {
  value: RentalStatus;
  label: string;
}[] = [
  { value: "ALL", label: "All Orders" },
  {
    value: "PENDING_COLLECTION",
    label: "Pending Collection",
  },
  { value: "ACTIVE", label: "Active" },
  { value: "RETURNED", label: "Returned" },
  { value: "OVERDUE", label: "Overdue" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const MyRentalOrdersPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RentalStatus>("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const LIMIT = 10;

  const [statusOpen, setStatusOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("en-LK", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const getStatusBadge = (status: string, dueDate?: string) => {
    const isOverdue = status === "ACTIVE" && dueDate && new Date(dueDate).getTime() < now;

    switch (isOverdue ? "OVERDUE" : status) {
      case "PENDING_COLLECTION":
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Pending Collection
    </span>
  );
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f1f1] px-2.5 py-1 text-xs font-semibold text-[#0f6e6a]">
            <span className="relative flex h-1.5 w-1.5 rounded-full bg-[#0f6e6a] animate-pulse" />
            Active
          </span>
        );
      case "RETURNED":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            Returned
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            Cancelled
          </span>
        );
      case "OVERDUE":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            Overdue
          </span>
        );
      default:
        return <span className="inline-flex rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-500">{status}</span>;
    }
  };

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await orderApi.getOrders({
        search: search || undefined,
        status: statusFilter === "ALL" ? undefined : statusFilter,
        page,
        limit: LIMIT,
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to load orders.");
      }

      setOrders(response.data.orders);
      setTotalPages(response.data.pagination.totalPages);
      setTotalItems(response.data.pagination.totalItems);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load rental orders. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, LIMIT]);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const response = await orderApi.getStats();
      if (response.success) {
        setStats(response.data);
      }
    } catch {
      // Ignore stats loading errors
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadOrders(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadOrders, retryCount]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadStats(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadStats, retryCount]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (status: RentalStatus) => {
    setStatusFilter(status);
    setStatusOpen(false);
    setPage(1);
  };

  const handleRetry = () => {
    setRetryCount((c) => c + 1);
  };

  const handleViewDetails = async (order: Order) => {
    if (detailsLoading) return;
    setDetailsLoading(true);
    setError("");
    try {
      const response = await orderApi.getOrderById(order._id);
      if (!response.success) {
        throw new Error(response.message || "Failed to load order details.");
      }
      setSelectedOrder(response.data.order);
      setModalOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load order details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedOrder(null);
    setRetryCount((count) => count + 1);
  };

  const handleOrderUpdated = (updatedOrder: Order) => {
    setSelectedOrder(updatedOrder);
    setPage(1);
    setRetryCount((count) => count + 1);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest(".status-dropdown")) {
        setStatusOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <Container className="py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-2 text-sm"
      >
        <Link
          to="/"
          className="font-semibold text-[#0f6e6a] hover:underline"
        >
          Home
        </Link>
        <span aria-hidden="true" className="text-neutral-400">/</span>
        <span aria-current="page" className="font-medium text-[#0e4b53]">
          My Rental Orders
        </span>
      </nav>

      {/* Page Header */}
      <section className="mb-8 rounded-2xl bg-[#e8f1f1] px-6 py-8 sm:px-10">
        <h1 className="text-3xl font-bold text-[#0e4b53]">My Rental Orders</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Track your current rentals and rental history.
        </p>
      </section>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
          <button
            type="button"
            onClick={handleRetry}
            className="ml-auto rounded-lg bg-[#0f6e6a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0e4b53]"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Rental Statistics */}
      <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statsLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-[#c4d7d1] bg-white p-5 animate-pulse">
              <div className="h-4 w-1/4 bg-[#c4d7d1] rounded" />
              <div className="mt-3 h-8 w-1/2 bg-[#c4d7d1] rounded" />
            </div>
          ))
        ) : (
          [
            {
    label: "Total Rental Orders",
    value: stats?.totalOrders ?? "—",
    icon: BookOpen,
    color: "text-[#0f6e6a]",
    bg: "bg-[#e8f1f1]",
  },
  {
    label: "Pending Collection",
    value: stats?.pendingCollectionRentals ?? "—",
    icon: Package,
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  {
    label: "Active Rentals",
    value: stats?.activeRentals ?? "—",
    icon: CalendarDays,
    color: "text-[#0f6e6a]",
    bg: "bg-[#e8f1f1]",
  },
  {
    label: "Returned Rentals",
    value: stats?.returnedRentals ?? "—",
    icon: CheckCircle2,
    color: "text-green-600",
    bg: "bg-green-50",
  },
  {
    label: "Overdue Rentals",
    value: stats?.overdueRentals ?? "—",
    icon: AlertCircle,
    color: "text-red-600",
    bg: "bg-red-50",
  },
  {
    label: "Cancelled Orders",
    value: stats?.cancelledRentals ?? "—",
    icon: XCircle,
    color: "text-red-600",
    bg: "bg-red-50",
  },

          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#c4d7d1] bg-white p-5"
            >
              <div className="flex items-center gap-3">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${stat.bg}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-xs text-neutral-500">{stat.label}</p>
                  <p className="mt-1 text-2xl font-bold text-[#0e4b53]">
                    {stat.value}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Rental History */}
      <section className="rounded-2xl border border-[#c4d7d1] bg-white">
        {/* Search and Filter */}
        <div className="border-b border-[#c4d7d1] p-5">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Search by book title or order ID..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                className="
                  h-12 w-full rounded-lg
                  border border-[#c4d7d1]
                  bg-[#f5f7f8] pl-12 pr-4
                  text-sm text-[#0e4b53]
                  outline-none
                  focus:border-[#0f6e6a]
                  focus:ring-2 focus:ring-[#0f6e6a]/10
                "
              />
            </div>

            {/* Status Filter */}
            <div className="relative status-dropdown">
              <button
                type="button"
                onClick={() => setStatusOpen(!statusOpen)}
                className="
                  flex w-full sm:w-[200px] items-center justify-between gap-3
                  rounded-lg border border-[#c4d7d1]
                  bg-[#f5f7f8] px-4 py-3
                  text-sm font-semibold text-[#0e4b53]
                  hover:border-[#0f6e6a]
                  focus:outline-none
                  focus:ring-2 focus:ring-[#0f6e6a]/10
                "
              >
                <span>{STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label}</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#0e4b53] transition-transform ${
                    statusOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {statusOpen && (
                <div className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-[#c4d7d1] bg-white shadow-lg overflow-hidden">
                  {STATUS_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleStatusChange(option.value)}
                      className={`
                        flex w-full items-center gap-3
                        px-4 py-3 text-sm font-medium
                        transition-colors
                        ${
                          statusFilter === option.value
                            ? "bg-[#e8f1f1] text-[#0f6e6a]"
                            : "text-[#0e4b53] hover:bg-[#f5f7f8]"
                        }
                      `}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="divide-y divide-[#c4d7d1]">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="p-5 animate-pulse">
                <div className="flex gap-4">
                  <div className="h-20 w-16 bg-[#c4d7d1] rounded-lg" />
                  <div className="flex-1 space-y-3">
                    <div className="h-4 w-1/3 bg-[#c4d7d1] rounded" />
                    <div className="h-3 w-1/4 bg-[#c4d7d1] rounded" />
                    <div className="h-3 w-1/4 bg-[#c4d7d1] rounded" />
                  </div>
                  <div className="h-6 w-24 bg-[#c4d7d1] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 py-16 px-6 text-center">
            <BookOpen className="h-16 w-16 text-[#0f6e6a]" />
            <h2 className="text-2xl font-bold text-[#0e4b53]">
              You haven't rented any books yet.
            </h2>
            <p className="max-w-md text-sm text-neutral-500">
              Start exploring our collection and rent your favorite books.
            </p>
            <Link
              to="/books"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0e4b53]"
            >
              Browse Books
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#c4d7d1]">
              {orders.map((order) => {
                return (
                  <div
                    key={order._id}
                    className="p-5 transition-colors hover:bg-[#f5f7f8]"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      {/* First Book Cover */}
<div className="w-20 shrink-0">
  {order.orderItems[0] ? (
    <BookCover
      book={{
        _id: order.orderItems[0].bookId,
        title: order.orderItems[0].title,
        author: "",
        description: "",
        category: "",
        coverImageId: null,
        coverUrl: getBookCoverUrl(
          order.orderItems[0].bookId,
        ),
        formats: {},
      }}
    />
  ) : (
    <div className="flex h-28 items-center justify-center rounded-lg bg-[#e8f1f1]">
      <BookOpen className="h-8 w-8 text-[#0f6e6a]" />
    </div>
  )}
</div>

                      {/* Order Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-semibold text-[#0e4b53] truncate">
                            {order.orderItems[0]?.title ?? "Unknown Book"}
                            {order.orderItems.length > 1 && (
                              <span className="ml-2 text-sm font-normal text-neutral-500">
                                +{order.orderItems.length - 1} more
                              </span>
                            )}
                          </h3>
                          {getStatusBadge(order.status, order.dueDate)}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-4 text-sm text-neutral-500">
                          <span>Order ID: {order._id.slice(-8).toUpperCase()}</span>
                          <span>
                            {order.orderItems[0]?.format ?? ""}
                            {order.orderItems[0]?.quantity && order.orderItems[0].quantity > 1
                              ? ` × ${order.orderItems[0].quantity}`
                              : ""}
                          </span>
                          <span>
                            {formatCurrency(order.totalFee)}
                          </span>
                          <span>{formatDate(order.orderDate)}</span>
                        </div>
                      </div>

                      {/* Action */}
                      <button
                        type="button"
                        onClick={() => void handleViewDetails(order)}
                        disabled={detailsLoading}
                        className="
                          flex sm:w-auto shrink-0 items-center justify-center gap-2
                          rounded-lg border border-[#c4d7d1]
                          bg-white px-4 py-2.5
                          text-sm font-semibold text-[#0f6e6a]
                          transition-colors
                          hover:bg-[#e8f1f1]
                        "
                      >
                        {detailsLoading ? "Loading..." : "View Details"}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="border-t border-[#c4d7d1] p-5">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <p className="text-sm text-neutral-600">
                    Showing page {page} of {totalPages} ({totalItems} orders)
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="
                        rounded-lg border border-[#c4d7d1]
                        px-4 py-2 text-sm font-medium
                        text-[#0e4b53] hover:bg-[#e8f1f1]
                        disabled:opacity-40 disabled:cursor-not-allowed
                      "
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="
                        rounded-lg border border-[#c4d7d1]
                        px-4 py-2 text-sm font-medium
                        text-[#0e4b53] hover:bg-[#e8f1f1]
                        disabled:opacity-40 disabled:cursor-not-allowed
                      "
                    >
                      <ChevronDown className="h-4 w-4 rotate-180" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Order Details Modal */}
      <RentalOrderDetailsModal
        key={selectedOrder?._id ?? "closed"}
        onOrderUpdated={handleOrderUpdated}
        isOpen={modalOpen}
        onClose={handleCloseModal}
        order={selectedOrder}
      />
    </Container>
  );
};
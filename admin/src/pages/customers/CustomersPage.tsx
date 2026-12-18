import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Users,
  User,
  UserPlus,
  BookOpen,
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

import CustomerDetailsModal from "../../components/customers/CustomerDetailsModal";

import {
  formatDate,
} from "../../types/rental.types";

import type {
  Customer,
  Pagination,
} from "../../types/rental.types";

const PAGE_SIZE = 10;

export default function CustomersPage() {
  const [customers, setCustomers] =
    useState<Customer[]>([]);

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

  const [page, setPage] = useState(1);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [selectedCustomerId, setSelectedCustomerId] =
    useState<string | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] = useState("");

  const hasSession = Boolean(
    adminSession.getToken(),
  );

  // Debounced customer search.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  // Load registered customers.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCustomers() {
      setIsLoading(true);
      setError("");

      try {
        const data = await rentalApi.getCustomers(
          {
            search: debouncedSearch || undefined,
            page,
            limit: PAGE_SIZE,
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setCustomers(data.customers);
        setPagination(data.pagination);

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load customers.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadCustomers();

    return () => controller.abort();

  }, [
    debouncedSearch,
    page,
    refreshKey,
  ]);

  const statistics = useMemo(() => {
    const now = new Date();

    const withRentals = customers.every(
      (customer) =>
        typeof customer.totalOrders === "number",
    )
      ? customers.filter(
          (customer) =>
            (customer.totalOrders ?? 0) > 0,
        ).length
      : "—";

    const newCustomers = customers.filter(
      (customer) => {
        const date = new Date(customer.createdAt);

        return (
          date.getMonth() === now.getMonth() &&
          date.getFullYear() === now.getFullYear()
        );
      },
    ).length;

    return [
      {
        label: "Matching Customers",
        value: pagination.totalItems,
        icon: Users,
        scope: "All matching records",
      },
      {
        label: "Customers With Rentals",
        value: withRentals,
        icon: BookOpen,
        scope: "Current page",
      },
      {
        label: "New This Month",
        value: newCustomers,
        icon: UserPlus,
        scope: "Current page",
      },
    ];
  }, [customers, pagination.totalItems]);

  function refreshCustomers() {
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
            Customers
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            View registered customers and their rental activity.
          </p>

        </div>

        <button
          type="button"
          disabled={isLoading || !hasSession}
          onClick={refreshCustomers}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2] disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={isLoading ? "animate-spin" : ""}
          />
          Refresh Customers
        </button>

      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf2f2] text-[#0f6e6a]">
                <Icon size={24} />
              </div>

              <p className="mt-5 text-3xl font-bold text-[#0e4b53]">
                {isLoading || error
                  ? "—"
                  : item.value}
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

      {/* Customers table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        <div className="space-y-5 p-6">

          <div>
            <h2 className="text-lg font-bold text-[#0e4b53]">
              Registered Customers
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Browse customer accounts and rental histories.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">

            <div className="relative w-full max-w-lg">

              <Search
                size={19}
                className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                aria-label="Search customers"
                placeholder="Search by name or email..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="h-12 w-full rounded-xl border border-slate-200 pr-4 pl-12 text-sm outline-none focus:border-[#0f6e6a] focus:ring-4 focus:ring-[#0f6e6a]/10"
              />

            </div>

            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setDebouncedSearch("");
                  setPage(1);
                }}
                className="text-xs font-semibold text-[#0f6e6a] hover:underline"
              >
                Clear Search
              </button>
            )}

          </div>

        </div>

        {/* Error state */}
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
                onClick={refreshCustomers}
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
              Loading customers...
            </p>

          </div>
        ) : customers.length === 0 ? (
          <div className="flex min-h-80 flex-col items-center justify-center gap-3 p-6 text-center">

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf2f2] text-[#0f6e6a]">
              <Users size={30} />
            </div>

            <h3 className="font-bold text-[#0e4b53]">
              No customers found
            </h3>

            <p className="text-sm text-slate-500">
              Registered customers matching your search will appear here.
            </p>

          </div>
        ) : (
          <div className="max-h-[400px] overflow-auto overscroll-contain border-t border-slate-100">

            <table className="w-full min-w-225 text-left">

              <thead className="sticky top-0 z-10 bg-[#f5f7f8] text-xs text-slate-500">
                <tr>
                  <th className="p-5">Customer</th>
                  <th className="p-4">Email Address</th>
                  <th className="p-4">Total Rentals</th>
                  <th className="p-4">Active Rentals</th>
                  <th className="p-4">Joined Date</th>
                  <th className="p-5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {customers.map((customer) => (
                  <tr
                    key={customer._id}
                    className="hover:bg-[#f8faf9]"
                  >

                    {/* Customer name */}
                    <td className="p-5">

                      <div className="flex items-center gap-3">

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eaf2f2] text-[#0f6e6a]">
                          <User size={21} />
                        </div>

                        <div>

                          <p className="text-sm font-semibold text-[#0e4b53]">
                            {customer.name}
                          </p>

                          <p className="mt-1 text-[11px] text-slate-400">
                            #{customer._id.slice(-8).toUpperCase()}
                          </p>

                        </div>

                      </div>

                    </td>

                    {/* Email */}
                    <td className="p-4 text-sm text-slate-600">
                      {customer.email}
                    </td>

                    {/* Total rentals */}
                    <td className="p-4 text-sm font-semibold text-[#0e4b53]">
                      {customer.totalOrders ?? "—"}
                    </td>

                    {/* Active rentals */}
                    <td className="p-4">

                      <span className="rounded-full bg-[#eaf2f2] px-3 py-1.5 text-xs font-semibold text-[#0f6e6a]">
                        {customer.activeRentals ?? "—"}
                      </span>

                    </td>

                    {/* Joined date */}
                    <td className="whitespace-nowrap p-4 text-sm text-slate-600">
                      {formatDate(customer.createdAt)}
                    </td>

                    {/* View profile */}
                    <td className="p-5">

                      <div className="flex justify-end">

                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCustomerId(customer._id)
                          }
                          className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#c4d7d1] px-3 py-2 text-xs font-semibold text-[#0f6e6a] hover:bg-[#eaf2f2]"
                        >
                          <Eye size={16} />
                          View Profile
                        </button>

                      </div>

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

        {/* Pagination */}
        {!isLoading && !error && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 p-6">

            <p className="text-xs text-slate-500">
              {pagination.totalItems} matching customers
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

              <p className="text-sm text-slate-600">
                Page {page} of {totalPages}
              </p>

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

      {/* Customer details modal */}
      {selectedCustomerId && (
        <CustomerDetailsModal
          key={selectedCustomerId}
          customerId={selectedCustomerId}
          onClose={() => setSelectedCustomerId(null)}
        />
      )}

    </div>
  );
}
import {
  BookOpen,
  BookPlus,
  Tags,
  Users,
  ShoppingBag,
  Package,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";

import { apiRequest } from "../../api/client";
import type { ApiResponse } from "../../types/api.types";

import type { DashboardStats } from "../../types/dashboard.types";

async function fetchDashboardStats(
  signal?: AbortSignal,
): Promise<DashboardStats> {
  const response = await apiRequest<
    ApiResponse<DashboardStats>
  >("/admin/dashboard", {
    method: "GET",
    signal,
  });

  if (!response.success || !response.data) {
    throw new Error(
      "Invalid dashboard response.",
    );
  }

  return response.data;
}


const statistics = [
  {
    title: "Total Books",
    icon: BookOpen,
    path: "/books",
    color: "bg-teal-50 text-teal-700",
  },
  {
    title: "Categories",
    icon: Tags,
    path: "/categories",
    color: "bg-blue-50 text-blue-700",
  },
  {
    title: "Customers",
    icon: Users,
    path: "/customers",
    color: "bg-violet-50 text-violet-700",
  },
  {
    title: "Rental Orders",
    icon: ShoppingBag,
    path: "/orders",
    color: "bg-amber-50 text-amber-700",
  },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setError("");

      try {
        const data = await fetchDashboardStats(signal);
        setStats(data);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to load dashboard statistics.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
  const controller = new AbortController();

  const timer = window.setTimeout(() => {
    if (!controller.signal.aborted) {
      void loadStats(controller.signal);
    }
  }, 0);

  return () => {
    window.clearTimeout(timer);
    controller.abort();
  };
}, [loadStats]);

  return (
    <div className="mx-auto max-w-400 space-y-7">

      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0e4b53] sm:text-3xl">
            Dashboard Overview
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage your library and rental operations.
          </p>
        </div>

        <Link
          to="/books/add"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0e4b53]"
        >
          <BookPlus size={18} />

          Add New Book
        </Link>

      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {statistics.map((item) => {
          const Icon = item.icon;
          const value =
            item.title === "Total Books"
              ? stats?.totalBooks
              : item.title === "Categories"
                ? stats?.totalCategories
                : item.title === "Customers"
                  ? stats?.totalCustomers
                  : stats?.totalRentalOrders;

          return (
            <Link
              key={item.title}
              to={item.path}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#0f6e6a]/40 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">

                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.color}`}
                >
                  <Icon size={23} />
                </div>

                <ArrowRight
                  size={17}
                  className="text-slate-400"
                />

              </div>

              <p className="mt-5 text-3xl font-bold text-[#0e4b53]">
                {isLoading || error ? "—" : value ?? "—"}
              </p>

              <p className="mt-2 text-sm font-medium text-slate-500">
                {item.title}
              </p>

            </Link>
          );
        })}

      </div>

      {/* Error or information notice */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4"
        >
          <AlertCircle
            size={20}
            className="shrink-0 text-amber-600"
          />

          <p className="text-sm font-semibold text-amber-800">
            Unable to load dashboard statistics
          </p>

          <p className="mt-1 text-xs leading-relaxed text-amber-700">
            {error}
          </p>
        </div>
      )}

      {/* Inventory and quick actions */}
      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">

        <section className="rounded-2xl border border-slate-200 bg-white p-6">

          <div className="flex items-center gap-3">

            <Package
              size={22}
              className="text-[#0f6e6a]"
            />

            <h2 className="text-lg font-semibold text-[#0e4b53]">
              Inventory Overview
            </h2>

          </div>

          <div className="mt-7 space-y-6">

            {[
              { label: "Hardcover", count: stats?.inventory?.hardcover },
              { label: "Paperback", count: stats?.inventory?.paperback },
              { label: "E-Book", count: stats?.inventory?.ebook },
            ].map((format) => (
              <div key={format.label}>

                <div className="mb-2 flex items-center justify-between text-sm">

                  <span className="font-medium text-slate-600">
                    {format.label}
                  </span>

                  <span className="text-slate-400">
                    {isLoading || error || format.count === undefined
                      ? "—"
                      : format.count}
                  </span>

                </div>

                <div className="h-3 overflow-hidden rounded-full bg-[#eaf2f2]">
  <div
    className="h-full rounded-full bg-[#0f6e6a] transition-all duration-500 ease-out"
    style={{
      width: `${
        !isLoading &&
        !error &&
        stats &&
        stats.totalInventoryCopies > 0
          ? Math.min(
              100,
              ((format.count ?? 0) /
                stats.totalInventoryCopies) *
                100,
            )
          : 0
      }%`,
    }}
  />
</div>

              </div>
            ))}

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
  <span className="text-sm font-medium text-slate-500">
    Total Inventory Copies
  </span>

  <span className="text-lg font-bold text-[#0e4b53]">
    {isLoading || error
      ? "—"
      : stats?.totalInventoryCopies ?? 0}
  </span>
</div>

          </div>

        </section>

        {/* Quick actions */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">

          <h2 className="text-lg font-semibold text-[#0e4b53]">
            Quick Actions
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Access frequently used management tools.
          </p>

          <div className="mt-6 space-y-3">

            <Link
              to="/books/add"
              className="flex items-center gap-3 rounded-xl bg-[#0f6e6a] p-4 text-sm font-medium text-white hover:bg-[#0e4b53]"
            >
              <BookPlus size={19} />

              Add New Book

              <ArrowRight
                size={17}
                className="ml-auto"
              />
            </Link>

            <Link
              to="/categories"
              className="flex items-center gap-3 rounded-xl bg-[#eaf2f2] p-4 text-sm font-medium text-[#0e4b53] hover:bg-[#c4d7d1]"
            >
              <Tags size={19} />

              Manage Categories

              <ArrowRight
                size={17}
                className="ml-auto"
              />
            </Link>

            <Link
              to="/orders"
              className="flex items-center gap-3 rounded-xl bg-[#eaf2f2] p-4 text-sm font-medium text-[#0e4b53] hover:bg-[#c4d7d1]"
            >
              <ShoppingBag size={19} />

              Manage Rentals

              <ArrowRight
                size={17}
                className="ml-auto"
              />
            </Link>

          </div>

        </section>

      </div>

      {/* Recent orders */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        <div className="flex items-center justify-between border-b border-slate-100 p-6">

          <h2 className="text-lg font-semibold text-[#0e4b53]">
            Recent Rental Orders
          </h2>

          <Link
            to="/orders"
            className="text-sm font-semibold text-[#0f6e6a] hover:underline"
          >
            View All
          </Link>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full whitespace-nowrap text-left text-sm">

            <thead className="bg-[#f5f7f8] text-xs text-slate-500">

              <tr>
                <th className="px-6 py-4">Order ID</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Rental Date</th>
                <th className="px-6 py-4">Total Fee</th>
                <th className="px-6 py-4">Status</th>
              </tr>

            </thead>

            <tbody>

              {isLoading || error ? (
                <tr>

                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-slate-400"
                  >
                    {error
                      ? "Unable to load recent orders."
                      : "Loading recent orders..."}
                  </td>

                </tr>
              ) : stats?.recentRentalOrders?.length ? (
                stats.recentRentalOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {order._id}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {order.userName || "Unknown customer"}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {order.rentalDate ? new Date(order.rentalDate).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">
  {typeof order.totalFee === "number"
    ? new Intl.NumberFormat("en-LK", {
        style: "currency",
        currency: "LKR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(order.totalFee / 100)
    : "—"}
</td>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {order.status ?? "active"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>

                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-slate-400"
                  >
                    No recent rental orders.
                  </td>

                </tr>
              )}

            </tbody>

          </table>

        </div>

      </section>

    </div>
  );
}


import { useEffect, useMemo, useState } from "react";

import {
  Users,
  ShieldCheck,
  UserX,
  UserRound,
  UserPlus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  Trash2,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { Link } from "react-router-dom";
import { toast } from "sonner";

import { administratorApi } from "../../api/administrator.api";
import { useAdmin } from "../../hooks/useAdmin";

import AdministratorForm from "../../components/administrators/AdministratorForm";

import AdministratorDetailsModal from "../../components/administrators/AdministratorDetailsModal";

import DeleteAdministratorModal from "../../components/administrators/DeleteAdministratorModal";

import {
  getAdministratorRoleLabel,
} from "../../types/administrator.types";

import type {
  Administrator,
} from "../../types/administrator.types";

function formatDate(value?: string | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdministratorsPage() {
  const { admin: currentAdmin } = useAdmin();

  const [administrators, setAdministrators] =
    useState<Administrator[]>([]);

  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);

  const [editingAdmin, setEditingAdmin] =
    useState<Administrator | null>(null);

  const [viewingAdmin, setViewingAdmin] =
    useState<Administrator | null>(null);

  const [deletingAdmin, setDeletingAdmin] =
    useState<Administrator | null>(null);

  // Load administrators from backend
  useEffect(() => {
    const controller = new AbortController();

    async function loadAdministrators() {
      setIsLoading(true);
      setError("");

      try {
        const result = await administratorApi.getAll(
          undefined,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setAdministrators(result.administrators);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load administrators.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    const timer = window.setTimeout(() => {
      void loadAdministrators();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [refreshKey]);

  // Administrator statistics
  const stats = useMemo(() => {
    const active = administrators.filter(
      (administrator) => administrator.isActive,
    ).length;

    return {
      total: administrators.length,
      active,
      inactive: administrators.length - active,
    };
  }, [administrators]);

  // Search administrators
  const filteredAdministrators = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return administrators;

    return administrators.filter(
      (administrator) =>
        administrator.name.toLowerCase().includes(query) ||
        administrator.email.toLowerCase().includes(query),
    );
  }, [administrators, search]);

  const statistics = [
    {
      title: "Total Administrators",
      value: stats.total,
      icon: Users,
      color: "bg-[#eaf2f2] text-[#0f6e6a]",
      description: "All registered administrators",
    },
    {
      title: "Active Administrators",
      value: stats.active,
      icon: ShieldCheck,
      color: "bg-emerald-50 text-emerald-600",
      description: "Accounts with active access",
    },
    {
      title: "Inactive Administrators",
      value: stats.inactive,
      icon: UserX,
      color: "bg-amber-50 text-amber-600",
      description: "Disabled administrator accounts",
    },
  ];

  function refreshAdministrators() {
    setRefreshKey((previous) => previous + 1);
  }

  function handleCreateSuccess() {
    setShowAddForm(false);
    toast.success("Administrator created successfully.");
    refreshAdministrators();
  }

  function handleUpdateSuccess() {
    setEditingAdmin(null);
    toast.success("Administrator updated successfully.");
    refreshAdministrators();
  }

  function handleDeleteSuccess() {
    setDeletingAdmin(null);
    toast.success("Administrator deleted successfully.");
    refreshAdministrators();
  }

  return (
    <main className="mx-auto max-w-[1600px] space-y-7">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0e4b53] sm:text-3xl">
            Administrators
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage administrator accounts, roles and permissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={refreshAdministrators}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={isLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#0e4b53]"
          >
            <UserPlus size={18} />
            Add Administrator
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 md:grid-cols-3">
        {statistics.map(({ title, value, icon: Icon, color, description }) => (
          <article
            key={title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  {title}
                </p>

                <p className="mt-3 text-3xl font-bold text-[#0e4b53]">
                  {isLoading || error ? "—" : value}
                </p>
              </div>

              <div className={`rounded-xl p-3 ${color}`}>
                <Icon size={23} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">
              {description}
            </p>
          </article>
        ))}
      </div>

      {/* Administrators table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#0e4b53]">
              Registered Administrators
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              View and manage authorized administrator accounts.
            </p>
          </div>

          <div className="relative w-full lg:max-w-sm">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              aria-label="Search administrators"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-[#0f6e6a] focus:ring-2 focus:ring-[#0f6e6a]/10"
            />
          </div>
        </div>

        {/* Error state */}
        {error ? (
          <div className="m-5 flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={20} className="shrink-0" />

            <div>
              <p className="font-semibold">
                Unable to load administrators
              </p>

              <p className="mt-1">{error}</p>

              <button
                type="button"
                onClick={refreshAdministrators}
                className="mt-3 font-semibold underline"
              >
                Try Again
              </button>
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 border-t border-slate-100">
            <LoaderCircle
              size={30}
              className="animate-spin text-[#0f6e6a]"
            />

            <p className="text-sm text-slate-500">
              Loading administrators...
            </p>
          </div>
        ) : filteredAdministrators.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center border-t border-slate-100 p-6 text-center">
            <div className="rounded-full bg-[#eaf2f2] p-4 text-[#0f6e6a]">
              <Users size={30} />
            </div>

            <h3 className="mt-4 font-semibold text-slate-700">
              No administrators found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {search
                ? "Try searching using a different name or email."
                : "Create an administrator to get started."}
            </p>
          </div>
        ) : (
          <>
            {/* Scrollable table — maximum height 400px */}
            <div className="max-h-[400px] overflow-auto overscroll-contain border-t border-slate-100">
              <table className="w-full min-w-[1000px] text-left text-sm">
                <thead className="sticky top-0 z-10 bg-[#f5f7f8] text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-4">
                      Administrator
                    </th>

                    <th className="px-5 py-4">
                      Email Address
                    </th>

                    <th className="px-5 py-4">
                      Role
                    </th>

                    <th className="px-5 py-4">
                      Status
                    </th>

                    <th className="px-5 py-4">
                      Joined Date
                    </th>

                    <th className="px-5 py-4 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredAdministrators.map((administrator) => {
                    const isSelf =
                      administrator._id === currentAdmin?._id;

                    return (
                      <tr
                        key={administrator._id}
                        className="transition hover:bg-slate-50"
                      >
                        {/* Administrator name */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eaf2f2] text-[#0f6e6a]">
                              <UserRound size={20} />
                            </div>

                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-slate-800">
                                  {administrator.name}
                                </p>

                                {isSelf && (
                                  <span className="rounded-full bg-[#eaf2f2] px-2 py-0.5 text-[10px] font-medium text-[#0f6e6a]">
                                    You
                                  </span>
                                )}
                              </div>

                              <p className="mt-1 font-mono text-xs text-slate-400">
                                #{administrator._id.slice(-8)}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Email */}
                        <td className="px-5 py-4 text-slate-600">
                          {administrator.email}
                        </td>

                        {/* Role */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                              administrator.role === "SUPER_ADMIN"
                                ? "bg-violet-50 text-violet-700"
                                : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            {getAdministratorRoleLabel(administrator.role)}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                              administrator.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                administrator.isActive
                                  ? "bg-emerald-500"
                                  : "bg-slate-400"
                              }`}
                            />

                            {administrator.isActive
                              ? "Active"
                              : "Inactive"}
                          </span>
                        </td>

                        {/* Joined date */}
                        <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                          {formatDate(administrator.createdAt)}
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              title="View administrator"
                              aria-label={`View ${administrator.name}`}
                              onClick={() => setViewingAdmin(administrator)}
                              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-[#0f6e6a] hover:bg-[#eaf2f2] hover:text-[#0f6e6a]"
                            >
                              <Eye size={17} />
                            </button>

                            {isSelf ? (
                              <Link
                                to="/settings"
                                title="Edit your account in Settings"
                                aria-label="Edit your account"
                                className="rounded-lg border border-slate-200 p-2 text-[#0f6e6a] hover:bg-[#eaf2f2]"
                              >
                                <Pencil size={17} />
                              </Link>
                            ) : (
                              <button
                                type="button"
                                title="Edit administrator"
                                aria-label={`Edit ${administrator.name}`}
                                onClick={() => setEditingAdmin(administrator)}
                                className="rounded-lg border border-slate-200 p-2 text-[#0f6e6a] hover:bg-[#eaf2f2]"
                              >
                                <Pencil size={17} />
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isSelf}
                              title={
                                isSelf
                                  ? "You cannot delete your own account"
                                  : "Delete administrator"
                              }
                              aria-label={`Delete ${administrator.name}`}
                              onClick={() => setDeletingAdmin(administrator)}
                              className="rounded-lg border border-red-100 p-2 text-red-500 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-100 disabled:text-slate-300"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Table footer */}
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-500">
                Showing {filteredAdministrators.length} of{" "}
                {administrators.length} administrators
              </p>

              <span className="text-xs text-slate-400">
                Administrator Management
              </span>
            </div>
          </>
        )}
      </section>

      {/* Add administrator modal */}
      {showAddForm && (
        <AdministratorForm
          onClose={() => setShowAddForm(false)}
          onSuccess={handleCreateSuccess}
        />
      )}

      {/* Edit administrator modal */}
      {editingAdmin && (
        <AdministratorForm
          administrator={editingAdmin}
          currentAdminId={currentAdmin?._id}
          onClose={() => setEditingAdmin(null)}
          onSuccess={handleUpdateSuccess}
        />
      )}

      {/* View administrator modal */}
      {viewingAdmin && (
        <AdministratorDetailsModal
          administrator={viewingAdmin}
          onClose={() => setViewingAdmin(null)}
        />
      )}

      {/* Delete administrator modal */}
      {deletingAdmin && (
        <DeleteAdministratorModal
          administrator={deletingAdmin}
          onClose={() => setDeletingAdmin(null)}
          onSuccess={handleDeleteSuccess}
        />
      )}
    </main>
  );
}

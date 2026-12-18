
import {
  X,
  UserRound,
  Mail,
  ShieldCheck,
  CalendarDays,
  Clock,
} from "lucide-react";

import {
  getAdministratorRoleLabel,
} from "../../types/administrator.types";

import type {
  Administrator,
} from "../../types/administrator.types";

interface AdministratorDetailsModalProps {
  administrator: Administrator;
  onClose: () => void;
}

function formatDate(value?: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function AdministratorDetailsModal({
  administrator,
  onClose,
}: AdministratorDetailsModalProps) {
  const details = [
    {
      label: "Email Address",
      value: administrator.email,
      icon: Mail,
    },
    {
      label: "Administrator Role",
      value: getAdministratorRoleLabel(administrator.role),
      icon: ShieldCheck,
    },
    {
      label: "Joined Date",
      value: formatDate(administrator.createdAt),
      icon: CalendarDays,
    },
    {
      label: "Last Login",
      value: administrator.lastLoginAt
        ? formatDate(administrator.lastLoginAt)
        : "Not recorded",
      icon: Clock,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="administrator-details-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <h2
            id="administrator-details-title"
            className="text-lg font-bold text-[#0e4b53]"
          >
            Administrator Details
          </h2>

          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-col items-center rounded-2xl bg-[#f5f7f8] p-6">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#e0eeee] text-[#0f6e6a]">
              <UserRound size={36} />
            </div>

            <h3 className="mt-4 text-xl font-bold text-[#0e4b53]">
              {administrator.name}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {administrator.email}
            </p>

            <span
              className={`mt-3 rounded-full px-3 py-1 text-xs font-semibold ${
                administrator.isActive
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {administrator.isActive ? "Active Account" : "Inactive Account"}
            </span>
          </div>

          <div className="space-y-4">
            {details.map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="flex items-center gap-4 rounded-xl border border-slate-100 p-4"
              >
                <div className="rounded-lg bg-[#eaf2f2] p-3 text-[#0f6e6a]">
                  <Icon size={18} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    {label}
                  </p>

                  <p className="mt-1 break-all text-sm font-semibold text-slate-700">
                    {value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">
              Administrator ID
            </p>

            <p className="mt-1 break-all font-mono text-xs text-slate-600">
              {administrator._id}
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#0f6e6a] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0e4b53]"
          >
            Close
          </button>
        </div>
      </section>
    </div>
  );
}


import { useState } from "react";
import type { FormEvent } from "react";

import {
  X,
  UserPlus,
  Pencil,
  Eye,
  EyeOff,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { administratorApi } from "../../api/administrator.api";

import type {
  Administrator,
  AdministratorRole,
  UpdateAdministratorInput,
} from "../../types/administrator.types";

interface AdministratorFormProps {
  administrator?: Administrator;
  currentAdminId?: string;
  onClose: () => void;
  onSuccess: () => void;
}

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#0f6e6a] focus:ring-2 focus:ring-[#0f6e6a]/10 disabled:bg-slate-100";

export default function AdministratorForm({
  administrator,
  currentAdminId,
  onClose,
  onSuccess,
}: AdministratorFormProps) {
  const isEditing = Boolean(administrator);

  const isSelf =
    administrator?._id === currentAdminId &&
    Boolean(administrator);

  const [name, setName] = useState(
    administrator?.name ?? "",
  );

  const [email, setEmail] = useState(
    administrator?.email ?? "",
  );

  const [role, setRole] = useState<AdministratorRole>(
    administrator?.role ?? "ADMIN",
  );

  const [isActive, setIsActive] = useState(
    administrator?.isActive ?? true,
  );

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isSaving) return;

    setError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setError("Name must contain between 2 and 100 characters.");
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
      cleanEmail.length > 254
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!isEditing || password || confirmPassword) {
      if (password.length < 8) {
        setError("Password must contain at least 8 characters.");
        return;
      }

      if (new TextEncoder().encode(password).length > 72) {
        setError("Password must not exceed 72 bytes.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setIsSaving(true);

    try {
      if (administrator) {
        const data: UpdateAdministratorInput = {
          name: cleanName,
          email: cleanEmail,
        };

        if (!isSelf) {
          data.role = role;
          data.isActive = isActive;

          if (password) {
            data.password = password;
          }
        }

        await administratorApi.update(
          administrator._id,
          data,
        );
      } else {
        await administratorApi.create({
          name: cleanName,
          email: cleanEmail,
          password,
          role,
          isActive,
        });
      }

      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save administrator.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="administrator-form-title"
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#eaf2f2] p-3 text-[#0f6e6a]">
              {isEditing ? (
                <Pencil size={22} />
              ) : (
                <UserPlus size={22} />
              )}
            </div>

            <div>
              <h2
                id="administrator-form-title"
                className="text-lg font-bold text-[#0e4b53]"
              >
                {isEditing
                  ? "Edit Administrator"
                  : "Add Administrator"}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {isEditing
                  ? "Update administrator account information."
                  : "Create a new administrator account."}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="space-y-5 overflow-y-auto p-6">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="admin-name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Full Name
              </label>

              <input
                id="admin-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter full name"
                className={inputClass}
                maxLength={100}
                disabled={isSaving}
                required
              />
            </div>

            <div>
              <label
                htmlFor="admin-email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Email Address
              </label>

              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
                className={inputClass}
                maxLength={254}
                disabled={isSaving}
                required
              />
            </div>

            <div>
              <label
                htmlFor="admin-role"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Administrator Role
              </label>

              <select
                id="admin-role"
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as AdministratorRole)
                }
                disabled={isSelf || isSaving}
                className={inputClass}
              >
                <option value="ADMIN">Administrator</option>
                <option value="SUPER_ADMIN">Super Admin</option>
              </select>

              <p className="mt-2 text-xs text-slate-400">
                Super Admins can manage other administrator accounts.
              </p>
            </div>

            {!isSelf && (
              <>
                <div>
                  <label
                    htmlFor="admin-password"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    {isEditing ? "New Password (Optional)" : "Password"}
                  </label>

                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        isEditing
                          ? "Leave blank to keep current password"
                          : "Enter password"
                      }
                      autoComplete="new-password"
                      className={`${inputClass} pr-12`}
                      disabled={isSaving}
                      required={!isEditing}
                    />

                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-slate-400">
                    Minimum 8 characters.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="admin-confirm-password"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Confirm Password
                  </label>

                  <input
                    id="admin-confirm-password"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    autoComplete="new-password"
                    className={inputClass}
                    disabled={isSaving}
                    required={!isEditing || Boolean(password)}
                  />
                </div>
              </>
            )}

            <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
              <div>
                <span className="text-sm font-semibold text-slate-700">
                  Active Account
                </span>

                <p className="mt-1 text-xs text-slate-500">
                  Allow this administrator to sign in.
                </p>
              </div>

              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                disabled={isSelf || isSaving}
                className="h-5 w-5 accent-[#0f6e6a]"
              />
            </label>

            {isSelf && (
              <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
                Use Account Settings to change your own password.
                You cannot change your own role or deactivate your account.
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 rounded-lg bg-[#0f6e6a] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0e4b53] disabled:opacity-50"
            >
              {isSaving && (
                <LoaderCircle size={16} className="animate-spin" />
              )}

              {isSaving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Administrator"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

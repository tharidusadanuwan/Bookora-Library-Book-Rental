
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  UserRound,
  ShieldCheck,
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  Save,
  LoaderCircle,
  AlertCircle,
  CheckCircle,
  Info,
  RefreshCw,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { settingsApi } from "../../api/settings.api";
import { adminSession } from "../../api/auth.session";
import { useAdmin } from "../../hooks/useAdmin";

import type { Admin } from "../../types/auth.types";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#0f6e6a] focus:ring-2 focus:ring-[#0f6e6a]/10 disabled:bg-slate-50 disabled:text-slate-500";

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  autoComplete: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

// Reusable password input with show/hide functionality
function PasswordField({
  id,
  label,
  value,
  placeholder,
  autoComplete,
  disabled,
  onChange,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          className={`${inputClass} pr-12`}
          required
        />

        <button
          type="button"
          aria-label={
            visible ? `Hide ${label}` : `Show ${label}`
          }
          onClick={() => setVisible((previous) => !previous)}
          disabled={disabled}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-[#0f6e6a]"
        >
          {visible ? (
            <EyeOff size={18} />
          ) : (
            <Eye size={18} />
          )}
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { updateAdmin } = useAdmin();

  const [profile, setProfile] = useState<Admin | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] = useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [isLoading, setIsLoading] = useState(true);

  const [isSavingProfile, setIsSavingProfile] =
    useState(false);

  const [isChangingPassword, setIsChangingPassword] =
    useState(false);

  const [loadError, setLoadError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const isBusy =
    isSavingProfile || isChangingPassword;

  // Load authenticated administrator profile
  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      setIsLoading(true);
      setLoadError("");

      try {
        const data = await settingsApi.getProfile(
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setProfile(data);
        setName(data.name);
        setEmail(data.email);
      } catch (error) {
        if (controller.signal.aborted) return;

        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load account information.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    const timer = window.setTimeout(() => {
      void loadProfile();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [refreshKey]);

  const hasProfileChanges =
    profile !== null &&
    (
      name.trim() !== profile.name ||
      email.trim().toLowerCase() !== profile.email
    );

  const roleLabel =
    profile?.role === "SUPER_ADMIN"
      ? "Super Admin"
      : "Administrator";

  // Save personal information
  async function handleProfileSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!profile || isBusy) return;

    setProfileError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (
      cleanName.length < 2 ||
      cleanName.length > 100
    ) {
      setProfileError(
        "Name must contain between 2 and 100 characters.",
      );

      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
      cleanEmail.length > 254
    ) {
      setProfileError(
        "Please enter a valid email address.",
      );

      return;
    }

    if (!hasProfileChanges) {
      toast.info("No changes to save.");
      return;
    }

    setIsSavingProfile(true);

    try {
      const result = await settingsApi.updateProfile({
        name: cleanName,
        email: cleanEmail,
      });

      const updatedProfile = {
        ...profile,
        ...result.user,
      };

      setProfile(updatedProfile);
      setName(updatedProfile.name);
      setEmail(updatedProfile.email);

      // Update administrator information across the application
      updateAdmin(result.user);

      toast.success("Profile updated successfully.");
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : "Unable to update profile.",
      );

      if (!adminSession.getToken()) {
        navigate("/login", { replace: true });
      }
    } finally {
      setIsSavingProfile(false);
    }
  }

  // Reset unsaved personal information
  function handleResetProfile() {
    if (!profile) return;

    setName(profile.name);
    setEmail(profile.email);
    setProfileError("");
  }

  // Change administrator password
  async function handlePasswordSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isBusy) return;

    setPasswordError("");

    if (!currentPassword) {
      setPasswordError(
        "Please enter your current password.",
      );

      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(
        "New password must contain at least 8 characters.",
      );

      return;
    }

    if (
      new TextEncoder().encode(newPassword).length > 72
    ) {
      setPasswordError(
        "New password must not exceed 72 bytes.",
      );

      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError(
        "New password must be different from your current password.",
      );

      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(
        "New password and confirmation do not match.",
      );

      return;
    }

    setIsChangingPassword(true);

    try {
      await settingsApi.changePassword({
        currentPassword,
        newPassword,
      });

      // Clear password fields
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // Clear invalidated administrator session
      adminSession.clear();

      window.dispatchEvent(
        new Event("bookora:admin-unauthorized"),
      );

      toast.success(
        "Password changed successfully. Please sign in again.",
      );

      navigate("/login", {
        replace: true,
      });
    } catch (error) {
      setPasswordError(
        error instanceof Error
          ? error.message
          : "Unable to change password.",
      );

      if (!adminSession.getToken()) {
        navigate("/login", { replace: true });
      }
    } finally {
      setIsChangingPassword(false);
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex min-h-[450px] flex-col items-center justify-center gap-4">
        <LoaderCircle
          size={36}
          className="animate-spin text-[#0f6e6a]"
        />

        <p className="text-sm text-slate-500">
          Loading account settings...
        </p>
      </div>
    );
  }

  // Error state
  if (loadError || !profile) {
    return (
      <div className="mx-auto max-w-[1600px] space-y-6">
        <h1 className="text-3xl font-bold text-[#0e4b53]">
          Account Settings
        </h1>

        <div className="rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <AlertCircle
            size={36}
            className="mx-auto text-red-500"
          />

          <h2 className="mt-4 font-bold text-slate-800">
            Unable to load account settings
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {loadError || "Administrator profile not found."}
          </p>

          <button
            type="button"
            onClick={() => {
              if (!adminSession.getToken()) {
                navigate("/login", { replace: true });
                return;
              }

              setRefreshKey((previous) => previous + 1);
            }}
            className="mx-auto mt-5 flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-medium text-white hover:bg-[#0e4b53]"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-7">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0e4b53] sm:text-3xl">
          Account Settings
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Manage your personal information and account security.
        </p>
      </div>

      {/* Account overview */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-28 overflow-hidden bg-gradient-to-r from-[#0e4b53] to-[#0f6e6a]">
          <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />

          <div className="absolute right-32 top-8 h-40 w-40 rounded-full border-[25px] border-white/5" />
        </div>

        <div className="relative px-6 pb-6 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="-mt-12 flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#eaf2f2] text-[#0f6e6a] shadow-sm">
                <UserRound size={42} />
              </div>

              <div className="pb-1">
                <h2 className="text-xl font-bold text-[#0e4b53]">
                  {profile.name}
                </h2>

                <p className="mt-1 break-all text-sm text-slate-500">
                  {profile.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#eaf2f2] px-3 py-1.5 text-xs font-semibold text-[#0f6e6a]">
                <ShieldCheck size={15} />
                {roleLabel}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Active Account
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Settings sections */}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {/* Personal information */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-4 border-b border-slate-100 p-6">
            <div className="rounded-xl bg-[#eaf2f2] p-3 text-[#0f6e6a]">
              <UserRound size={24} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-[#0e4b53]">
                Personal Information
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Update your name and email address.
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit}>
            <div className="space-y-5 p-6">
              {profileError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                >
                  <AlertCircle
                    size={18}
                    className="shrink-0"
                  />

                  {profileError}
                </div>
              )}

              {/* Full name */}
              <div>
                <label
                  htmlFor="settings-name"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Full Name
                </label>

                <div className="relative">
                  <UserRound
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="settings-name"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    placeholder="Enter your full name"
                    autoComplete="name"
                    maxLength={100}
                    disabled={isBusy}
                    className={`${inputClass} pl-11`}
                    required
                  />
                </div>
              </div>

              {/* Email address */}
              <div>
                <label
                  htmlFor="settings-email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="settings-email"
                    type="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    placeholder="Enter your email address"
                    autoComplete="email"
                    maxLength={254}
                    disabled={isBusy}
                    className={`${inputClass} pl-11`}
                    required
                  />
                </div>

                <p className="mt-2 text-xs text-slate-400">
                  This email address is used to sign in to the admin portal.
                </p>
              </div>

              {/* Administrator role — read only */}
              <div>
                <label
                  htmlFor="settings-role"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Administrator Role
                </label>

                <div className="relative">
                  <ShieldCheck
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="settings-role"
                    value={roleLabel}
                    readOnly
                    className={`${inputClass} bg-slate-50 pl-11 pr-12`}
                  />

                  <LockKeyhole
                    size={17}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>

                <p className="mt-2 text-xs text-slate-400">
                  Your administrator role cannot be changed here.
                </p>
              </div>

              {/* Account ID */}
              <div className="rounded-xl border border-slate-100 bg-[#f5f7f8] p-4">
                <p className="text-xs font-medium text-slate-500">
                  Administrator ID
                </p>

                <p className="mt-2 break-all font-mono text-xs text-slate-600">
                  {profile._id}
                </p>
              </div>
            </div>

            {/* Profile footer */}
            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={handleResetProfile}
                disabled={!hasProfileChanges || isBusy}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Reset
              </button>

              <button
                type="submit"
                disabled={!hasProfileChanges || isBusy}
                className="flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#0e4b53] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSavingProfile ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={17} />
                )}

                {isSavingProfile
                  ? "Saving..."
                  : "Save Changes"}
              </button>
            </div>
          </form>
        </section>

        {/* Change password */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-4 border-b border-slate-100 p-6">
            <div className="rounded-xl bg-[#eaf2f2] p-3 text-[#0f6e6a]">
              <LockKeyhole size={24} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-[#0e4b53]">
                Change Password
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Keep your administrator account secure.
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit}>
            <div className="space-y-5 p-6">
              {passwordError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                >
                  <AlertCircle
                    size={18}
                    className="shrink-0"
                  />

                  {passwordError}
                </div>
              )}

              <PasswordField
                id="current-password"
                label="Current Password"
                value={currentPassword}
                placeholder="Enter your current password"
                autoComplete="current-password"
                disabled={isBusy}
                onChange={setCurrentPassword}
              />

              <PasswordField
                id="new-password"
                label="New Password"
                value={newPassword}
                placeholder="Enter your new password"
                autoComplete="new-password"
                disabled={isBusy}
                onChange={setNewPassword}
              />

              <PasswordField
                id="confirm-new-password"
                label="Confirm New Password"
                value={confirmPassword}
                placeholder="Confirm your new password"
                autoComplete="new-password"
                disabled={isBusy}
                onChange={setConfirmPassword}
              />

              {/* Password requirements */}
              <div className="space-y-3 rounded-xl bg-[#f5f7f8] p-4">
                <p className="text-xs font-semibold text-slate-600">
                  Password Requirements
                </p>

                {[
                  {
                    label: "At least 8 characters",
                    valid: newPassword.length >= 8,
                  },
                  {
                    label: "Maximum 72 bytes",
                    valid:
                      newPassword.length > 0 &&
                      new TextEncoder().encode(newPassword).length <= 72,
                  },
                  {
                    label: "Different from current password",
                    valid:
                      newPassword.length > 0 &&
                      currentPassword.length > 0 &&
                      newPassword !== currentPassword,
                  },
                  {
                    label: "Passwords match",
                    valid:
                      newPassword.length > 0 &&
                      newPassword === confirmPassword,
                  },
                ].map((requirement) => (
                  <div
                    key={requirement.label}
                    className={`flex items-center gap-2 text-xs ${
                      requirement.valid
                        ? "text-emerald-600"
                        : "text-slate-400"
                    }`}
                  >
                    <CheckCircle size={15} />

                    {requirement.label}
                  </div>
                ))}
              </div>

              {/* Session security notice */}
              <div className="flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50 p-4">
                <Info
                  size={19}
                  className="shrink-0 text-amber-600"
                />

                <div>
                  <p className="text-xs font-semibold text-amber-800">
                    Session Security
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-amber-700">
                    Changing your password will invalidate existing
                    sessions. You will need to sign in again using
                    your new password.
                  </p>
                </div>
              </div>
            </div>

            {/* Password footer */}
            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                  setPasswordError("");
                }}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Clear
              </button>

              <button
                type="submit"
                disabled={
                  isBusy ||
                  !currentPassword ||
                  !newPassword ||
                  !confirmPassword
                }
                className="flex items-center gap-2 rounded-xl bg-[#0f6e6a] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#0e4b53] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isChangingPassword ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <LockKeyhole size={17} />
                )}

                {isChangingPassword
                  ? "Updating..."
                  : "Update Password"}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Account security information */}
      <section className="flex items-start gap-4 rounded-2xl border border-[#c4d7d1] bg-[#eaf2f2] p-5">
        <div className="rounded-xl bg-white p-3 text-[#0f6e6a]">
          <ShieldCheck size={25} />
        </div>

        <div>
          <h3 className="font-semibold text-[#0e4b53]">
            Your Account Security
          </h3>

          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Your password is securely hashed. Never share your
            administrator credentials with anyone. Use a strong,
            unique password to protect your Bookora administrator
            account.
          </p>
        </div>
      </section>
    </div>
  );
}

import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import {
  UserRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  CalendarDays,
} from "lucide-react";

import { authSession } from "../../api/auth.session";
import { profileApi } from "../../api/profile.api";

import { Container } from "../../components/common/Container";

export const ProfilePage = () => {
  const customer = authSession.getUser();

  // Personal Info Form - initialize directly from customer data
  const [name, setName] = useState(customer?.name ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  // Password Form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (profileLoading) return;

    setProfileError("");
    setProfileSuccess("");

    if (!name.trim() || !email.trim()) {
      setProfileError("Please fill in all fields.");
      return;
    }

    try {
      setProfileLoading(true);

      const response = await profileApi.updateProfile({
        name: name.trim(),
        email: email.trim().toLowerCase(),
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to update profile.");
      }

      // Update local session
      authSession.save(
        authSession.getToken()!,
        response.data.user,
      );

      setProfileSuccess("Profile updated successfully.");
    } catch (err) {
      setProfileError(
        err instanceof Error
          ? err.message
          : "Failed to update profile. Please try again.",
      );
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (passwordLoading) return;

    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError("New password must be different from current password.");
      return;
    }

    try {
      setPasswordLoading(true);

      await profileApi.changePassword({
        currentPassword,
        newPassword,
      });

      setPasswordSuccess(
        "Password changed successfully. You will be signed out.",
      );

      // Clear password fields
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // Sign out after a short delay
      setTimeout(() => {
        authSession.clear();
        window.location.href = "/";
      }, 2000);
    } catch (err) {
      setPasswordError(
        err instanceof Error
          ? err.message
          : "Failed to change password. Please try again.",
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const inputClass = `
    h-12 w-full rounded-lg
    border border-[#c4d7d1]
    bg-[#f5f7f8] pl-12 pr-4
    text-sm text-[#0e4b53]
    outline-none
    focus:border-[#0f6e6a]
    focus:ring-2 focus:ring-[#0f6e6a]/10
    disabled:opacity-60
  `;

  const labelClass = "mb-2 block text-sm font-semibold text-[#0e4b53]";

  const iconClass = "absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0f6e6a]";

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
          My Profile
        </span>
      </nav>

      {/* Page Header */}
      <section className="mb-10 rounded-2xl bg-[#e8f1f1] px-6 py-8 sm:px-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#0e4b53]">My Profile</h1>
            <p className="mt-2 text-sm text-neutral-600">
              Manage your personal information and account security.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-[#0f6e6a] px-5 py-3 text-white">
            <UserRound className="h-8 w-8 shrink-0" />
            <div className="text-left">
              <p className="font-semibold">{customer?.name ?? "Customer"}</p>
              <p className="text-xs opacity-80">Customer Account</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        {/* Profile Overview */}
        <section className="rounded-2xl border border-[#c4d7d1] bg-white p-6 lg:col-span-2">
          <h2 className="mb-6 text-lg font-bold text-[#0e4b53] flex items-center gap-2">
            <UserRound className="h-5 w-5" />
            Profile Overview
          </h2>

          <div className="flex flex-col sm:flex-row gap-8">
            {/* Avatar */}
            <div className="flex-shrink-0 flex flex-col items-center sm:items-start">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#0f6e6a] text-white">
                <UserRound className="h-12 w-12" />
              </div>
              <p className="mt-4 text-sm font-semibold text-[#0e4b53]">
                {customer?.name ?? "Customer"}
              </p>
            </div>

            {/* Details */}
            <div className="flex-1 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-[#f5f7f8] p-5">
                <p className="text-xs text-neutral-500">Full Name</p>
                <p className="mt-1 break-words text-sm font-semibold text-[#0e4b53]">
                  {customer?.name ?? "—"}
                </p>
              </div>

              <div className="rounded-xl bg-[#f5f7f8] p-5">
                <p className="flex items-center gap-2 text-xs text-neutral-500">
                  <Mail className="h-4 w-4" />
                  Email Address
                </p>
                <p className="mt-1 break-all text-sm font-semibold text-[#0e4b53]">
                  {customer?.email ?? "—"}
                </p>
              </div>

              <div className="rounded-xl bg-[#f5f7f8] p-5">
                <p className="text-xs text-neutral-500">Member Since</p>
                <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                  {customer?.createdAt
                    ? formatDate(customer.createdAt)
                    : "—"}
                </p>
              </div>

              <div className="rounded-xl bg-[#f5f7f8] p-5">
                <p className="flex items-center gap-2 text-xs text-neutral-500">
                  <CalendarDays className="h-4 w-4" />
                  Last Updated
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0e4b53]">
                  {customer?.updatedAt
                    ? formatDate(customer.updatedAt)
                    : "—"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Personal Information Form */}
        <section className="rounded-2xl border border-[#c4d7d1] bg-white p-6">
          <h2 className="mb-6 text-lg font-bold text-[#0e4b53] flex items-center gap-2">
            <UserRound className="h-5 w-5" />
            Personal Information
          </h2>

          <form onSubmit={handleProfileSubmit} className="space-y-5">
            {profileError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{profileSuccess}</span>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label htmlFor="profile-name" className={labelClass}>
                Full Name
              </label>
              <div className="relative">
                <UserRound className={iconClass} />
                <input
                  id="profile-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  disabled={profileLoading}
                  required
                  className={inputClass}
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label htmlFor="profile-email" className={labelClass}>
                Email Address
              </label>
              <div className="relative">
                <Mail className={iconClass} />
                <input
                  id="profile-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={254}
                  disabled={profileLoading}
                  required
                  className={inputClass}
                />
              </div>
            </div>

            {/* Save Changes Button */}
            <button
              type="submit"
              disabled={profileLoading}
              className="
                flex h-12 w-full items-center
                justify-center gap-2 rounded-lg
                bg-[#0f6e6a] text-sm font-semibold
                text-white transition-colors
                hover:bg-[#0e4b53]
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >
              {profileLoading ? (
                <>
                  <LoaderCircle className="h-5 w-5 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </button>
          </form>
        </section>

        {/* Change Password Form */}
        <section className="rounded-2xl border border-[#c4d7d1] bg-white p-6">
          <h2 className="mb-6 text-lg font-bold text-[#0e4b53] flex items-center gap-2">
            <Lock className="h-5 w-5" />
            Change Password
          </h2>

          <form onSubmit={handlePasswordSubmit} className="space-y-5">
            {passwordError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            {/* Current Password */}
            <div>
              <label htmlFor="current-password" className={labelClass}>
                Current Password
              </label>
              <div className="relative">
                <Lock className={iconClass} />
                <input
                  id="current-password"
                  type={showCurrentPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  disabled={passwordLoading}
                  required
                  className={`${inputClass} !pr-12`}
                />
                <button
                  type="button"
                  aria-label={
                    showCurrentPassword
                      ? "Hide current password"
                      : "Show current password"
                  }
                  onClick={() =>
                    setShowCurrentPassword((v) => !v)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500"
                >
                  {showCurrentPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label htmlFor="new-password" className={labelClass}>
                New Password
              </label>
              <div className="relative">
                <Lock className={iconClass} />
                <input
                  id="new-password"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Enter new password (min 8 chars)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={passwordLoading}
                  required
                  className={`${inputClass} !pr-12`}
                />
                <button
                  type="button"
                  aria-label={
                    showNewPassword ? "Hide new password" : "Show new password"
                  }
                  onClick={() => setShowNewPassword((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label htmlFor="confirm-password" className={labelClass}>
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className={iconClass} />
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={passwordLoading}
                  required
                  className={`${inputClass} !pr-12`}
                />
                <button
                  type="button"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Update Password Button */}
            <button
              type="submit"
              disabled={passwordLoading}
              className="
                flex h-12 w-full items-center
                justify-center gap-2 rounded-lg
                bg-[#0f6e6a] text-sm font-semibold
                text-white transition-colors
                hover:bg-[#0e4b53]
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >
              {passwordLoading ? (
                <>
                  <LoaderCircle className="h-5 w-5 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Password"
              )}
            </button>
          </form>
        </section>
      </div>
    </Container>
  );
};
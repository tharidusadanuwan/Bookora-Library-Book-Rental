import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

import { z } from "zod";
import { toast } from "sonner";

import { adminAuthApi } from "../../api/auth.api";
import { adminSession } from "../../api/auth.session";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Please enter a valid email address."),

  password: z.string().min(1, "Password is required."),
});

interface FormErrors {
  email?: string;
  password?: string;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [isLoading, setIsLoading] =
    useState(false);

  const [errors, setErrors] =
    useState<FormErrors>({});

  const [serverError, setServerError] =
    useState("");

  // If an admin token already exists, verify the session and redirect.
  useEffect(() => {
    const token = adminSession.getToken();
    if (!token) return;

    let mounted = true;

    async function verifySession() {
      try {
        await adminAuthApi.me();
        if (mounted) {
          navigate("/dashboard", { replace: true });
        }
      } catch {
        // Session invalid — clear and stay on login page.
        adminSession.clear();
      }
    }

    void verifySession();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isLoading) return;

    setErrors({});
    setServerError("");

    const result = loginSchema.safeParse({
      email,
      password,
    });

    if (!result.success) {
      const fieldErrors: FormErrors = {};

      for (const issue of result.error.issues) {
        const field = issue.path[0];

        if (field === "email") {
          fieldErrors.email = issue.message;
        }

        if (field === "password") {
          fieldErrors.password = issue.message;
        }
      }

      setErrors(fieldErrors);
      return;
    }

    setIsLoading(true);

    try {
      const response = await adminAuthApi.login({
        email: result.data.email.toLowerCase(),
        password: result.data.password,
      });

      if (
        !response.success ||
        !response.data?.accessToken ||
        !response.data?.user
      ) {
        throw new Error(
          "Invalid authentication response.",
        );
      }

      const { user: admin, accessToken } = response.data;

      if (
        !admin.isActive ||
        !["ADMIN", "SUPER_ADMIN"].includes(admin.role)
      ) {
        throw new Error(
          "You are not authorized to access this portal.",
        );
      }

      adminSession.setToken(accessToken);

      toast.success(`Welcome back, ${admin.name}!`);

      setPassword("");

      navigate("/dashboard", { replace: true });

    } catch (error) {
      adminSession.clear();

      const message =
        error instanceof Error
          ? error.message
          : "Unable to sign in. Please try again.";

      setServerError(message);
      toast.error(message);

    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f7f8] lg:grid lg:grid-cols-2">

      {/* LEFT IMAGE PANEL */}
      <section className="relative hidden min-h-screen overflow-hidden bg-[#0e4b53] lg:flex lg:flex-col">

        {/* Background image */}
        <img
  src="/assets/log_register_img.jpg"
  alt=""
  className="absolute inset-0 h-full w-full object-cover"
/>

        {/* Dark teal overlay */}
        <div className="absolute inset-0 bg-linear-to-t from-[#082f35]/95 via-[#0e4b53]/45 to-[#082f35]/55" />

        {/* Branding */}
        <div className="relative z-10 flex items-center gap-3 p-10 xl:p-14">

          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-md">
            <BookOpen size={27} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Bookora
            </h1>

            <p className="text-[10px] font-medium tracking-[0.25em] text-white/70">
              ADMINISTRATION
            </p>
          </div>

        </div>

        {/* Image panel content */}
        <div className="relative z-10 mt-auto p-10 xl:p-14">

          <div className="mb-6 h-1 w-14 rounded-full bg-[#c4d7d1]" />

          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#c4d7d1]">
            Library Management System
          </p>

          <h2 className="max-w-xl text-4xl leading-tight font-bold tracking-tight text-white xl:text-5xl">
            Manage your library with confidence.
          </h2>

          <p className="mt-6 max-w-lg text-base leading-relaxed text-white/75">
            Manage books, categories, inventory and
            rental operations through one centralized
            administration platform.
          </p>

          <div className="mt-10 border-t border-white/20 pt-6">

            <div className="flex items-center gap-2 text-sm text-white/70">
              <ShieldCheck size={18} />

              Secure administration portal
            </div>

          </div>

        </div>

      </section>

      {/* RIGHT LOGIN PANEL */}
      <section className="relative flex min-h-screen flex-col bg-white">

        {/* Top navigation */}
        <header className="flex items-center justify-between px-6 py-6 sm:px-10 lg:justify-end">

          {/* Mobile branding */}
          <div className="flex items-center gap-2 lg:hidden">

            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0e4b53] text-white">
              <BookOpen size={22} />
            </div>

            <span className="text-xl font-bold text-[#0e4b53]">
              Bookora
            </span>

          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#dce8e5] bg-[#f0f7f5] px-4 py-2 text-xs font-semibold text-[#0f6e6a]">

            <ShieldCheck size={16} />

            Admin Portal

          </div>

        </header>

        {/* Form container */}
        <div className="flex flex-1 items-center justify-center px-6 py-12 sm:px-12">

          <div className="w-full max-w-105">

            {/* Login heading */}
            <div className="mb-9">

              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf2f2] text-[#0e4b53]">
                <LockKeyhole size={27} />
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-[#0e4b53] sm:text-4xl">
                Welcome back!
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-slate-500">
                Sign in to your administrator account
                to manage your Bookora library.
              </p>

            </div>

            {/* Server error */}
            {serverError && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0"
                />

                <span>{serverError}</span>
              </div>
            )}

            {/* Login form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-6"
            >

              {/* Email address */}
              <div>

                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Email address
                </label>

                <div className="relative">

                  <Mail
                    size={19}
                    className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="Enter your email address"
                    value={email}
                    disabled={isLoading}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={
                      errors.email
                        ? "email-error"
                        : undefined
                    }
                    onChange={(event) => {
                      setEmail(event.target.value);

                      setErrors((previous) => ({
                        ...previous,
                        email: undefined,
                      }));

                      setServerError("");
                    }}
                    className={`h-13 w-full rounded-xl border bg-white pr-4 pl-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:opacity-60 ${
                      errors.email
                        ? "border-red-400 focus:ring-red-100"
                        : "border-slate-200 focus:border-[#0f6e6a] focus:ring-[#0f6e6a]/10"
                    }`}
                  />

                </div>

                {errors.email && (
                  <p
                    id="email-error"
                    className="mt-2 text-xs text-red-600"
                  >
                    {errors.email}
                  </p>
                )}

              </div>

              {/* Password */}
              <div>

                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>

                <div className="relative">

                  <LockKeyhole
                    size={19}
                    className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="password"
                    name="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    disabled={isLoading}
                    aria-invalid={Boolean(
                      errors.password,
                    )}
                    aria-describedby={
                      errors.password
                        ? "password-error"
                        : undefined
                    }
                    onChange={(event) => {
                      setPassword(event.target.value);

                      setErrors((previous) => ({
                        ...previous,
                        password: undefined,
                      }));

                      setServerError("");
                    }}
                    className={`h-13 w-full rounded-xl border bg-white pr-12 pl-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:opacity-60 ${
                      errors.password
                        ? "border-red-400 focus:ring-red-100"
                        : "border-slate-200 focus:border-[#0f6e6a] focus:ring-[#0f6e6a]/10"
                    }`}
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    onClick={() =>
                      setShowPassword(
                        (previous) => !previous,
                      )
                    }
                    className="absolute top-1/2 right-4 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:text-[#0e4b53] focus-visible:outline-2 focus-visible:outline-[#0f6e6a]"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>

                </div>

                {errors.password && (
                  <p
                    id="password-error"
                    className="mt-2 text-xs text-red-600"
                  >
                    {errors.password}
                  </p>
                )}

              </div>

              {/* Sign in button */}
              <button
                type="submit"
                disabled={isLoading}
                className="flex h-13 w-full items-center justify-center gap-3 rounded-xl bg-[#0f6e6a] text-sm font-semibold text-white transition hover:bg-[#0e4b53] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6e6a] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <LoaderCircle
                      size={20}
                      className="animate-spin"
                    />

                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In

                    <ArrowRight size={19} />
                  </>
                )}
              </button>

            </form>

            {/* Security notice */}
            <div className="mt-8 flex items-start gap-3 rounded-xl border border-[#e0ebe8] bg-[#f5f9f8] p-4">

              <ShieldCheck
                size={21}
                className="mt-0.5 shrink-0 text-[#0f6e6a]"
              />

              <div>

                <p className="text-xs font-semibold text-[#0e4b53]">
                  Authorized access only
                </p>

                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  This portal is restricted to authorized
                  Bookora administrators. Contact your
                  system administrator if you require
                  access.
                </p>

              </div>

            </div>

          </div>

        </div>

        {/* Footer */}
        <footer className="px-6 py-6 text-center">

          <div className="mx-auto mb-5 max-w-105 border-t border-slate-100" />

          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} Bookora. All rights reserved.
          </p>

        </footer>

      </section>

    </main>
  );
}
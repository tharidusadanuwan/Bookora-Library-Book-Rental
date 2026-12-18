import { useState, type FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

import {
  BookOpen,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { AuthModal } from "../../components/auth/AuthModal";
import { authApi } from "../../api/auth.api";
import { authSession } from "../../api/auth.session";
import { cartStore } from "../../store/cart.store";

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Get the intended destination from state
  const from = (location.state as { from?: Location })?.from?.pathname ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await authApi.login({
        email: email.trim().toLowerCase(),
        password,
      });

      if (!response.success || !response.data.accessToken) {
        throw new Error(
          response.message || "Login failed.",
        );
      }

      // Save authenticated customer session
      authSession.save(
        response.data.accessToken,
        response.data.user,
      );

      // Migrate guest cart to user cart
      await cartStore.migrateGuestCart();

      // Redirect to intended page or home
      navigate(from, { replace: true });

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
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

  const labelClass =
    "mb-2 block text-sm font-semibold text-[#0e4b53]";

  const iconClass =
    "absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0f6e6a]";

  return (
    <AuthModal title="Sign in">
      <div className="w-full">

        {/* Logo */}
        <div className="mb-7 flex items-center gap-2">
          <BookOpen className="h-8 w-8 text-[#0f6e6a]" />

          <span className="text-2xl font-bold text-[#0e4b53]">
            Bookora
          </span>
        </div>

        {/* Heading */}
        <div className="mb-7">
          <h1 className="text-3xl font-bold text-[#0e4b53]">
            Welcome back!
          </h1>

          <p className="mt-2 text-sm text-neutral-500">
            Sign in to access your account and rentals.
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="
              mb-5 flex items-start gap-3
              rounded-lg border border-red-200
              bg-red-50 p-3 text-sm text-red-700
            "
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form
          className="space-y-5"
          onSubmit={handleLogin}
        >

          {/* Email */}
          <div>
            <label
              htmlFor="login-email"
              className={labelClass}
            >
              Email address
            </label>

            <div className="relative">
              <Mail className={iconClass} />

              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                maxLength={254}
                disabled={loading}
                required
                className={inputClass}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="login-password"
              className={labelClass}
            >
              Password
            </label>

            <div className="relative">
              <Lock className={iconClass} />

              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                disabled={loading}
                required
                className={`${inputClass} !pr-12`}
              />

              <button
                type="button"
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                onClick={() =>
                  setShowPassword((value) => !value)
                }
                className="
                  absolute right-4 top-1/2
                  -translate-y-1/2 text-neutral-500
                "
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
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
            {loading ? (
              <>
                <LoaderCircle className="h-5 w-5 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        {/* Register Link */}
        <p className="mt-7 text-center text-sm text-neutral-600">
          Don't have an account?{" "}

          <Link
            to="/?auth=register"
            replace
            className="font-semibold text-[#0f6e6a] hover:underline"
          >
            Register
          </Link>
        </p>
      </div>
    </AuthModal>
  );
};
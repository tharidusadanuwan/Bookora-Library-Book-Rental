import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LoaderCircle,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import { AuthModal } from "../../components/auth/AuthModal";
import { authApi } from "../../api/auth.api";

export const RegisterPage = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleRegister = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Password must not exceed 72 bytes.");
      return;
    }

    try {
      setLoading(true);

      const response = await authApi.register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      if (!response.success) {
        throw new Error(
          response.message || "Registration failed.",
        );
      }

      setSuccess(true);
      setName("");
      setEmail("");
      setPassword("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again.",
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
    <AuthModal title="Create an account">
      <div className="w-full">

        {/* Logo */}
        <div className="mb-6 flex items-center gap-2">
          <BookOpen className="h-8 w-8 text-[#0f6e6a]" />

          <span className="text-2xl font-bold text-[#0e4b53]">
            Bookora
          </span>
        </div>

        {success ? (
          /* Registration Success */
          <div
            role="status"
            className="py-10 text-center"
          >
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#c4d7d1]/50">
              <CheckCircle className="h-10 w-10 text-[#0f6e6a]" />
            </div>

            <h1 className="text-3xl font-bold text-[#0e4b53]">
              Account created!
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
              Your Bookora account has been created
              successfully. You can now sign in and
              start your reading journey.
            </p>

            <Link
              to="/?auth=login"
              replace
              className="
                mt-8 flex h-12 w-full items-center
                justify-center rounded-lg bg-[#0f6e6a]
                text-sm font-semibold text-white
                transition-colors hover:bg-[#0e4b53]
              "
            >
              Continue to Sign In
            </Link>
          </div>
        ) : (
          <>
            {/* Heading */}
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-[#0e4b53]">
                Create an account
              </h1>

              <p className="mt-2 text-sm text-neutral-500">
                Start your reading journey with Bookora.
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

            {/* Registration Form */}
            <form
              className="space-y-4"
              onSubmit={handleRegister}
            >

              {/* Full Name */}
              <div>
                <label
                  htmlFor="register-name"
                  className={labelClass}
                >
                  Full Name
                </label>

                <div className="relative">
                  <User className={iconClass} />

                  <input
                    id="register-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    maxLength={100}
                    disabled={loading}
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="register-email"
                  className={labelClass}
                >
                  Email address
                </label>

                <div className="relative">
                  <Mail className={iconClass} />

                  <input
                    id="register-email"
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
                  htmlFor="register-password"
                  className={labelClass}
                >
                  Password
                </label>

                <div className="relative">
                  <Lock className={iconClass} />

                  <input
                    id="register-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    minLength={8}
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

                <p className="mt-2 text-xs text-neutral-500">
                  Password must contain at least 8 characters.
                </p>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="
                  mt-2 flex h-12 w-full
                  items-center justify-center gap-2
                  rounded-lg bg-[#0f6e6a]
                  text-sm font-semibold text-white
                  transition-colors hover:bg-[#0e4b53]
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              >
                {loading ? (
                  <>
                    <LoaderCircle className="h-5 w-5 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  "Create Account"
                )}
              </button>
            </form>

            {/* Login Link */}
            <p className="mt-6 text-center text-sm text-neutral-600">
              Already have an account?{" "}

              <Link
                to="/?auth=login"
                replace
                className="font-semibold text-[#0f6e6a] hover:underline"
              >
                Sign In
              </Link>
            </p>
          </>
        )}
      </div>
    </AuthModal>
  );
};
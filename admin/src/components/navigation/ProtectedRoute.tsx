
import type { ReactNode } from "react";

import {
  Navigate,
  useLocation,
} from "react-router-dom";

import { LoaderCircle } from "lucide-react";

import { useAdmin } from "../../hooks/useAdmin";
import { adminSession } from "../../api/auth.session";

interface ProtectedRouteProps {
  children: ReactNode;
}

export default function ProtectedRoute({
  children,
}: ProtectedRouteProps) {
  const location = useLocation();

  const { admin, loading } = useAdmin();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f5f7f8]">
        <LoaderCircle
          size={36}
          className="animate-spin text-[#0f6e6a]"
        />

        <p className="text-sm font-medium text-slate-500">
          Verifying administrator session...
        </p>
      </div>
    );
  }

  if (
    !adminSession.hasToken() ||
    !admin ||
    !admin.isActive
  ) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (
    admin.role !== "ADMIN" &&
    admin.role !== "SUPER_ADMIN"
  ) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

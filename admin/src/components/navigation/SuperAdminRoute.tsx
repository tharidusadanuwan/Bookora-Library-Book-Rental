
import type { ReactNode } from "react";

import { Navigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";

import { useAdmin } from "../../hooks/useAdmin";

interface SuperAdminRouteProps {
  children: ReactNode;
}

export default function SuperAdminRoute({
  children,
}: SuperAdminRouteProps) {
  const {
    admin,
    loading,
    isSuperAdmin,
  } = useAdmin();

  if (loading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <LoaderCircle
          size={32}
          className="animate-spin text-[#0f6e6a]"
        />

        <p className="text-sm text-slate-500">
          Verifying permissions...
        </p>
      </div>
    );
  }

  if (!admin || !admin.isActive) {
    return <Navigate to="/login" replace />;
  }

  if (!isSuperAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

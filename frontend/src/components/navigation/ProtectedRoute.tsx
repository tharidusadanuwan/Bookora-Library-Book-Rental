import { Navigate, useLocation } from "react-router-dom";

import { authSession } from "../../api/auth.session";
import { LoaderCircle } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const location = useLocation();

  const token = authSession.getToken();
  const user = authSession.getUser();

  if (!token || !user) {
    // Store the intended location for redirect after login
    return (
      <Navigate
        to="/?auth=login"
        state={{ from: location }}
        replace
      />
    );
  }

  return <>{children}</>;
};

export const AuthLoadingRoute = () => {
  return (
    <div
      className="flex min-h-[400px] items-center justify-center"
      role="status"
      aria-label="Checking authentication"
    >
      <LoaderCircle className="h-10 w-10 animate-spin text-[#0f6e6a]" />
      <span className="sr-only">Loading...</span>
    </div>
  );
};
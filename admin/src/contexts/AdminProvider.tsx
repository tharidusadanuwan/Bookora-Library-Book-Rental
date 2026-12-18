
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { AdminContext } from "./AdminContext";
import { adminAuthApi } from "../api/auth.api";

import {
  adminSession,
  ADMIN_SESSION_EVENT,
} from "../api/auth.session";

import type { Admin } from "../types/auth.types";

export function AdminProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let controller: AbortController | null = null;

    async function loadAdmin() {
      controller?.abort();

      const currentController = new AbortController();
      controller = currentController;

      const token = adminSession.getToken();

      function isCurrentRequest() {
        return (
          mounted &&
          !currentController.signal.aborted &&
          adminSession.getToken() === token
        );
      }

      if (!token) {
        if (mounted) {
          setAdmin(null);
          setLoading(false);
        }

        return;
      }

      setLoading(true);
      setAdmin(null);

      try {
        const response = await adminAuthApi.me(
          currentController.signal,
        );

        if (!isCurrentRequest()) return;

        const user = response.data?.user;

        if (
          !response.success ||
          !user ||
          !user.isActive ||
          !["ADMIN", "SUPER_ADMIN"].includes(user.role)
        ) {
          adminSession.clear();
          setAdmin(null);
          return;
        }

        setAdmin(user);
      } catch {
        if (!isCurrentRequest()) return;

        setAdmin(null);
      } finally {
        if (isCurrentRequest()) {
          setLoading(false);
        }
      }
    }

    function onSessionChanged() {
      void loadAdmin();
    }

    function onUnauthorized() {
      if (!mounted) return;

      controller?.abort();
      setAdmin(null);
      setLoading(false);
    }

    window.addEventListener(
      ADMIN_SESSION_EVENT,
      onSessionChanged,
    );

    window.addEventListener(
      "bookora:admin-unauthorized",
      onUnauthorized,
    );

    const timer = window.setTimeout(() => {
      void loadAdmin();
    }, 0);

    return () => {
      mounted = false;

      window.clearTimeout(timer);
      controller?.abort();

      window.removeEventListener(
        ADMIN_SESSION_EVENT,
        onSessionChanged,
      );

      window.removeEventListener(
        "bookora:admin-unauthorized",
        onUnauthorized,
      );
    };
  }, []);

  // Update administrator information after profile changes
  function updateAdmin(data: Partial<Admin>) {
    setAdmin((previous) => {
      if (!previous) return null;

      return {
        ...previous,
        ...data,
      };
    });
  }

  const isSuperAdmin = admin?.role === "SUPER_ADMIN";

  return (
    <AdminContext.Provider
      value={{
        admin,
        loading,
        isSuperAdmin,
        updateAdmin,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

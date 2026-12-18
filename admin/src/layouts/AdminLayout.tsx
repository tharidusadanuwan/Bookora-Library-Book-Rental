import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import Sidebar from "../components/navigation/Sidebar";
import Navbar from "../components/navigation/Navbar";

import { adminSession } from "../api/auth.session";
import { useAdmin } from "../hooks/useAdmin";

export default function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] =
    useState(false);

  const navigate = useNavigate();

  const { admin } = useAdmin();

  const handleLogout = () => {
    adminSession.clear();

    toast.success("Signed out successfully.");

    navigate("/login", {
      replace: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#f5f7f8]">

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-h-screen flex-col lg:ml-64">

        <Navbar
          onMenuClick={() => setIsSidebarOpen(true)}
          onLogout={handleLogout}
          admin={admin}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4">

          <p className="text-center text-xs text-slate-400">
            © {new Date().getFullYear()} Bookora.
            (Pvt)  All rights reserved.
          </p>

        </footer>

      </div>

    </div>
  );
}
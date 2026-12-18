
import {
  Menu,
  ChevronDown,
  UserRound,
  ShieldCheck,
  LogOut,
  Settings,
  House,
  ExternalLink,
} from "lucide-react";

import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import type { Admin } from "../../types/auth.types";

interface NavbarProps {
  onMenuClick: () => void;
  onLogout: () => void;
  admin: Admin | null;
}

// Customer frontend URL
const CUSTOMER_FRONTEND_URL =
  import.meta.env.VITE_CUSTOMER_FRONTEND_URL ||
  "http://localhost:5173";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/books": "All Books",
  "/books/add": "Add Book",
  "/categories": "Categories",
  "/inventory": "Inventory",
  "/orders": "Rental Orders",
  "/customers": "Customers",
  "/administrators": "Administrators",
  "/settings": "Account Settings",
};

export default function Navbar({
  onMenuClick,
  onLogout,
  admin,
}: NavbarProps) {
  const location = useLocation();

  const [isProfileOpen, setIsProfileOpen] =
    useState(false);

  const pageTitle =
    pageTitles[location.pathname] ||
    (/^\/books\/[^/]+\/edit$/.test(location.pathname)
      ? "Edit Book"
      : "Management");

  return (
    <header className="sticky top-0 z-30 flex h-19 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">

      {/* Left section */}
      <div className="flex items-center gap-4">

        {/* Mobile navigation button */}
        <button
          type="button"
          aria-label="Open navigation"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-[#0e4b53] hover:bg-[#eaf2f2] lg:hidden"
        >
          <Menu size={24} />
        </button>

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm">

          <span className="hidden text-slate-400 sm:inline">
            Admin
          </span>

          <span className="hidden text-slate-300 sm:inline">
            /
          </span>

          <span className="font-semibold text-[#0e4b53]">
            {pageTitle}
          </span>

        </div>

      </div>

      {/* Right section */}
      <div className="flex items-center gap-2 sm:gap-4">

        {/* Customer Home Page button */}
        <a
          href={CUSTOMER_FRONTEND_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="Open customer website"
          aria-label="Open customer home page in a new tab"
          className="hidden items-center gap-2 rounded-xl border border-[#c4d7d1] px-3 py-2.5 text-sm font-medium text-[#0f6e6a] transition hover:border-[#0f6e6a] hover:bg-[#eaf2f2] sm:flex"
        >
          <House size={17} />

          <span>Home Page</span>

          <ExternalLink
            size={13}
            className="text-[#0f6e6a]/70"
          />
        </a>

        {/* Admin Portal indicator */}
        <div className="hidden items-center gap-2 rounded-full bg-[#eaf2f2] px-3 py-2 text-xs font-medium text-[#0f6e6a] md:flex">
          <ShieldCheck size={15} />

          Admin Portal
        </div>

        {/* Profile dropdown */}
        <div className="relative">

          {/* Profile button */}
          <button
            type="button"
            aria-label="Open account menu"
            aria-expanded={isProfileOpen}
            aria-controls="admin-profile-dropdown"
            onClick={() =>
              setIsProfileOpen((previous) => !previous)
            }
            className="flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-slate-50"
          >
            {/* Profile avatar */}
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e4efec] text-[#0e4b53]">
              <UserRound size={21} />
            </div>

            {/* Administrator information */}
            <div className="hidden text-left sm:block">

              <p className="text-sm font-semibold text-[#0e4b53]">
                {admin?.name || "Administrator"}
              </p>

              <p className="mt-0.5 text-xs text-slate-500">
                {admin?.role === "SUPER_ADMIN"
                  ? "Super Admin"
                  : admin
                    ? "Admin"
                    : "Preview mode"}
              </p>

            </div>

            <ChevronDown
              size={16}
              className={`text-slate-400 transition-transform duration-200 ${
                isProfileOpen ? "rotate-180" : ""
              }`}
            />

          </button>

          {/* Profile dropdown content */}
          {isProfileOpen && (
            <>
              {/* Close dropdown when clicking outside */}
              <button
                type="button"
                aria-label="Close profile menu"
                onClick={() => setIsProfileOpen(false)}
                className="fixed inset-0 z-40 cursor-default"
              />

              <div
                id="admin-profile-dropdown"
                className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
              >

                {/* Administrator profile information */}
                <div className="border-b border-slate-100 px-4 py-3">

                  <p className="text-sm font-semibold text-[#0e4b53]">
                    {admin?.name || "Administrator"}
                  </p>

                  <p className="mt-1 truncate text-xs text-slate-500">
                    {admin?.email || "Dashboard preview"}
                  </p>

                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#eaf2f2] px-2.5 py-1 text-[10px] font-semibold text-[#0f6e6a]">
                    <ShieldCheck size={12} />

                    {admin?.role === "SUPER_ADMIN"
                      ? "Super Admin"
                      : "Administrator"}
                  </div>

                </div>

                {/* Navigation options */}
                <div className="space-y-1 p-2">

                  {/* Customer Home Page */}
                  <a
                    href={CUSTOMER_FRONTEND_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-[#eaf2f2] hover:text-[#0f6e6a]"
                  >
                    <House size={17} />

                    <span className="flex-1">
                      Home Page
                    </span>

                    <ExternalLink
                      size={13}
                      className="text-slate-400"
                    />
                  </a>

                  {/* Account Settings */}
                  <Link
                    to="/settings"
                    onClick={() => setIsProfileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                      location.pathname === "/settings"
                        ? "bg-[#eaf2f2] font-medium text-[#0f6e6a]"
                        : "text-slate-600 hover:bg-[#eaf2f2] hover:text-[#0f6e6a]"
                    }`}
                  >
                    <Settings size={17} />

                    Account Settings
                  </Link>

                  {/* Divider */}
                  <div className="my-1 border-t border-slate-100" />

                  {/* Sign Out */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut size={17} />

                    Sign Out
                  </button>

                </div>

              </div>
            </>
          )}

        </div>

      </div>

    </header>
  );
}

import {
  BookOpen,
  BookPlus,
  LayoutDashboard,
  Tags,
  Package,
  ShoppingBag,
  Users,
  ShieldCheck,
  Settings,
  LogOut,
  X,
} from "lucide-react";

import { NavLink } from "react-router-dom";

import { useAdmin } from "../../hooks/useAdmin";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

const menuGroups = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        path: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Library Management",
    items: [
      {
        label: "All Books",
        path: "/books",
        icon: BookOpen,
      },
      {
        label: "Add Book",
        path: "/books/add",
        icon: BookPlus,
      },
      {
        label: "Categories",
        path: "/categories",
        icon: Tags,
      },
      {
        label: "Inventory",
        path: "/inventory",
        icon: Package,
      },
    ],
  },
  {
    title: "Rental Management",
    items: [
      {
        label: "Rental Orders",
        path: "/orders",
        icon: ShoppingBag,
      },
      {
        label: "Customers",
        path: "/customers",
        icon: Users,
      },
    ],
  },
];

export default function Sidebar({
  isOpen,
  onClose,
  onLogout,
}: SidebarProps) {
  const { isSuperAdmin } = useAdmin();
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-64 flex-col
          bg-[#0e4b53] text-white
          transition-transform duration-300
          lg:translate-x-0
          ${
            isOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }
        `}
      >
        {/* Logo */}
        <div className="flex h-22 shrink-0 items-center gap-3 border-b border-white/10 px-6">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
            <BookOpen size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Bookora
            </h1>

            <p className="text-[9px] tracking-[0.2em] text-[#c4d7d1]">
              ADMINISTRATION
            </p>
          </div>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={onClose}
            className="ml-auto rounded-lg p-1 text-white/70 hover:bg-white/10 lg:hidden"
          >
            <X size={20} />
          </button>

        </div>

        {/* Navigation */}
        <nav
          aria-label="Admin navigation"
          className="flex-1 space-y-7 overflow-y-auto px-3 py-6"
        >
          {menuGroups.map((group) => (
            <div key={group.title}>

              <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c4d7d1]/70">
                {group.title}
              </p>

              <div className="space-y-1">

                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end
                      onClick={onClose}
                      className={({ isActive }) =>
                        `
                          flex items-center gap-3
                          rounded-lg px-3 py-3
                          text-sm font-medium
                          transition-colors
                          ${
                            isActive
                              ? "bg-[#0f6e6a] text-white"
                              : "text-white/75 hover:bg-white/10 hover:text-white"
                          }
                        `
                      }
                    >
                      <Icon
                        size={19}
                        strokeWidth={1.8}
                      />

                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}

              </div>

            </div>
          ))}

          {isSuperAdmin && (
            <div>
              <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c4d7d1]/70">
                System
              </p>

              <div className="space-y-1">
                <NavLink
                  to="/administrators"
                  end
                  onClick={onClose}
                  className={({ isActive }) =>
                    `
                      flex items-center gap-3
                      rounded-lg px-3 py-3
                      text-sm font-medium
                      transition-colors
                      ${
                        isActive
                          ? "bg-[#0f6e6a] text-white"
                          : "text-white/75 hover:bg-white/10 hover:text-white"
                      }
                    `
                  }
                >
                  <ShieldCheck
                    size={19}
                    strokeWidth={1.8}
                  />

                  <span>Administrators</span>
                </NavLink>

                <NavLink
                  to="/settings"
                  end
                  onClick={onClose}
                  className={({ isActive }) =>
                    `
                      flex items-center gap-3
                      rounded-lg px-3 py-3
                      text-sm font-medium
                      transition-colors
                      ${
                        isActive
                          ? "bg-[#0f6e6a] text-white"
                          : "text-white/75 hover:bg-white/10 hover:text-white"
                      }
                    `
                  }
                >
                  <Settings
                    size={19}
                    strokeWidth={1.8}
                  />

                  <span>Settings</span>
                </NavLink>
              </div>
            </div>
          )}
        </nav>

        {/* Logout */}
        <div className="shrink-0 border-t border-white/10 p-3">

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={19} />

            Sign Out
          </button>

          <p className="mt-3 px-3 text-[10px] text-white/40">
            Bookora Admin · Version 1.0
          </p>

        </div>

      </aside>
    </>
  );
}
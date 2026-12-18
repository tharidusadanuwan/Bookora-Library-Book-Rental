import { useEffect, useRef, useState } from "react";

import {
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  BookOpen,
  Search,
  ShoppingCart,
  ChevronDown,
  Menu,
  X,
  UserRound,
  LogOut,
  Mail,
  BookOpen as BookOpenIcon,
} from "lucide-react";

import { authSession } from "../../api/auth.session";
import type { Customer } from "../../api/auth.api";
import { useCart } from "../../hooks/useCart";

import { categoryApi } from "../../api/category.api";
import type { Category } from "../../types/category.types";


export const Navbar = () => {
  const { totals } = useCart();
  const cartCount = totals.totalItems;

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    categoryApi
      .getAll(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setCategories(data);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategoriesError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoriesLoading(false);
      });

    return () => controller.abort();
  }, []);

  const [open, setOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [customer, setCustomer] = useState<Customer | null>(
    () =>
      authSession.getToken()
        ? authSession.getUser()
        : null,
  );

  const profileRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname !== "/") return;

    const frame = requestAnimationFrame(() => {
      if (location.hash === "#how-it-works") {
        document.getElementById("how-it-works")?.scrollIntoView({ block: "start" });
      } else if (!location.hash && !location.search) {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [location.pathname, location.hash, location.key, location.search]);

  const isHome =
    location.pathname === "/" && !location.hash;

  // Synchronize customer information after login/logout.
  useEffect(() => {
    const syncCustomer = () => {
      const token = authSession.getToken();

      setCustomer(
        token ? authSession.getUser() : null,
      );

      setProfileOpen(false);
    };

    window.addEventListener(
      "bookora-auth-change",
      syncCustomer,
    );

    return () => {
      window.removeEventListener(
        "bookora-auth-change",
        syncCustomer,
      );
    };
  }, []);

  // Close profile dropdown when clicking outside.
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && profileOpen) {
        setProfileOpen(false);
        profileButtonRef.current?.focus();
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick,
    );

    document.addEventListener(
      "keydown",
      handleEscape,
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick,
      );

      document.removeEventListener(
        "keydown",
        handleEscape,
      );
    };
  }, [profileOpen]);

  const navClass = (active: boolean) =>
    `rounded-lg px-4 py-2.5 text-sm font-semibold
    transition-colors duration-200 ${
      active
        ? "bg-[#0f6e6a] text-white"
        : "text-[#0e4b53] hover:bg-[#c4d7d1]/40"
    }`;

  const closeMenus = () => {
    setOpen(false);
    setCategoryOpen(false);
    setProfileOpen(false);
  };

  // Customer logout.
  const handleLogout = () => {
    authSession.clear();

    setCustomer(null);
    closeMenus();

    navigate("/", { replace: true });
  };

  return (
    <header className="relative z-50 w-full border-b border-[#c4d7d1]/50 bg-[#f5f7f8]">

      <nav
        aria-label="Main navigation"
        className="mx-auto flex min-h-[80px] max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12"
      >

        {/* ==================== BRAND LOGO ==================== */}

        <NavLink
          to="/"
          onClick={closeMenus}
          className="flex shrink-0 items-center gap-3"
        >
          <BookOpen
            aria-hidden="true"
            strokeWidth={1.6}
            className="h-11 w-11 text-[#0f6e6a]"
          />

          <div className="flex flex-col">
            <span className="text-2xl leading-tight font-bold tracking-tight text-[#0e4b53]">
              Bookora
            </span>

            <span className="text-[11px] font-medium tracking-wide text-[#0e4b53]">
              Library &amp; Book Rental
            </span>
          </div>
        </NavLink>

        {/* ==================== DESKTOP NAVIGATION ==================== */}

        <div className="hidden items-center gap-2 lg:flex">

          {/* Home */}
          <NavLink
            to="/"
            end
            onClick={closeMenus}
            className={navClass(isHome)}
          >
            Home
          </NavLink>

          {/* Books */}
          <NavLink
            to="/books"
            onClick={closeMenus}
            className={({ isActive }) => navClass(isActive)}
          >
            Books
          </NavLink>

          {/* Categories Dropdown */}
          <div
            className="relative"
            onBlur={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget,
                )
              ) {
                setCategoryOpen(false);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setCategoryOpen(false);
              }
            }}
          >
            <button
              type="button"
              aria-expanded={categoryOpen}
              aria-controls="category-dropdown"
              onClick={() => {
                setProfileOpen(false);
                setCategoryOpen((value) => !value);
              }}
              className={`${navClass(false)} flex items-center gap-1.5`}
            >
              Categories

              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 transition-transform ${
                  categoryOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {categoryOpen && (
              <div
                id="category-dropdown"
                className="absolute top-full left-0 mt-3 max-h-[350px] w-64 overflow-y-auto rounded-xl border border-[#c4d7d1] bg-white p-2 shadow-lg"
              >
                {categoriesLoading ? (
                  <p className="px-4 py-3 text-sm text-neutral-500">Loading categories...</p>
                ) : categoriesError ? (
                  <p className="px-4 py-3 text-sm text-red-600">Unable to load categories.</p>
                ) : categories.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-neutral-500">No categories available.</p>
                ) : (
                  categories.map((category) => (
                    <NavLink
                      key={category._id}
                      to={`/books?category=${encodeURIComponent(category.name)}`}
                      onClick={closeMenus}
                      className="block rounded-lg px-4 py-3 text-sm font-medium text-[#0e4b53] transition-colors hover:bg-[#c4d7d1]/40"
                    >
                      {category.name}
                    </NavLink>
                  ))
                )}
              </div>
            )}
          </div>

          {/* How It Works */}
          <NavLink
  to="/#how-it-works"
  onClick={closeMenus}
  className={navClass(
    location.pathname === "/" && location.hash === "#how-it-works",
  )}
>
  How It Works
</NavLink>
        </div>

        {/* ==================== RIGHT SIDE ACTIONS ==================== */}

        <div className="flex shrink-0 items-center gap-2 lg:gap-3">

          {/* Search */}
          <NavLink
            to="/books"
            aria-label="Search books"
            title="Search books"
            onClick={closeMenus}
            className="hidden rounded-lg p-2.5 text-[#0e4b53] transition-colors hover:bg-[#c4d7d1]/40 lg:block"
          >
            <Search className="h-5 w-5" />
          </NavLink>

          {/* Shopping Cart */}
          <NavLink
            to="/cart"
            aria-label={`Rental cart, ${cartCount} books`}
            title="Rental cart"
            onClick={closeMenus}
            className={({ isActive }) =>
              `rounded-lg p-2.5 transition-colors ${
                isActive
                  ? "bg-[#c4d7d1] text-[#0e4b53]"
                  : "text-[#0e4b53] hover:bg-[#c4d7d1]/40"
              }`
            }
          >
            <span className="relative inline-flex">
              <ShoppingCart className="h-6 w-6 lg:h-5 lg:w-5" />
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0f6e6a] px-1 text-[10px] font-bold text-white">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </span>
          </NavLink>

          {/* ==================== AUTHENTICATION ==================== */}

          {customer ? (
            /* Logged In Customer */
            <div
              ref={profileRef}
              className="relative"
            >

              {/* Profile Button */}
              <button
                ref={profileButtonRef}
                type="button"
                aria-label="Customer profile"
                aria-expanded={profileOpen}
                aria-controls="profile-dropdown"
                onClick={() => {
                  setOpen(false);
                  setCategoryOpen(false);
                  setProfileOpen((value) => !value);
                }}
                className="
                  flex items-center gap-2
                  rounded-xl border border-transparent
                  px-1.5 py-1.5
                  transition-colors duration-200
                  hover:border-[#c4d7d1]
                  hover:bg-[#c4d7d1]/30
                  lg:px-3
                "
              >

                {/* Profile Icon */}
                <div className="
                  flex h-10 w-10 shrink-0
                  items-center justify-center
                  rounded-full bg-[#0f6e6a]
                  text-white
                ">
                  <UserRound
                    aria-hidden="true"
                    strokeWidth={1.8}
                    className="h-5 w-5"
                  />
                </div>

                {/* Customer First Name */}
                <span className="
                  hidden max-w-[100px] truncate
                  text-sm font-semibold
                  text-[#0e4b53] xl:block
                ">
                  {customer.name.trim().split(/\s+/)[0]}
                </span>

                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 text-[#0e4b53] transition-transform duration-200 ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Profile Dropdown */}
              {profileOpen && (
                <div
                  id="profile-dropdown"
                  className="
                    absolute right-0 top-full z-[60]
                    mt-3 w-[280px]
                    max-w-[calc(100vw-2rem)]
                    overflow-hidden rounded-xl
                    border border-[#c4d7d1]
                    bg-white shadow-xl
                  "
                >

                  {/* Customer Information */}
                  <div className="bg-[#f5f7f8] p-5">
                    <div className="flex items-center gap-3">

                      <div className="
                        flex h-12 w-12 shrink-0
                        items-center justify-center
                        rounded-full bg-[#0f6e6a]
                        text-white
                      ">
                        <UserRound
                          strokeWidth={1.8}
                          className="h-6 w-6"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="
                          truncate text-sm
                          font-bold text-[#0e4b53]
                        ">
                          {customer.name}
                        </p>

                        <p className="mt-1 text-xs text-neutral-500">
                          Customer Account
                        </p>
                      </div>
                    </div>

                    {/* Customer Email */}
                    <div className="
                      mt-4 flex items-center gap-2
                      text-xs text-neutral-600
                    ">
                      <Mail className="h-4 w-4 shrink-0 text-[#0f6e6a]" />

                      <span
                        title={customer.email}
                        className="truncate"
                      >
                        {customer.email}
                      </span>
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="border-t border-[#c4d7d1]/60" />

                  {/* Account Menu */}
                  <div className="p-2">

                    {/* My Profile */}
                    <NavLink
                      to="/profile"
                      onClick={closeMenus}
                      className="
                        flex w-full items-center gap-3
                        rounded-lg px-4 py-3
                        text-left text-sm font-semibold
                        text-[#0e4b53] transition-colors
                        hover:bg-[#c4d7d1]/40
                      "
                    >
                      <UserRound className="h-5 w-5" />

                      My Profile
                    </NavLink>

                    {/* My Rental Orders */}
                    <NavLink
                      to="/my-rental-orders"
                      onClick={closeMenus}
                      className="
                        flex w-full items-center gap-3
                        rounded-lg px-4 py-3
                        text-left text-sm font-semibold
                        text-[#0e4b53] transition-colors
                        hover:bg-[#c4d7d1]/40
                      "
                    >
                      <BookOpenIcon className="h-5 w-5" />

                      My Rental Orders
                    </NavLink>

                    {/* Divider */}
                    <div className="border-t border-[#c4d7d1]/60 my-2" />

                    {/* Logout */}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="
                        flex w-full items-center gap-3
                        rounded-lg px-4 py-3
                        text-left text-sm font-semibold
                        text-red-600 transition-colors
                        hover:bg-red-50
                      "
                    >
                      <LogOut className="h-5 w-5" />

                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Guest Authentication Buttons */
            <div className="hidden items-center gap-3 lg:flex">

              {/* Login */}
              <NavLink
                to="/?auth=login"
                onClick={closeMenus}
                className="
                  rounded-lg border border-[#0f6e6a]
                  px-6 py-2.5 text-sm font-semibold
                  text-[#0e4b53] transition-colors
                  hover:bg-[#c4d7d1]/40
                "
              >
                Login
              </NavLink>

              {/* Register */}
              <NavLink
                to="/?auth=register"
                onClick={closeMenus}
                className="
                  rounded-lg bg-[#0f6e6a]
                  px-6 py-2.5 text-sm font-semibold
                  text-white transition-colors
                  hover:bg-[#0e4b53]
                "
              >
                Register
              </NavLink>
            </div>
          )}

          {/* ==================== MOBILE MENU BUTTON ==================== */}

          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-navigation"
            aria-label={
              open
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            onClick={() => {
              setProfileOpen(false);
              setCategoryOpen(false);
              setOpen((value) => !value);
            }}
            className="
              rounded-lg p-2 text-[#0e4b53]
              hover:bg-[#c4d7d1]/40 lg:hidden
            "
          >
            {open ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>
      </nav>

      {/* ==================== MOBILE NAVIGATION ==================== */}

      {open && (
        <div
          id="mobile-navigation"
          className="
            border-t border-[#c4d7d1]
            bg-[#f5f7f8] px-5 py-5 lg:hidden
          "
        >
          <div className="flex flex-col gap-2">

            {/* Home */}
            <NavLink
              to="/"
              end
              onClick={closeMenus}
              className={navClass(isHome)}
            >
              Home
            </NavLink>

            {/* Books */}
            <NavLink
              to="/books"
              onClick={closeMenus}
              className={({ isActive }) => navClass(isActive)}
            >
              Books
            </NavLink>

            {/* Mobile Categories */}
            <button
              type="button"
              aria-expanded={categoryOpen}
              aria-controls="mobile-categories"
              onClick={() =>
                setCategoryOpen((value) => !value)
              }
              className={`${navClass(false)} flex items-center justify-between text-left`}
            >
              Categories

              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  categoryOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {categoryOpen && (
              <div
                id="mobile-categories"
                className="
                  ml-4 flex flex-col gap-1
                  border-l border-[#c4d7d1] pl-3
                "
              >
                {categoriesLoading ? (
                  <p className="px-4 py-3 text-sm text-neutral-500">Loading categories...</p>
                ) : categoriesError ? (
                  <p className="px-4 py-3 text-sm text-red-600">Unable to load categories.</p>
                ) : categories.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-neutral-500">No categories available.</p>
                ) : (
                  categories.map((category) => (
                    <NavLink
                      key={category._id}
                      to={`/books?category=${encodeURIComponent(category.name)}`}
                      onClick={closeMenus}
                      className="rounded-lg px-4 py-2.5 text-sm text-[#0e4b53] hover:bg-[#c4d7d1]/40"
                    >
                      {category.name}
                    </NavLink>
                  ))
                )}
              </div>
            )}

            {/* How It Works */}
            <NavLink
              to="/#how-it-works"
              onClick={closeMenus}
              className={navClass(
                location.pathname === "/" && location.hash === "#how-it-works",
              )}
            >
              How It Works
            </NavLink>

            {/* Mobile Search */}
            <NavLink
              to="/books"
              onClick={closeMenus}
              className="
                flex items-center gap-3
                rounded-lg px-4 py-3
                text-sm font-semibold text-[#0e4b53]
                hover:bg-[#c4d7d1]/40
              "
            >
              <Search className="h-5 w-5" />
              Search Books
            </NavLink>

            {/* Guest Authentication */}
            {!customer && (
              <>
                <div className="my-2 border-t border-[#c4d7d1]" />

                <div className="grid grid-cols-2 gap-3">

                  <NavLink
                    to="/?auth=login"
                    onClick={closeMenus}
                    className="
                      rounded-lg border border-[#0f6e6a]
                      px-5 py-3 text-center text-sm
                      font-semibold text-[#0e4b53]
                      hover:bg-[#c4d7d1]/40
                    "
                  >
                    Login
                  </NavLink>

                  <NavLink
                    to="/?auth=register"
                    onClick={closeMenus}
                    className="
                      rounded-lg bg-[#0f6e6a]
                      px-5 py-3 text-center text-sm
                      font-semibold text-white
                      hover:bg-[#0e4b53]
                    "
                  >
                    Register
                  </NavLink>
                </div>
              </>
            )}

            {/* Authenticated Customer Mobile Menu */}
            {customer && (
              <>
                <div className="my-2 border-t border-[#c4d7d1]" />

                <div className="bg-[#f5f7f8] p-4 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="
                      flex h-12 w-12 shrink-0
                      items-center justify-center
                      rounded-full bg-[#0f6e6a]
                      text-white
                    ">
                      <UserRound strokeWidth={1.8} className="h-6 w-6" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#0e4b53]">
                        {customer.name}
                      </p>

                      <p className="mt-1 text-xs text-neutral-500">
                        Customer Account
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2 text-xs text-neutral-600">
                    <Mail className="h-4 w-4 shrink-0 text-[#0f6e6a]" />
                    <span className="truncate">{customer.email}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <NavLink
                    to="/profile"
                    onClick={closeMenus}
                    className="
                      flex items-center gap-3
                      rounded-lg px-4 py-3
                      text-left text-sm font-semibold
                      text-[#0e4b53] hover:bg-[#c4d7d1]/40
                    "
                  >
                    <UserRound className="h-5 w-5" />
                    My Profile
                  </NavLink>

                  <NavLink
                    to="/my-rental-orders"
                    onClick={closeMenus}
                    className="
                      flex items-center gap-3
                      rounded-lg px-4 py-3
                      text-left text-sm font-semibold
                      text-[#0e4b53] hover:bg-[#c4d7d1]/40
                    "
                  >
                    <BookOpenIcon className="h-5 w-5" />
                    My Rental Orders
                  </NavLink>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="
                      flex w-full items-center gap-3
                      rounded-lg px-4 py-3
                      text-left text-sm font-semibold
                      text-red-600 transition-colors
                      hover:bg-red-50
                    "
                  >
                    <LogOut className="h-5 w-5" />
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
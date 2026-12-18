
import { Navigate, Route, Routes } from "react-router-dom";

import LoginPage from "../pages/auth/LoginPage";

import AdminLayout from "../layouts/AdminLayout";

import DashboardPage from "../pages/dashboard/DashboardPage";

import CategoriesPage from "../pages/categories/CategoriesPage";

import BooksPage from "../pages/books/BooksPage";
import AddBookPage from "../pages/books/AddBookPage";
import EditBookPage from "../pages/books/EditBookPage";

import InventoryPage from "../pages/inventory/InventoryPage";

import OrdersPage from "../pages/orders/OrdersPage";
import CustomersPage from "../pages/customers/CustomersPage";

import AdministratorsPage from "../pages/administrators/AdministratorsPage";
import SettingsPage from "../pages/settings/SettingsPage";

import ProtectedRoute from "../components/navigation/ProtectedRoute";
import SuperAdminRoute from "../components/navigation/SuperAdminRoute";

import { AdminProvider } from "../contexts/AdminProvider";

export default function AppRouter() {
  return (
    <AdminProvider>
      <Routes>
        {/* Default route */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* Administrator login */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected administrator routes */}
        <Route
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          {/* Dashboard */}
          <Route
            path="/dashboard"
            element={<DashboardPage />}
          />

          {/* Categories */}
          <Route
            path="/categories"
            element={<CategoriesPage />}
          />

          {/* All Books */}
          <Route
            path="/books"
            element={<BooksPage />}
          />

          {/* Add New Book */}
          <Route
            path="/books/add"
            element={<AddBookPage />}
          />

          {/* Edit Book */}
          <Route
            path="/books/:id/edit"
            element={<EditBookPage />}
          />

          {/* Inventory */}
          <Route
            path="/inventory"
            element={<InventoryPage />}
          />

          {/* Rental Orders */}
          <Route
            path="/orders"
            element={<OrdersPage />}
          />

          {/* Customers */}
          <Route
            path="/customers"
            element={<CustomersPage />}
          />

          {/* Account Settings — all administrators */}
          <Route
            path="/settings"
            element={<SettingsPage />}
          />

          {/* Administrator management — SUPER_ADMIN only */}
          <Route
            path="/administrators"
            element={
              <SuperAdminRoute>
                <AdministratorsPage />
              </SuperAdminRoute>
            }
          />
        </Route>

        {/* Invalid routes */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </AdminProvider>
  );
}

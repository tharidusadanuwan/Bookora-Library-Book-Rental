import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
  useSearchParams,
} from "react-router-dom";

import { MainLayout } from "../layouts/MainLayout";
import { HomePage } from "../pages/home/HomePage";
import { BookCatalogPage } from "../pages/books/BookCatalogPage";
import { BookDetailsPage } from "../pages/books/BookDetailsPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { CartPage } from "../pages/cart/CartPage";
import { CheckoutPage } from "../pages/checkout/CheckoutPage";
import { OrderSuccessPage } from "../pages/orders/OrderSuccessPage";
import { NotFoundPage } from "../pages/orders/NotFoundPage";
import { ProfilePage } from "../pages/profile/ProfilePage";
import { MyRentalOrdersPage } from "../pages/orders/MyRentalOrdersPage";
import { ProtectedRoute } from "../components/navigation/ProtectedRoute";

const HomeWithAuth = () => {
  const [searchParams] = useSearchParams();
  const auth = searchParams.get("auth");

  return (
    <>
      <HomePage />

      {auth === "login" && <LoginPage />}
      {auth === "register" && <RegisterPage />}
    </>
  );
};

const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      {
        path: "/",
        element: <HomeWithAuth />,
      },
      {
        path: "/login",
        element: <Navigate to="/?auth=login" replace />,
      },
      {
        path: "/register",
        element: <Navigate to="/?auth=register" replace />,
      },
      {
        path: "/books",
        element: <BookCatalogPage />,
      },
      {
        path: "/books/:id",
        element: <BookDetailsPage />,
      },
      {
        path: "/cart",
        element: <ProtectedRoute><CartPage /></ProtectedRoute>,
      },
      {
        path: "/checkout",
        element: <ProtectedRoute><CheckoutPage /></ProtectedRoute>,
      },
      {
        path: "/profile",
        element: <ProtectedRoute><ProfilePage /></ProtectedRoute>,
      },
      {
        path: "/my-rental-orders",
        element: <ProtectedRoute><MyRentalOrdersPage /></ProtectedRoute>,
      },
      {
        path: "/orders/:id/success",
        element: <OrderSuccessPage />,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },

      {
  path: "/orders/success/:id",
  element: <OrderSuccessPage />,
},
    ],
  },
]);

export const AppRouter = () => (
  <RouterProvider router={router} />
);
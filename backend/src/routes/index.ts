
import { Router } from "express";

import { healthRouter } from "./health.routes.js";
import { authRouter } from "./auth.routes.js";
import { adminAuthRouter } from "./admin-auth.routes.js";
import { adminBookRouter } from "./admin-book.routes.js";
import { adminDashboardRouter } from "./admin-dashboard.routes.js";
import { categoryRouter } from "./category.routes.js";
import { bookRouter } from "./book.routes.js";
import { cartRouter } from "./cart.routes.js";
import { orderRouter } from "./order.routes.js";

import { adminOrderRouter } from "./admin-order.routes.js";
import { adminCustomerRouter } from "./admin-customer.routes.js";

import {
  adminAuth,
  adminRole,
} from "../middleware/admin-auth.middleware.js";

export const apiRouter = Router();

// Health check
apiRouter.use(healthRouter);

// Customer authentication
apiRouter.use("/auth", authRouter);

// Administrator authentication
apiRouter.use("/admin", adminAuthRouter);

// Administrator book management
apiRouter.use("/admin/books", adminBookRouter);

// Administrator dashboard
apiRouter.use("/admin/dashboard", adminDashboardRouter);

// Protected administrator category management
apiRouter.use(
  "/admin/categories",
  adminAuth,
  adminRole,
  categoryRouter,
);

// Administrator rental orders
apiRouter.use("/admin/orders", adminOrderRouter);

// Administrator customers
apiRouter.use("/admin/customers", adminCustomerRouter);

// Public category routes
apiRouter.use("/categories", categoryRouter);

// Customer book catalog
apiRouter.use("/books", bookRouter);

// Customer cart (requires authentication)
apiRouter.use("/cart", cartRouter);

// Customer rental orders (requires authentication)
apiRouter.use("/orders", orderRouter);

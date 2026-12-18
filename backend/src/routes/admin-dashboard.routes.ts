
import { Router } from "express";

import {
  adminAuth,
  adminRole,
} from "../middleware/admin-auth.middleware.js";

import {
  getDashboardStats,
} from "../services/dashboard.service.js";

export const adminDashboardRouter = Router();

// GET /api/v1/admin/dashboard
adminDashboardRouter.get(
  "/",
  adminAuth,
  adminRole,
  async (_req, res, next) => {
    try {
      const result = await getDashboardStats();

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
);

export default adminDashboardRouter;

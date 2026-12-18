
import { z } from "zod";
import { Router } from "express";

import { validate } from "../middleware/validate.middleware.js";

import {
  adminAuth,
  adminRole,
} from "../middleware/admin-auth.middleware.js";

import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdParamSchema,
} from "../validators/category.validators.js";

import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  updateCategoryStatus,
  deleteCategory,
} from "../services/category.service.js";

export const categoryRouter = Router();

// Determine whether the router is mounted
// under the administrator category endpoint.
function isAdminCategoryRoute(baseUrl: string): boolean {
  return baseUrl.endsWith("/admin/categories");
}

// ======================================================
// GET ALL CATEGORIES
// ======================================================

// Public: active categories only.
// Admin: all categories, including inactive categories.

categoryRouter.get(
  "/",
  async (req, res, next) => {
    try {
      const isAdmin = isAdminCategoryRoute(req.baseUrl);

      const activeOnly = !isAdmin;

      const result = await getCategories(activeOnly);

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ======================================================
// GET CATEGORY BY ID
// ======================================================

categoryRouter.get(
  "/:id",
  validate({
    params: categoryIdParamSchema,
  }),
  async (req, res, next) => {
    try {
      const { id } = categoryIdParamSchema.parse(req.params);

      const result = await getCategoryById(id);

      const isAdmin = isAdminCategoryRoute(req.baseUrl);

      // Do not expose inactive categories through the public API.
      if (!isAdmin && !result.data.category.isActive) {
        res.status(404).json({
          success: false,
          message: "Category not found",
          error: {
            code: "CATEGORY_NOT_FOUND",
          },
        });

        return;
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ======================================================
// ADMIN: CREATE CATEGORY
// ======================================================

categoryRouter.post(
  "/",
  adminAuth,
  adminRole,
  validate({
    body: createCategorySchema,
  }),
  async (req, res, next) => {
    try {
      const input = createCategorySchema.parse(req.body);

      const result = await createCategory(
        input,
        req.admin?.id,
      );

      res.status(201).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ======================================================
// ADMIN: UPDATE CATEGORY
// ======================================================

categoryRouter.patch(
  "/:id",
  adminAuth,
  adminRole,
  validate({
    params: categoryIdParamSchema,
    body: updateCategorySchema,
  }),
  async (req, res, next) => {
    try {
      const { id } = categoryIdParamSchema.parse(req.params);

      const input = updateCategorySchema.parse(req.body);

      const adminId = req.admin?.id;

      // Handle status-only requests using the existing
      // category status service.
      const isStatusOnly =
        typeof input.isActive === "boolean" &&
        Object.keys(input).length === 1;

      const result = isStatusOnly
        ? await updateCategoryStatus(
            id,
            { isActive: input.isActive as boolean },
            adminId,
          )
        : await updateCategory(
            id,
            input,
            adminId,
          );

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ======================================================
// ADMIN: UPDATE CATEGORY STATUS
// ======================================================

const categoryStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

categoryRouter.patch(
  "/:id/status",
  adminAuth,
  adminRole,
  validate({
    params: categoryIdParamSchema,
    body: categoryStatusSchema,
  }),
  async (req, res, next) => {
    try {
      const { id } = categoryIdParamSchema.parse(req.params);

      const input = categoryStatusSchema.parse(req.body);

      const result = await updateCategoryStatus(
        id,
        input,
        req.admin?.id,
      );

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ======================================================
// ADMIN: DELETE CATEGORY
// ======================================================

categoryRouter.delete(
  "/:id",
  adminAuth,
  adminRole,
  validate({
    params: categoryIdParamSchema,
  }),
  async (req, res, next) => {
    try {
      const { id } = categoryIdParamSchema.parse(req.params);

      const result = await deleteCategory(id);

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  },
);

export default categoryRouter;

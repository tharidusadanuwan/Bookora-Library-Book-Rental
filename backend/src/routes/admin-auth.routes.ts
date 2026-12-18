import { Router } from "express";
import { z } from "zod";

import {
  adminAuth,
  adminRole,
  superAdminOnly,
  rejectCustomerTokens,
} from "../middleware/admin-auth.middleware.js";

import { AuthController } from "../controllers/auth.controller.js";
import { AdminController } from "../controllers/admin.controller.js";

import { authRateLimiter } from "../middleware/rate-limit.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

import { loginSchema } from "../validators/request.validators.js";

import {
  createAdminSchema,
  updateAdminSchema,
  updateProfileSchema,
  changePasswordSchema,
  adminIdParamSchema,
} from "../validators/admin.validators.js";

export const adminAuthRouter = Router();

// Public administrator login
adminAuthRouter.post(
  "/auth/login",
  authRateLimiter,
  validate({ body: loginSchema }),
  AuthController.adminLogin,
);

// Current administrator profile
adminAuthRouter.get(
  "/auth/me",
  rejectCustomerTokens,
  adminAuth,
  adminRole,
  AuthController.adminMe,
);

adminAuthRouter.get(
  "/me",
  adminAuth,
  adminRole,
  AuthController.adminMe,
);

// ADMIN SETTINGS: Update own profile
adminAuthRouter.patch(
  "/profile",
  adminAuth,
  adminRole,
  validate({ body: updateProfileSchema }),
  AdminController.updateProfile,
);

// ADMIN SETTINGS: Change own password
adminAuthRouter.patch(
  "/password",
  adminAuth,
  adminRole,
  authRateLimiter,
  validate({ body: changePasswordSchema }),
  AdminController.changePassword,
);

// SUPER_ADMIN: List administrators
adminAuthRouter.get(
  "/administrators",
  adminAuth,
  superAdminOnly,
  validate({
    query: z.object({
      search: z.string().trim().max(100).optional(),
    }).strict(),
  }),
  AdminController.list,
);

// SUPER_ADMIN: Create administrator
adminAuthRouter.post(
  "/administrators",
  adminAuth,
  superAdminOnly,
  validate({ body: createAdminSchema }),
  AdminController.create,
);

// SUPER_ADMIN: Update administrator
adminAuthRouter.patch(
  "/administrators/:id",
  adminAuth,
  superAdminOnly,
  validate({
    params: adminIdParamSchema,
    body: updateAdminSchema,
  }),
  AdminController.update,
);

// SUPER_ADMIN: Delete administrator
adminAuthRouter.delete(
  "/administrators/:id",
  adminAuth,
  superAdminOnly,
  validate({ params: adminIdParamSchema }),
  AdminController.remove,
);

export default adminAuthRouter;
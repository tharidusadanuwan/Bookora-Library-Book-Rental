import { Router } from "express";

import { AuthController } from "../controllers/auth.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { authRateLimiter } from "../middleware/rate-limit.middleware.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { adminAuth, rejectCustomerTokens } from "../middleware/admin-auth.middleware.js";

import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/request.validators.js";

export const authRouter = Router();

// Public routes
authRouter.post(
  "/register",
  authRateLimiter,
  validate({ body: registerSchema }),
  AuthController.register,
);

authRouter.post(
  "/login",
  authRateLimiter,
  validate({ body: loginSchema }),
  AuthController.login,
);

// Protected routes
authRouter.get(
  "/me",
  requireAuth,
  AuthController.me,
);

authRouter.patch(
  "/profile",
  requireAuth,
  validate({ body: updateProfileSchema }),
  AuthController.updateProfile,
);

authRouter.patch(
  "/password",
  requireAuth,
  validate({ body: changePasswordSchema }),
  AuthController.changePassword,
);

// Admin authentication and authorization routes
authRouter.post(
  "/admin/auth/login",
  authRateLimiter,
  validate({ body: loginSchema }),
  AuthController.adminLogin,
);

authRouter.get(
  "/admin/auth/me",
  rejectCustomerTokens,
  adminAuth,
  AuthController.adminMe,
);

// Customer token rejection middleware is applied globally via rejectCustomerTokens
// in the admin-auth.middleware.ts file

export default authRouter;
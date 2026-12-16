
import { Router } from "express";

import { AuthController } from "../controllers/auth.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { authRateLimiter } from "../middleware/rate-limit.middleware.js";
import { requireAuth } from "../middleware/auth.middleware.js";

import {
  registerSchema,
  loginSchema,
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

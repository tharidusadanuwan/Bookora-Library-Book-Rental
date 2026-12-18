
import type { NextFunction, Request, Response } from "express";

import { verifyToken } from "../utils/jwt.js";
import { ApiError } from "../utils/ApiError.js";
import Admin from "../models/Admin.js";

export interface AdminPayload {
  sub: string;
  email: string;
  aud?: string;
  tokenVersion?: number;
  iat?: number;
  exp?: number;
}

// Authenticate administrator
export const adminAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
      throw ApiError.unauthorized(
        "Missing token",
        "TOKEN_MISSING",
      );
    }

    const token = header.slice("Bearer ".length).trim();

    if (!token) {
      throw ApiError.unauthorized(
        "Missing token",
        "TOKEN_MISSING",
      );
    }

    const payload = verifyToken(token) as AdminPayload;

    // Validate audience for administrator tokens
    if (payload.aud !== "admin") {
      throw ApiError.unauthorized(
        "Invalid token audience - admin token required",
        "TOKEN_AUDIENCE_INVALID",
      );
    }

    // Validate administrator token subject
    if (
      typeof payload.sub !== "string" ||
      !/^[0-9a-f]{24}$/i.test(payload.sub)
    ) {
      throw ApiError.unauthorized(
        "Invalid administrator token",
        "INVALID_ADMIN_TOKEN",
      );
    }

    // Verify administrator using permanent account ID
    const admin = await Admin.findById(payload.sub).lean();

    if (!admin) {
      throw ApiError.unauthorized(
        "Administrator account not found",
        "ADMIN_NOT_FOUND",
      );
    }

    // Reject inactive administrator accounts
    if (!admin.isActive) {
      throw ApiError.unauthorized(
        "Administrator account is inactive",
        "ADMIN_INACTIVE",
      );
    }

    // Reject tokens issued before a password change
    const currentTokenVersion = admin.tokenVersion ?? 0;
    const requestTokenVersion = payload.tokenVersion ?? 0;

    if (
      !Number.isSafeInteger(requestTokenVersion) ||
      requestTokenVersion < 0 ||
      requestTokenVersion !== currentTokenVersion
    ) {
      throw ApiError.unauthorized(
        "Your session has expired. Please sign in again.",
        "SESSION_EXPIRED",
      );
    }

    // Attach authenticated administrator to the request
    req.admin = {
      id: admin._id.toString(),
      email: admin.email,
      name: admin.name,
      role: admin.role,
    };

    next();
  } catch (err) {
    next(err);
  }
};

// Middleware to verify admin role (ADMIN or SUPER_ADMIN)
export const adminRole = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (!req.admin) {
    throw ApiError.unauthorized(
      "Admin authentication required",
      "ADMIN_AUTH_REQUIRED",
    );
  }

  if (
    req.admin.role !== "ADMIN" &&
    req.admin.role !== "SUPER_ADMIN"
  ) {
    throw ApiError.forbidden(
      "Insufficient administrator privileges",
      "ADMIN_INSUFFICIENT_PRIVILEGES",
    );
  }

  next();
};

// Middleware to verify SUPER_ADMIN only
export const superAdminOnly = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (!req.admin) {
    throw ApiError.unauthorized(
      "Admin authentication required",
      "ADMIN_AUTH_REQUIRED",
    );
  }

  if (req.admin.role !== "SUPER_ADMIN") {
    throw ApiError.forbidden(
      "Super administrator privileges required",
      "SUPER_ADMIN_REQUIRED",
    );
  }

  next();
};

// Middleware to reject customer tokens on admin endpoints
export const rejectCustomerTokens = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return next();
  }

  const token = header.slice("Bearer ".length).trim();

  let payload: ReturnType<typeof verifyToken>;

  try {
    payload = verifyToken(token);
  } catch {
    // Invalid or expired tokens will be handled by adminAuth
    return next();
  }

  // Reject explicitly identified customer tokens
  if (payload.aud === "customer") {
    return next(
      ApiError.unauthorized(
        "Customer tokens are not allowed on admin endpoints",
        "CUSTOMER_TOKEN_ON_ADMIN_ENDPOINT",
      ),
    );
  }

  next();
};

export { verifyToken };

import type { NextFunction, Request, Response } from "express";

import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { verifyToken } from "../utils/jwt.js";

export interface AuthenticatedUser {
  userId: string;
  email: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- required Express augmentation pattern
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export const requireAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw ApiError.unauthorized("Missing token", "TOKEN_MISSING");
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      throw ApiError.unauthorized("Missing token", "TOKEN_MISSING");
    }
    const payload = verifyToken(token);
    if (!payload.sub || !payload.email) {
      throw ApiError.unauthorized("Invalid token", "TOKEN_INVALID");
    }

    // Verify token version matches user's current token version
    const user = await User.findById(payload.sub).select("tokenVersion").lean();
    if (!user) {
      throw ApiError.unauthorized("User not found", "USER_NOT_FOUND");
    }
    if ((user.tokenVersion ?? 0) !== (payload.tokenVersion ?? 0)) {
      throw ApiError.unauthorized(
        "Token has been invalidated",
        "TOKEN_REVOKED",
      );
    }

    req.user = { userId: payload.sub, email: payload.email };
    next();
  } catch (err) {
    next(err);
  }
};

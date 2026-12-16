import type { NextFunction, Request, Response } from "express";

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

export const requireAuth = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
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
    req.user = { userId: payload.sub, email: payload.email };
    next();
  } catch (err) {
    next(err);
  }
};

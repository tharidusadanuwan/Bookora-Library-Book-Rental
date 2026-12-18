import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { ApiError } from "./ApiError.js";

export interface JwtPayload {
  sub: string;
  email: string;
  aud?: string;
  tokenVersion?: number;
  iat?: number;
  exp?: number;
}

const ALLOWED_ALGORITHM: jwt.Algorithm = "HS256";

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    algorithm: ALLOWED_ALGORITHM,
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: [ALLOWED_ALGORITHM],
    });

    if (typeof decoded !== "object" || decoded === null) {
      throw ApiError.unauthorized(
        "Invalid token",
        "TOKEN_INVALID",
      );
    }

    return decoded as JwtPayload;
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw ApiError.unauthorized(
        "Token expired",
        "TOKEN_EXPIRED",
      );
    }

    if (err instanceof ApiError) throw err;

    throw ApiError.unauthorized(
      "Invalid token",
      "TOKEN_INVALID",
    );
  }
}
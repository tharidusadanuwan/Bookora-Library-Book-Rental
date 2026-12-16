import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/ApiError.js";
import { logger } from "../config/logger.js";
import { env } from "../config/env.js";
import { ZodError } from "zod";

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
) => {
  let statusCode = 500;
  let errorCode = "INTERNAL_ERROR";
  let message = "Internal server error";
  let details: unknown = undefined;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    errorCode = err.errorCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    errorCode = "VALIDATION_ERROR";
    message = "Validation failed";
    details = {
      issues: err.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    };
  } else if ("type" in err && err.type === "entity.parse.failed") {
    statusCode = 400;
    errorCode = "INVALID_JSON";
    message = "Malformed JSON in request body";
  } else if ("type" in err && err.type === "entity.too.large") {
    statusCode = 413;
    errorCode = "PAYLOAD_TOO_LARGE";
    message = "Request payload exceeds size limit";
  } else if (err instanceof SyntaxError && "body" in err) {
    statusCode = 400;
    errorCode = "INVALID_JSON";
    message = "Invalid JSON payload";
  }

  if (statusCode >= 500) {
    logger.error(
      { err: safeLogError(err), reqId: req.id },
      `Unexpected error: ${err.message}`,
    );
  } else {
    logger.warn(
      { err: safeLogError(err), reqId: req.id },
      `Client error (${statusCode}): ${err.message}`,
    );
  }

  res.status(statusCode).json({
    success: false,
    message,
    error: {
      code: errorCode,
      ...(details ? { details } : {}),
      ...(env.NODE_ENV === "development" && statusCode >= 500
        ? { stack: err.stack }
        : {}),
    },
  });
};

function safeLogError(err: Error): Record<string, unknown> {
  const msg = (err.message ?? "").replace(
    /mongodb(?:\+srv)?:\/\/[^\s'"]+/g,
    "mongodb://<redacted>",
  );
  const safe: Record<string, unknown> = {
    name: err.name,
    message: msg,
    stack: err.stack,
  };
  const candidate = err as unknown as Record<string, unknown>;
  if (typeof candidate.statusCode === "number")
    safe.statusCode = candidate.statusCode;
  if (typeof candidate.errorCode === "string")
    safe.errorCode = candidate.errorCode;
  return safe;
}

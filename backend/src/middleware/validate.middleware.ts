import type { NextFunction, Request, Response } from "express";
import { z } from "zod";

import { ApiError } from "../utils/ApiError.js";

type Schemas = {
  body?: z.ZodTypeAny;
  query?: z.ZodTypeAny;
  params?: z.ZodTypeAny;
};

export const validate = (schemas: Schemas) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body ?? {}) as never;
      }
      if (schemas.query) {
        Object.defineProperty(req, "query", {
          value: schemas.query.parse(req.query ?? {}),
          writable: true,
        });
      }
      if (schemas.params) {
        Object.defineProperty(req, "params", {
          value: schemas.params.parse(req.params ?? {}),
          writable: true,
        });
      }
      next();
    } catch (err) {
      if (err instanceof z.ZodError) {
        next(
          ApiError.badRequest("Validation failed", "VALIDATION_ERROR", {
            issues: err.issues.map((i) => ({
              path: i.path.join("."),
              message: i.message,
            })),
          }),
        );
      } else {
        next(err);
      }
    }
  };
};

import type { Request, Response } from "express";

import {
  registerCustomer,
  loginCustomer,
  getCurrentCustomer,
} from "../services/auth.service.js";

import { sendResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";

export class AuthController {
  // Customer registration
  public static async register(
    req: Request,
    res: Response,
  ): Promise<void> {
    const { name, email, password } = req.body;

    const result = await registerCustomer({
      name,
      email,
      password,
    });

    sendResponse({
      res,
      statusCode: 201,
      message: "Customer registered successfully",
      data: result,
    });
  }

  // Customer login
  public static async login(
    req: Request,
    res: Response,
  ): Promise<void> {
    const { email, password } = req.body;

    const result = await loginCustomer({
      email,
      password,
    });

    sendResponse({
      res,
      statusCode: 200,
      message: "Customer logged in successfully",
      data: result,
    });
  }

  // Get current customer profile
  public static async me(
    req: Request,
    res: Response,
  ): Promise<void> {
    if (!req.user) {
      throw ApiError.unauthorized(
        "Authentication required",
        "TOKEN_MISSING",
      );
    }

    const result = await getCurrentCustomer(req.user.userId);

    sendResponse({
      res,
      statusCode: 200,
      message: "Customer profile retrieved successfully",
      data: result,
    });
  }
}
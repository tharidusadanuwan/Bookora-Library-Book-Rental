import type { Request, Response } from "express";

import {
  registerCustomer,
  loginCustomer,
  getCurrentCustomer,
  updateCustomerProfile,
  changeCustomerPassword,
} from "../services/auth.service.js";
import { comparePassword } from "../utils/password.js";
import { signToken } from "../utils/jwt.js";

import Admin from "../models/Admin.js";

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

  // Admin login
  public static async adminLogin(
    req: Request,
    res: Response,
  ): Promise<void> {
    const { email, password } = req.body;

    const admin = await Admin.findOne({ email }).select("+passwordHash");

    if (!admin || !admin.isActive) {
      throw ApiError.unauthorized(
        "Invalid admin email or password",
        "INVALID_CREDENTIALS",
      );
    }

    const isPasswordValid = await comparePassword(
      password,
      admin.passwordHash,
    );

    if (!isPasswordValid) {
      throw ApiError.unauthorized(
        "Invalid admin email or password",
        "INVALID_CREDENTIALS",
      );
    }

    const accessToken = signToken({
    sub: admin._id.toString(),
    email: admin.email,
    aud: "admin",
    tokenVersion: admin.tokenVersion ?? 0,
    });

    sendResponse({
      res,
      statusCode: 200,
      message: "Admin logged in successfully",
      data: {
        user: {
          _id: admin._id.toString(),
          name: admin.name,
          email: admin.email,
          role: admin.role,
          isActive: admin.isActive,
        },
        accessToken,
      },
    });
  }

  // Get current admin profile
  public static async adminMe(
    req: Request,
    res: Response,
  ): Promise<void> {
    if (!req.admin) {
      throw ApiError.unauthorized(
        "Admin authentication required",
        "ADMIN_AUTH_REQUIRED",
      );
    }

    const admin = await Admin.findById(req.admin.id).lean();

    if (!admin || !admin.isActive) {
      throw ApiError.unauthorized(
        "Administrator account not found or inactive",
        "ADMIN_NOT_FOUND",
      );
    }

    sendResponse({
      res,
      statusCode: 200,
      message: "Admin profile retrieved successfully",
      data: {
        user: {
          _id: admin._id.toString(),
          name: admin.name,
          email: admin.email,
          role: admin.role,
          isActive: admin.isActive,
        },
      },
    });
  }

  // Update customer profile
  public static async updateProfile(
    req: Request,
    res: Response,
  ): Promise<void> {
    if (!req.user) {
      throw ApiError.unauthorized(
        "Authentication required",
        "TOKEN_MISSING",
      );
    }

    const { name, email } = req.body;

    const result = await updateCustomerProfile(req.user.userId, { name, email });

    sendResponse({
      res,
      statusCode: 200,
      message: "Profile updated successfully",
      data: result,
    });
  }

  // Change customer password
  public static async changePassword(
    req: Request,
    res: Response,
  ): Promise<void> {
    if (!req.user) {
      throw ApiError.unauthorized(
        "Authentication required",
        "TOKEN_MISSING",
      );
    }

    const { currentPassword, newPassword } = req.body;

    await changeCustomerPassword(req.user.userId, { currentPassword, newPassword });

    sendResponse({
      res,
      statusCode: 200,
      message: "Password changed successfully. Please sign in again.",
      data: null,
    });
  }
}

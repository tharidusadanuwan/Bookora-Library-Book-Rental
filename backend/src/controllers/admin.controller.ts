
import type { Request, Response } from "express";

import {
  listAdministrators,
  createAdministrator,
  updateAdministrator,
  deleteAdministrator,
} from "../services/admin.service.js";

import { sendResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import Admin from "../models/Admin.js";

import {
  comparePassword,
  hashPassword,
} from "../utils/password.js";

export class AdminController {
  // List administrators
  public static async list(
    req: Request,
    res: Response,
  ): Promise<void> {
    const search = req.query.search as string | undefined;

    const result = await listAdministrators(search);

    sendResponse({
      res,
      statusCode: 200,
      message: result.message,
      data: result.data,
    });
  }

  // Create administrator
  public static async create(
    req: Request,
    res: Response,
  ): Promise<void> {
    const result = await createAdministrator(req.body);

    sendResponse({
      res,
      statusCode: 201,
      message: result.message,
      data: result.data,
    });
  }

  // Update administrator
  public static async update(
    req: Request,
    res: Response,
  ): Promise<void> {
    const adminId = req.params.id;

    // Validate administrator ID
    if (
      typeof adminId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(adminId)
    ) {
      throw ApiError.badRequest(
        "Invalid administrator ID",
        "INVALID_ADMIN_ID",
      );
    }

    // Verify authenticated administrator
    if (!req.admin?.id) {
      throw ApiError.unauthorized(
        "Admin authentication required",
        "ADMIN_AUTH_REQUIRED",
      );
    }

    const currentAdminId = req.admin.id;

    const result = await updateAdministrator(
      adminId,
      currentAdminId,
      req.body,
    );

    sendResponse({
      res,
      statusCode: 200,
      message: result.message,
      data: result.data,
    });
  }

  // Remove administrator
  public static async remove(
    req: Request,
    res: Response,
  ): Promise<void> {
    const adminId = req.params.id;

    // Validate administrator ID
    if (
      typeof adminId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(adminId)
    ) {
      throw ApiError.badRequest(
        "Invalid administrator ID",
        "INVALID_ADMIN_ID",
      );
    }

    // Verify authenticated administrator
    if (!req.admin?.id) {
      throw ApiError.unauthorized(
        "Admin authentication required",
        "ADMIN_AUTH_REQUIRED",
      );
    }

    const currentAdminId = req.admin.id;

    const result = await deleteAdministrator(
      adminId,
      currentAdminId,
    );

    sendResponse({
      res,
      statusCode: 200,
      message: result.message,
      data: result.data,
    });
  }

  // Update authenticated administrator profile
  public static async updateProfile(
    req: Request,
    res: Response,
  ): Promise<void> {
    if (!req.admin) {
      throw ApiError.unauthorized(
        "Admin authentication required",
        "ADMIN_AUTH_REQUIRED",
      );
    }

    const admin = await Admin.findById(req.admin.id);

    if (!admin || !admin.isActive) {
      throw ApiError.unauthorized(
        "Admin not found",
        "ADMIN_NOT_FOUND",
      );
    }

    const { name, email } = req.body;

    if (
      email &&
      email.trim().toLowerCase() !== admin.email
    ) {
      const existing = await Admin.findOne({
        email: email.trim().toLowerCase(),
        _id: { $ne: admin._id },
      });

      if (existing) {
        throw ApiError.conflict(
          "Email already in use",
          "ADMIN_EMAIL_EXISTS",
        );
      }

      admin.email = email.trim().toLowerCase();
    }

    if (name) {
      admin.name = name.trim();
    }

    await admin.save();

    sendResponse({
      res,
      statusCode: 200,
      message: "Profile updated successfully",
      data: {
        user: {
          _id: admin._id.toString(),
          name: admin.name,
          email: admin.email,
          role: admin.role,
        },
      },
    });
  }

  // Change authenticated administrator password
public static async changePassword(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.admin) {
    throw ApiError.unauthorized(
      "Admin authentication required",
      "ADMIN_AUTH_REQUIRED",
    );
  }

  const admin = await Admin.findById(
    req.admin.id,
  ).select("+passwordHash");

  if (!admin || !admin.isActive) {
    throw ApiError.unauthorized(
      "Admin not found",
      "ADMIN_NOT_FOUND",
    );
  }

  const { currentPassword, newPassword } = req.body;

  const isValid = await comparePassword(
    currentPassword,
    admin.passwordHash,
  );

  if (!isValid) {
    throw ApiError.badRequest(
      "Current password is incorrect",
      "INVALID_CURRENT_PASSWORD",
    );
  }

  const isSamePassword = await comparePassword(
    newPassword,
    admin.passwordHash,
  );

  if (isSamePassword) {
    throw ApiError.badRequest(
      "New password must be different from your current password",
      "PASSWORD_UNCHANGED",
    );
  }

  const passwordHash = await hashPassword(newPassword);

  // Atomically update password and invalidate existing tokens
  const result = await Admin.updateOne(
    {
      _id: admin._id,
      passwordHash: admin.passwordHash,
      isActive: true,
    },
    {
      $set: {
        passwordHash,
      },
      $inc: {
        tokenVersion: 1,
      },
    },
    {
      runValidators: true,
    },
  );

  if (result.modifiedCount !== 1) {
    throw ApiError.conflict(
      "Account credentials have changed. Please sign in again.",
      "PASSWORD_UPDATE_CONFLICT",
    );
  }

  sendResponse({
    res,
    statusCode: 200,
    message: "Password changed successfully. Please sign in again.",
    data: {
      success: true,
      requiresLogin: true,
    },
  });
}
}

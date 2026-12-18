import mongoose from "mongoose";
import Admin, { type AdminDocument } from "../models/Admin.js";
import { hashPassword } from "../utils/password.js";
import { ApiError } from "../utils/ApiError.js";

function toPublicAdmin(admin: AdminDocument) {
  return {
    _id: admin._id.toString(),
    name: admin.name,
    email: admin.email,
    role: admin.role,
    isActive: admin.isActive,
    lastLoginAt: admin.lastLoginAt,
    createdAt: admin.createdAt,
    updatedAt: admin.updatedAt,
  };
}

export async function listAdministrators(search?: string) {
  const filter: Record<string, unknown> = {};
  if (search?.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const admins = await Admin.find(filter)
    .sort({ createdAt: -1 })
    .lean();

  return {
    success: true,
    message: "Administrators retrieved successfully",
    data: {
      administrators: admins.map((a) => ({
        _id: a._id.toString(),
        name: a.name,
        email: a.email,
        role: a.role,
        isActive: a.isActive,
        lastLoginAt: a.lastLoginAt,
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
      })),
      total: admins.length,
    },
  };
}

export async function createAdministrator(input: {
  name: string;
  email: string;
  password: string;
  role?: "ADMIN" | "SUPER_ADMIN";
  isActive?: boolean;
}) {
  const email = input.email.trim().toLowerCase();
  const existing = await Admin.findOne({ email }).lean();
  if (existing) {
    throw ApiError.conflict(
      "An administrator with this email already exists",
      "ADMIN_EMAIL_EXISTS",
    );
  }

  const passwordHash = await hashPassword(input.password);
  const admin = await Admin.create({
    name: input.name.trim(),
    email,
    passwordHash,
    role: input.role || "ADMIN",
    isActive: input.isActive ?? true,
  });

  return {
    success: true,
    message: "Administrator created successfully",
    data: {
      administrator: toPublicAdmin(admin),
    },
  };
}

export async function updateAdministrator(
  id: string,
  currentAdminId: string,
  input: {
    name?: string;
    email?: string;
    role?: "ADMIN" | "SUPER_ADMIN";
    isActive?: boolean;
    password?: string;
  },
) {
  const objectId = new mongoose.Types.ObjectId(id);
  const admin = await Admin.findById(objectId).select("+passwordHash");
  if (!admin) {
    throw ApiError.notFound("Administrator not found", "ADMIN_NOT_FOUND");
  }

  // Prevent self-deactivation or self-demotion if last super admin
  // Prevent administrators from deactivating
// or changing the role of their own account.
const isSelf = admin._id.toString() === currentAdminId;

if (isSelf && input.isActive === false) {
  throw ApiError.badRequest(
    "Cannot deactivate your own administrator account",
    "SELF_DEACTIVATION_PROHIBITED",
  );
}

if (
  isSelf &&
  input.role !== undefined &&
  input.role !== admin.role
) {
  throw ApiError.badRequest(
    "Cannot change your own administrator role",
    "SELF_ROLE_CHANGE_PROHIBITED",
  );
}

// Protect the last active super administrator
const removesSuperAdminAccess =
  admin.role === "SUPER_ADMIN" &&
  admin.isActive &&
  (
    input.isActive === false ||
    input.role === "ADMIN"
  );

if (removesSuperAdminAccess) {
  const activeSuperAdminCount = await Admin.countDocuments({
    role: "SUPER_ADMIN",
    isActive: true,
  });

  if (activeSuperAdminCount <= 1) {
    throw ApiError.badRequest(
      "Cannot deactivate or demote the last active super administrator",
      "LAST_SUPER_ADMIN_PROTECTION",
    );
  }
}

  if (input.email && input.email.trim().toLowerCase() !== admin.email) {
    const email = input.email.trim().toLowerCase();
    const existing = await Admin.findOne({ email, _id: { $ne: objectId } }).lean();
    if (existing) {
      throw ApiError.conflict(
        "An administrator with this email already exists",
        "ADMIN_EMAIL_EXISTS",
      );
    }
    admin.email = email;
  }

  if (input.name !== undefined) {
    admin.name = input.name.trim();
  }
  if (input.role !== undefined) {
    admin.role = input.role;
  }
  if (input.isActive !== undefined) {
    admin.isActive = input.isActive;
  }
  if (input.password) {
  admin.passwordHash = await hashPassword(input.password);
  admin.$inc("tokenVersion", 1);
}

  await admin.save();

  return {
    success: true,
    message: "Administrator updated successfully",
    data: {
      administrator: toPublicAdmin(admin),
    },
  };
}

export async function deleteAdministrator(id: string, currentAdminId: string) {
  const objectId = new mongoose.Types.ObjectId(id);
  const admin = await Admin.findById(objectId);
  if (!admin) {
    throw ApiError.notFound("Administrator not found", "ADMIN_NOT_FOUND");
  }

  if (admin._id.toString() === currentAdminId) {
    throw ApiError.badRequest("Cannot delete your own administrator account", "SELF_DELETE_PROHIBITED");
  }

  if (admin.role === "SUPER_ADMIN" && admin.isActive) {
    const activeSuperAdminCount = await Admin.countDocuments({
      role: "SUPER_ADMIN",
      isActive: true,
    });
    if (activeSuperAdminCount <= 1) {
      throw ApiError.badRequest(
        "Cannot delete the last active super administrator",
        "LAST_SUPER_ADMIN_PROTECTION",
      );
    }
  }

  await Admin.findByIdAndDelete(objectId);

  return {
    success: true,
    message: "Administrator deleted successfully",
    data: { deleted: true },
  };
}

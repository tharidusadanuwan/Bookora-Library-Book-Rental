
import User, { type UserDocument } from "../models/User.js";
import {
  hashPassword,
  comparePassword,
} from "../utils/password.js";
import { signToken } from "../utils/jwt.js";
import { ApiError } from "../utils/ApiError.js";

export interface RegistrationInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegistrationResult {
  user: {
    _id: string;
    name: string;
    email: string;
    createdAt: Date;
    updatedAt: Date;
  };
}

export interface LoginResult extends RegistrationResult {
  accessToken: string;
}

// Return safe customer information
function toPublicUser(user: UserDocument) {
  return {
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

// Customer registration
export async function registerCustomer(
  input: RegistrationInput,
): Promise<RegistrationResult> {
  const email = input.email.trim().toLowerCase();

  const existingUser = await User.findOne({ email })
    .select("_id")
    .lean();

  if (existingUser) {
    throw ApiError.conflict(
      "A customer with this email already exists",
      "EMAIL_ALREADY_EXISTS",
    );
  }

  const passwordHash = await hashPassword(input.password);

  try {
    const user = await User.create({
      name: input.name.trim(),
      email,
      passwordHash,
    });

    return {
      user: toPublicUser(user),
    };
  } catch (err) {
    const mongoError = err as {
      code?: number;
    };

    if (mongoError.code === 11000) {
      throw ApiError.conflict(
        "A customer with this email already exists",
        "EMAIL_ALREADY_EXISTS",
      );
    }

    throw err;
  }
}

// Customer login
export async function loginCustomer(
  input: LoginInput,
): Promise<LoginResult> {
  const email = input.email.trim().toLowerCase();

  const user = await User.findOne({ email })
    .select("+passwordHash");

  if (!user) {
    throw ApiError.unauthorized(
      "Invalid email or password",
      "INVALID_CREDENTIALS",
    );
  }

  const isPasswordValid = await comparePassword(
    input.password,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw ApiError.unauthorized(
      "Invalid email or password",
      "INVALID_CREDENTIALS",
    );
  }

  const accessToken = signToken({
    sub: user._id.toString(),
    email: user.email,
  });

  return {
    user: toPublicUser(user),
    accessToken,
  };
}

// Get authenticated customer profile
export async function getCurrentCustomer(
  userId: string,
): Promise<RegistrationResult> {
  if (!/^[0-9a-f]{24}$/i.test(userId)) {
    throw ApiError.unauthorized(
      "Invalid user identity",
      "TOKEN_INVALID",
    );
  }

  const user = await User.findById(userId);

  if (!user) {
    throw ApiError.unauthorized(
      "Customer account not found",
      "USER_NOT_FOUND",
    );
  }

  return {
    user: toPublicUser(user),
  };
}

// Update customer profile
export interface UpdateProfileInput {
  name: string;
  email: string;
}

export async function updateCustomerProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<RegistrationResult> {
  if (!/^[0-9a-f]{24}$/i.test(userId)) {
    throw ApiError.unauthorized(
      "Invalid user identity",
      "TOKEN_INVALID",
    );
  }

  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();

  if (!name) {
    throw ApiError.badRequest("Name is required", "VALIDATION_ERROR");
  }

  // Check if email is already taken by another user
  const existingUser = await User.findOne({
    email,
    _id: { $ne: userId },
  }).select("_id").lean();

  if (existingUser) {
    throw ApiError.conflict(
      "A customer with this email already exists",
      "EMAIL_ALREADY_EXISTS",
    );
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { name, email },
    { new: true, runValidators: true },
  );

  if (!user) {
    throw ApiError.unauthorized(
      "Customer account not found",
      "USER_NOT_FOUND",
    );
  }

  return {
    user: toPublicUser(user),
  };
}

// Change customer password
export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export async function changeCustomerPassword(
  userId: string,
  input: ChangePasswordInput,
): Promise<void> {
  if (!/^[0-9a-f]{24}$/i.test(userId)) {
    throw ApiError.unauthorized(
      "Invalid user identity",
      "TOKEN_INVALID",
    );
  }

  const user = await User.findById(userId).select("+passwordHash");

  if (!user) {
    throw ApiError.unauthorized(
      "Customer account not found",
      "USER_NOT_FOUND",
    );
  }

  const isCurrentPasswordValid = await comparePassword(
    input.currentPassword,
    user.passwordHash,
  );

  if (!isCurrentPasswordValid) {
    throw ApiError.unauthorized(
      "Current password is incorrect",
      "INVALID_CURRENT_PASSWORD",
    );
  }

  if (input.currentPassword === input.newPassword) {
    throw ApiError.badRequest(
      "New password must be different from current password",
      "PASSWORD_UNCHANGED",
    );
  }

  const passwordHash = await hashPassword(input.newPassword);

  // Increment tokenVersion to invalidate existing tokens
  user.passwordHash = passwordHash;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;

  await user.save();
}

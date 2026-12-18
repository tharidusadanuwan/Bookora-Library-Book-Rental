
import type { Admin } from "./auth.types";

export interface UpdateProfileInput {
  name: string;
  email: string;
}

export type UpdatedProfile = Pick<
  Admin,
  "_id" | "name" | "email" | "role"
>;

export interface UpdateProfileResponse {
  user: UpdatedProfile;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  requiresLogin: boolean;
}

export interface ChangePasswordFormData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

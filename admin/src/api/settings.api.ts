
import { apiRequest } from "./client";

import type { Admin } from "../types/auth.types";

import type {
  UpdateProfileInput,
  UpdateProfileResponse,
  ChangePasswordInput,
  ChangePasswordResponse,
} from "../types/settings.types";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const settingsApi = {
  // Get current administrator profile
  async getProfile(signal?: AbortSignal): Promise<Admin> {
    const result = await apiRequest<
      ApiResponse<{ user: Admin }>
    >("/admin/auth/me", {
      method: "GET",
      signal,
    });

    return result.data.user;
  },

  // Update administrator name and email
  async updateProfile(
    data: UpdateProfileInput,
  ): Promise<UpdateProfileResponse> {
    const result = await apiRequest<
      ApiResponse<UpdateProfileResponse>
    >("/admin/profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    });

    return result.data;
  },

  // Change administrator password
  async changePassword(
    data: ChangePasswordInput,
  ): Promise<ChangePasswordResponse> {
    const result = await apiRequest<
      ApiResponse<ChangePasswordResponse>
    >("/admin/password", {
      method: "PATCH",
      body: JSON.stringify(data),
    });

    return result.data;
  },
};

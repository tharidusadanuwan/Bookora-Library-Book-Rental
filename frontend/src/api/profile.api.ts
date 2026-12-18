import { apiClient, toApiError } from "./axios";

import type { Customer } from "./auth.api";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface ProfileResult {
  user: Customer;
}

export const profileApi = {
  async updateProfile(input: { name: string; email: string }) {
    try {
      const response = await apiClient.patch<
        ApiResponse<ProfileResult>
      >("/auth/profile", input);

      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async changePassword(input: {
    currentPassword: string;
    newPassword: string;
  }) {
    try {
      const response = await apiClient.patch<
        ApiResponse<null>
      >("/auth/password", input);

      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },
};
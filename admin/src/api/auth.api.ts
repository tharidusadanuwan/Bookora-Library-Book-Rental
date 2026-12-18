
import { apiRequest } from "./client";

import type {
  ApiResponse,
} from "../types/api.types";

import type {
  AdminLoginRequest,
  AdminLoginResponse,
  AdminMeResponse,
} from "../types/auth.types";

export const adminAuthApi = {
  login(
    credentials: AdminLoginRequest,
  ): Promise<ApiResponse<AdminLoginResponse>> {
    return apiRequest("/admin/auth/login", {
      method: "POST",
      authenticated: false,
      body: JSON.stringify(credentials),
    });
  },

  me(
    signal?: AbortSignal,
  ): Promise<ApiResponse<AdminMeResponse>> {
    return apiRequest("/admin/auth/me", {
      method: "GET",
      signal,
    });
  },
};

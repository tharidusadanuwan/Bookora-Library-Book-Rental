import axios, { type AxiosError } from "axios";

import { env } from "../config/env";
import { authSession } from "./auth.session";

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 10_000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT access token
apiClient.interceptors.request.use((config) => {
  const token = authSession.getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Handle expired or invalid sessions
apiClient.interceptors.response.use(
  (response) => response,

  (error) => {
    const status = error.response?.status;
    const url = error.config?.url;

    if (
      status === 401 &&
      url !== "/auth/login" &&
      url !== "/auth/register"
    ) {
      authSession.clear();
    }

    return Promise.reject(error);
  },
);

// Convert API errors into readable messages
export const toApiError = (error: unknown): Error => {
  if (axios.isAxiosError(error)) {
    const axiosError: AxiosError<{
      message?: string;
    }> = error;

    return new Error(
      axiosError.response?.data?.message ??
      axiosError.message,
    );
  }

  return error instanceof Error
    ? error
    : new Error("Unexpected error");
};
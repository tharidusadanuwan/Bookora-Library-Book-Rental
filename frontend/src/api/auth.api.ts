import { apiClient, toApiError } from "./axios";

export interface Customer {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface RegisterResult {
  user: Customer;
}

interface LoginResult {
  user: Customer;
  accessToken: string;
}

export const authApi = {
  async register(input: RegisterInput) {
    try {
      const response = await apiClient.post<
        ApiResponse<RegisterResult>
      >("/auth/register", input);

      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async login(input: LoginInput) {
    try {
      const response = await apiClient.post<
        ApiResponse<LoginResult>
      >("/auth/login", input);

      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async me(token: string) {
    try {
      const response = await apiClient.get<
        ApiResponse<RegisterResult>
      >("/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data;
    } catch (error) {
      throw toApiError(error);
    }
  },
};
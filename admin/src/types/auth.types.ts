export type AdminRole = "SUPER_ADMIN" | "ADMIN";

export interface Admin {
  _id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface AdminLoginResponse {
  user: Admin;
  accessToken: string;
}

export interface AdminMeResponse {
  user: Admin;
}
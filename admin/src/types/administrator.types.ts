
export type AdministratorRole = "SUPER_ADMIN" | "ADMIN";

export interface Administrator {
  _id: string;
  name: string;
  email: string;
  role: AdministratorRole;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdministratorListResponse {
  administrators: Administrator[];
  total: number;
}

export interface CreateAdministratorInput {
  name: string;
  email: string;
  password: string;
  role: AdministratorRole;
  isActive: boolean;
}

export interface UpdateAdministratorInput {
  name?: string;
  email?: string;
  password?: string;
  role?: AdministratorRole;
  isActive?: boolean;
}

export interface AdministratorFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: AdministratorRole;
  isActive: boolean;
}

export interface AdministratorStats {
  total: number;
  active: number;
  inactive: number;
}

export function getAdministratorRoleLabel(
  role: AdministratorRole,
): string {
  return role === "SUPER_ADMIN"
    ? "Super Admin"
    : "Administrator";
}

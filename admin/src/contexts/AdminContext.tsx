
import { createContext } from "react";

import type { Admin } from "../types/auth.types";

interface AdminContextType {
  admin: Admin | null;
  loading: boolean;
  isSuperAdmin: boolean;
  updateAdmin: (data: Partial<Admin>) => void;
}

export const AdminContext =
  createContext<AdminContextType | undefined>(undefined);

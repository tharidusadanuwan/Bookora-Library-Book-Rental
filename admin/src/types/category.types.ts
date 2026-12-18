
export interface Category {
  _id: string;
  name: string;
  slug: string;
  icon?: string;
  description?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryFormData {
  name: string;
  icon: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export type CategoryStatus =
  | "all"
  | "active"
  | "inactive";

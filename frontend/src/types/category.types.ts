
export interface Category {
  _id: string;
  name: string;
  slug: string;
  icon?: string;
  description?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryListResponse {
  success: boolean;
  message: string;
  data: {
    categories: Category[];
    total: number;
  };
}

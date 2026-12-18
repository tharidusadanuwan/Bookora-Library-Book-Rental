
import { apiClient, toApiError } from "./axios";

import type {
  Category,
  CategoryListResponse,
} from "../types/category.types";

export const categoryApi = {
  async getAll(signal?: AbortSignal): Promise<Category[]> {
    try {
      const response =
        await apiClient.get<CategoryListResponse>(
          "/categories",
          { signal },
        );

      const result = response.data;

      if (
        !result.success ||
        !Array.isArray(result.data?.categories)
      ) {
        throw new Error(
          result.message || "Invalid category response.",
        );
      }

      // Only display active categories to customers.
      return result.data.categories
        .filter((category) => category.isActive)
        .sort(
          (a, b) =>
            a.sortOrder - b.sortOrder ||
            a.name.localeCompare(b.name),
        );
    } catch (error) {
      throw toApiError(error);
    }
  },
};

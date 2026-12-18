
import { apiRequest } from "./client";

import type {
  Administrator,
  AdministratorListResponse,
  CreateAdministratorInput,
  UpdateAdministratorInput,
} from "../types/administrator.types";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

const ADMINISTRATOR_URL = "/admin/administrators";

export const administratorApi = {
  // Get all administrators
  async getAll(
    search?: string,
    signal?: AbortSignal,
  ): Promise<AdministratorListResponse> {
    const params = new URLSearchParams();

    if (search?.trim()) {
      params.set("search", search.trim());
    }

    const query = params.toString();

    const result = await apiRequest<
      ApiResponse<AdministratorListResponse>
    >(
      `${ADMINISTRATOR_URL}${query ? `?${query}` : ""}`,
      {
        method: "GET",
        signal,
      },
    );

    return result.data;
  },

  // Create administrator
  async create(
    data: CreateAdministratorInput,
  ): Promise<Administrator> {
    const result = await apiRequest<
      ApiResponse<{ administrator: Administrator }>
    >(ADMINISTRATOR_URL, {
      method: "POST",
      body: JSON.stringify(data),
    });

    return result.data.administrator;
  },

  // Update administrator
  async update(
    id: string,
    data: UpdateAdministratorInput,
  ): Promise<Administrator> {
    const result = await apiRequest<
      ApiResponse<{ administrator: Administrator }>
    >(
      `${ADMINISTRATOR_URL}/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );

    return result.data.administrator;
  },

  // Delete administrator
  async remove(id: string): Promise<void> {
    await apiRequest<
      ApiResponse<{ deleted: boolean }>
    >(
      `${ADMINISTRATOR_URL}/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      },
    );
  },
};

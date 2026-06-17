import { httpClient } from "../http/httpClient";

export type ApiImageStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export type ProjectImage = {
  image_id: string;
  project_id: string;
  user_id: string;
  file_name: string;
  original_url: string;
  processed_url: string | null;
  status: ApiImageStatus;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type PaginatedImagesResult = {
  data: ProjectImage[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export const imageService = {
  list(projectId: string, token: string, page = 1, limit = 50) {
    return httpClient<PaginatedImagesResult>(
      `/api/projects/${projectId}/images?page=${page}&limit=${limit}`,
      {
        token,
      },
    );
  },

  getOne(projectId: string, imageId: string, token: string) {
    return httpClient<{ data: ProjectImage }>(
      `/api/projects/${projectId}/images/${imageId}`,
      {
        token,
      },
    );
  },

  async remove(projectId: string, imageId: string, token: string) {
    await httpClient<null>(`/api/projects/${projectId}/images/${imageId}`, {
      method: "DELETE",
      token,
    });
  },
};

import { httpClient } from "../http/httpClient";
import type {
  Project,
  ProjectWithCounts,
  PaginatedResult,
  CreateProjectPayload,
  UpdateProjectPayload,
  ListProjectsQuery,
} from "./project.types";

export const projectService = {
  list(query: ListProjectsQuery = {}, token: string) {
    const params = new URLSearchParams();
    if (query.page) params.set("page", String(query.page));
    if (query.limit) params.set("limit", String(query.limit));

    const qs = params.toString();
    return httpClient<PaginatedResult<ProjectWithCounts>>(
      `/api/projects${qs ? `?${qs}` : ""}`,
      { token },
    );
  },

  getOne(id: string, token: string) {
    return httpClient<{ data: ProjectWithCounts }>(`/api/projects/${id}`, {
      token,
    });
  },

  create(payload: CreateProjectPayload, token: string) {
    return httpClient<{ message: string; data: Project }, CreateProjectPayload>(
      "/api/projects",
      {
        method: "POST",
        body: payload,
        token,
      },
    );
  },

  update(id: string, payload: UpdateProjectPayload, token: string) {
    return httpClient<{ message: string; data: Project }, UpdateProjectPayload>(
      `/api/projects/${id}`,
      {
        method: "PUT",
        body: payload,
        token,
      },
    );
  },

  remove(id: string, token: string) {
    return httpClient<void>(`/api/projects/${id}`, {
      method: "DELETE",
      token,
    });
  },
};
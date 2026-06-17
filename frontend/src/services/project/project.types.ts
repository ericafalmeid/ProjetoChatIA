export type Project = {
  id: string;
  user_id: string;
  name: string;
  category: string | null;
  created_at: string;
  updated_at: string;
};

export type ImageCount = {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
};

export type ProjectWithCounts = Project & {
  image_count?: ImageCount;
};

export type PaginatedResult<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type CreateProjectPayload = {
  name: string;
  category?: string | null;
};

export type UpdateProjectPayload = {
  name: string;
  category?: string | null;
};

export type ListProjectsQuery = {
  page?: number;
  limit?: number;
};

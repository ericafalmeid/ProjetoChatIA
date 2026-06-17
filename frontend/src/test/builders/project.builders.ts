import type {
  CreateProjectPayload,
  ImageCount,
  PaginatedResult,
  ProjectWithCounts,
  UpdateProjectPayload,
} from "../../services/project/project.types";

export function makeImageCount(
  overrides: Partial<ImageCount> = {},
): ImageCount {
  return {
    total: 5,
    pending: 1,
    processing: 1,
    completed: 2,
    failed: 1,
    ...overrides,
  };
}

export function makeProjectWithCounts(
  overrides: Partial<ProjectWithCounts> = {},
): ProjectWithCounts {
  return {
    id: "project-1",
    user_id: "user-1",
    name: "Instagram Campaign",
    category: "Marketing",
    created_at: "2026-05-10T12:00:00.000Z",
    updated_at: "2026-05-10T12:00:00.000Z",
    image_count: makeImageCount(),
    ...overrides,
  };
}

export function makeProject(
  overrides: Partial<ProjectWithCounts> = {},
): ProjectWithCounts {
  return makeProjectWithCounts(overrides);
}

export function makeProjects(
  projects: ProjectWithCounts[] = [makeProjectWithCounts()],
): ProjectWithCounts[] {
  return projects;
}

export function makePaginatedProjects(
  overrides: Partial<PaginatedResult<ProjectWithCounts>> = {},
): PaginatedResult<ProjectWithCounts> {
  const data = [makeProjectWithCounts()];

  return {
    data,
    total: data.length,
    page: 1,
    limit: 10,
    totalPages: 1,
    ...overrides,
  };
}

export function makeCreateProjectPayload(
  overrides: Partial<CreateProjectPayload> = {},
): CreateProjectPayload {
  return {
    name: "Instagram Campaign",
    category: "Marketing",
    ...overrides,
  };
}

export function makeUpdateProjectPayload(
  overrides: Partial<UpdateProjectPayload> = {},
): UpdateProjectPayload {
  return {
    name: "Updated Campaign",
    category: "Social Media",
    ...overrides,
  };
}

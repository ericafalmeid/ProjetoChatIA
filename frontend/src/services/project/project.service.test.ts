import { describe, it, expect, vi, beforeEach } from "vitest";
import { projectService } from "./project.service";
import * as httpClient from "../http/httpClient";
import {
  makeProjectWithCounts,
  makeCreateProjectPayload,
  makeUpdateProjectPayload,
  makeProject,
} from "../../test/builders/project.builders";

vi.mock("../http/httpClient");

const mockHttpClient = vi.mocked(httpClient.httpClient);
const TOKEN = "valid-token";

beforeEach(() => {
  mockHttpClient.mockReset();
});

describe("projectService.list", () => {
  it("should call GET /api/projects with token", async () => {
    const projects = [makeProjectWithCounts()];
    mockHttpClient.mockResolvedValueOnce({
      data: projects,
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });

    const result = await projectService.list({}, TOKEN);

    expect(mockHttpClient).toHaveBeenCalledWith(
      "/api/projects",
      expect.objectContaining({ token: TOKEN }),
    );
    expect(result.data).toEqual(projects);
  });

  it("should append query string when page and limit are provided", async () => {
    mockHttpClient.mockResolvedValueOnce({
      data: [],
      total: 0,
      page: 2,
      limit: 5,
      totalPages: 0,
    });

    await projectService.list({ page: 2, limit: 5 }, TOKEN);

    expect(mockHttpClient).toHaveBeenCalledWith(
      "/api/projects?page=2&limit=5",
      expect.objectContaining({ token: TOKEN }),
    );
  });
});

describe("projectService.getOne", () => {
  it("should call GET /api/projects/:id with token", async () => {
    const project = makeProjectWithCounts({ id: "proj-42" });
    mockHttpClient.mockResolvedValueOnce({ data: project });

    const result = await projectService.getOne("proj-42", TOKEN);

    expect(mockHttpClient).toHaveBeenCalledWith(
      "/api/projects/proj-42",
      expect.objectContaining({ token: TOKEN }),
    );
    expect(result.data).toEqual(project);
  });
});

describe("projectService.create", () => {
  it("should call POST /api/projects with payload and token", async () => {
    const payload = makeCreateProjectPayload();
    const created = makeProject();
    mockHttpClient.mockResolvedValueOnce({
      message: "Project created successfully",
      data: created,
    });

    const result = await projectService.create(payload, TOKEN);

    expect(mockHttpClient).toHaveBeenCalledWith(
      "/api/projects",
      expect.objectContaining({
        method: "POST",
        body: payload,
        token: TOKEN,
      }),
    );
    expect(result.data).toEqual(created);
  });
});

describe("projectService.update", () => {
  it("should call PUT /api/projects/:id with payload and token", async () => {
    const payload = makeUpdateProjectPayload();
    const updated = makeProject({ name: "Updated Project" });
    mockHttpClient.mockResolvedValueOnce({
      message: "Project updated successfully",
      data: updated,
    });

    const result = await projectService.update("proj-1", payload, TOKEN);

    expect(mockHttpClient).toHaveBeenCalledWith(
      "/api/projects/proj-1",
      expect.objectContaining({
        method: "PUT",
        body: payload,
        token: TOKEN,
      }),
    );
    expect(result.data).toEqual(updated);
  });
});

describe("projectService.remove", () => {
  it("should call DELETE /api/projects/:id with token", async () => {
    mockHttpClient.mockResolvedValueOnce(undefined);

    await projectService.remove("proj-1", TOKEN);

    expect(mockHttpClient).toHaveBeenCalledWith(
      "/api/projects/proj-1",
      expect.objectContaining({
        method: "DELETE",
        token: TOKEN,
      }),
    );
  });
});
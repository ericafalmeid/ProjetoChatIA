import { render, screen, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ProjectProvider, useProjects } from "./ProjectContext";
import { AuthProvider } from "./AuthContext";
import * as projectServiceModule from "../services/project/project.service";
import {
  makeProjectWithCounts,
  makeCreateProjectPayload,
  makeUpdateProjectPayload,
} from "../test/builders/project.builders";
import { makeAuthSession } from "../test/builders/auth.builders";
import { saveAuthSession } from "../services/auth/auth.storage";

vi.mock("../services/project/project.service", () => ({
  projectService: {
    list: vi.fn(),
    getOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const mockService = vi.mocked(projectServiceModule.projectService);

function ProjectConsumer() {
  const { projects, isLoading, error, createProject, updateProject, removeProject } =
    useProjects();

  return (
    <div>
      <p data-testid="loading">{isLoading ? "loading" : "idle"}</p>
      <p data-testid="error">{error ?? "no-error"}</p>
      <ul data-testid="projects">
        {projects.map((p) => (
          <li key={p.id} data-testid={`project-${p.id}`}>
            {p.name}
          </li>
        ))}
      </ul>
      <button
        onClick={() => createProject(makeCreateProjectPayload())}
      >
        Create
      </button>
      <button
        onClick={() => updateProject("proj-1", makeUpdateProjectPayload())}
      >
        Update
      </button>
      <button onClick={() => removeProject("proj-1")}>Remove</button>
    </div>
  );
}

function renderWithProviders() {
  saveAuthSession(makeAuthSession({ token: "valid-token" }));

  return render(
    <AuthProvider>
      <ProjectProvider>
        <ProjectConsumer />
      </ProjectProvider>
    </AuthProvider>,
  );
}

beforeEach(() => {
  mockService.list.mockResolvedValue({
    data: [],
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });
});

describe("ProjectContext", () => {
  it("should fetch projects on mount and display them", async () => {
    const projects = [
      makeProjectWithCounts({ id: "proj-1", name: "Project A" }),
      makeProjectWithCounts({ id: "proj-2", name: "Project B" }),
    ];
    mockService.list.mockResolvedValueOnce({
      data: projects,
      total: 2,
      page: 1,
      limit: 10,
      totalPages: 1,
    });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByTestId("project-proj-1")).toHaveTextContent("Project A");
      expect(screen.getByTestId("project-proj-2")).toHaveTextContent("Project B");
    });
  });

  it("should show error when fetchProjects fails", async () => {
    mockService.list.mockRejectedValueOnce(new Error("Network error"));

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByTestId("error")).toHaveTextContent("Network error");
    });
  });

  it("should add new project to list after createProject", async () => {
    const newProject = makeProjectWithCounts({ id: "proj-new", name: "Test Project" });
    mockService.create.mockResolvedValueOnce({
      message: "Project created successfully",
      data: newProject,
    });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("idle");
    });

    await act(async () => {
      screen.getByRole("button", { name: /create/i }).click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("project-proj-new")).toHaveTextContent("Test Project");
    });
  });

  it("should update project in list after updateProject", async () => {
    const original = makeProjectWithCounts({ id: "proj-1", name: "Old Name" });
    const updated = makeProjectWithCounts({ id: "proj-1", name: "Updated Project" });

    mockService.list.mockResolvedValueOnce({
      data: [original],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });
    mockService.update.mockResolvedValueOnce({
      message: "Project updated successfully",
      data: updated,
    });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByTestId("project-proj-1")).toHaveTextContent("Old Name");
    });

    await act(async () => {
      screen.getByRole("button", { name: /update/i }).click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("project-proj-1")).toHaveTextContent("Updated Project");
    });
  });

  it("should remove project from list after removeProject", async () => {
    const project = makeProjectWithCounts({ id: "proj-1", name: "To Remove" });

    mockService.list.mockResolvedValueOnce({
      data: [project],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });
    mockService.remove.mockResolvedValueOnce(undefined);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByTestId("project-proj-1")).toBeInTheDocument();
    });

    await act(async () => {
      screen.getByRole("button", { name: /remove/i }).click();
    });

    await waitFor(() => {
      expect(screen.queryByTestId("project-proj-1")).not.toBeInTheDocument();
    });
  });

  it("should throw when useProjects is used outside ProjectProvider", () => {
    const originalConsoleError = console.error;
    console.error = () => undefined;

    expect(() => render(<ProjectConsumer />)).toThrow(
      "useProjects must be used inside <ProjectProvider>",
    );

    console.error = originalConsoleError;
  });
});
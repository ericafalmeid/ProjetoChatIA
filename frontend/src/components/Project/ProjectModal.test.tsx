import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NewProjectModal } from "./ProjectModal";
import { makeProjectWithCounts } from "../../test/builders/project.builders";

const mockCreateProject = vi.fn();

vi.mock("../../context/ProjectContext", () => ({
  useProjects: () => ({
    createProject: mockCreateProject,
    projects: [],
    isLoading: false,
    error: null,
    fetchProjects: vi.fn(),
    updateProject: vi.fn(),
    removeProject: vi.fn(),
  }),
}));

function renderModal(props: Partial<React.ComponentProps<typeof NewProjectModal>> = {}) {
  const onClose = vi.fn();
  const onSuccess = vi.fn();

  render(
    <NewProjectModal
      isOpen={true}
      onClose={onClose}
      onSuccess={onSuccess}
      {...props}
    />,
  );

  return { onClose, onSuccess };
}

beforeEach(() => {
  mockCreateProject.mockReset();
});

describe("ProjectModal", () => {
  it("should not render when isOpen is false", () => {
    renderModal({ isOpen: false });
    expect(screen.queryByText("New Project")).not.toBeInTheDocument();
  });

  it("should render form fields when open", () => {
    renderModal();
    expect(screen.getByText("New Project")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/instagram campaign/i)).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("should show validation error when name is empty", async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole("button", { name: /create project/i }));

    expect(screen.getByText("Project name is required.")).toBeInTheDocument();
    expect(mockCreateProject).not.toHaveBeenCalled();
  });

  it("should call createProject with name and category on submit", async () => {
    const user = userEvent.setup();
    const newProject = makeProjectWithCounts({ id: "proj-new", name: "My Campaign" });
    mockCreateProject.mockResolvedValueOnce(newProject);

    const { onClose, onSuccess } = renderModal();

    await user.type(screen.getByPlaceholderText(/instagram campaign/i), "My Campaign");
    await user.selectOptions(screen.getByRole("combobox"), "Social Media");
    await user.click(screen.getByRole("button", { name: /create project/i }));

    await waitFor(() => {
      expect(mockCreateProject).toHaveBeenCalledWith({
        name: "My Campaign",
        category: "Social Media",
      });
      expect(onSuccess).toHaveBeenCalledWith("proj-new");
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("should call createProject with null category when none selected", async () => {
    const user = userEvent.setup();
    const newProject = makeProjectWithCounts({ id: "proj-new", name: "No Category" });
    mockCreateProject.mockResolvedValueOnce(newProject);

    renderModal();

    await user.type(screen.getByPlaceholderText(/instagram campaign/i), "No Category");
    await user.click(screen.getByRole("button", { name: /create project/i }));

    await waitFor(() => {
      expect(mockCreateProject).toHaveBeenCalledWith({
        name: "No Category",
        category: null,
      });
    });
  });

  it("should show error message when createProject fails", async () => {
    const user = userEvent.setup();
    mockCreateProject.mockRejectedValueOnce(new Error("Server error"));

    renderModal();

    await user.type(screen.getByPlaceholderText(/instagram campaign/i), "My Project");
    await user.click(screen.getByRole("button", { name: /create project/i }));

    await waitFor(() => {
      expect(screen.getByText("Server error")).toBeInTheDocument();
    });
  });

  it("should close modal when cancel button is clicked", async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.click(screen.getByRole("button", { name: /cancel/i }));

    expect(onClose).toHaveBeenCalled();
  });

  it("should close modal when clicking backdrop", async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.click(document.querySelector(".fixed.inset-0")!);

    expect(onClose).toHaveBeenCalled();
  });

  it("should submit on Enter key", async () => {
    const user = userEvent.setup();
    const newProject = makeProjectWithCounts({ name: "Enter Project" });
    mockCreateProject.mockResolvedValueOnce(newProject);

    renderModal();

    await user.type(screen.getByPlaceholderText(/instagram campaign/i), "Enter Project");
    await user.keyboard("{Enter}");

    await waitFor(() => {
      expect(mockCreateProject).toHaveBeenCalled();
    });
  });
});
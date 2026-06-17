import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { EditProjectModal } from "./EditProjectModal";
import { makeProjectWithCounts } from "../../test/builders/project.builders";

const mockUpdateProject = vi.fn();

vi.mock("../../context/ProjectContext", () => ({
  useProjects: () => ({
    updateProject: mockUpdateProject,
    projects: [],
    isLoading: false,
    error: null,
    fetchProjects: vi.fn(),
    createProject: vi.fn(),
    removeProject: vi.fn(),
  }),
}));

function renderModal(
  props: Partial<React.ComponentProps<typeof EditProjectModal>> = {},
) {
  const onClose = vi.fn();
  const onSuccess = vi.fn();

  render(
    <EditProjectModal
      isOpen={true}
      onClose={onClose}
      projectId="proj-1"
      initialName="My Project"
      initialCategory="Social Media"
      onSuccess={onSuccess}
      {...props}
    />,
  );

  return { onClose, onSuccess };
}

beforeEach(() => {
  mockUpdateProject.mockReset();
});

describe("EditProjectModal", () => {
  it("should not render when isOpen is false", () => {
    renderModal({ isOpen: false });
    expect(screen.queryByText("Edit Project")).not.toBeInTheDocument();
  });

  it("should render with pre-filled name and category", () => {
    renderModal();
    expect(screen.getByText("Edit Project")).toBeInTheDocument();
    expect(screen.getByDisplayValue("My Project")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Social Media")).toBeInTheDocument();
  });

  it("should show validation error when name is cleared", async () => {
    const user = userEvent.setup();
    renderModal();

    await user.clear(screen.getByDisplayValue("My Project"));
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(screen.getByText("Project name is required.")).toBeInTheDocument();
    expect(mockUpdateProject).not.toHaveBeenCalled();
  });

  it("should call updateProject with new name and category on submit", async () => {
    const user = userEvent.setup();
    const updated = makeProjectWithCounts({ name: "Updated Name", category: "Marketing" });
    mockUpdateProject.mockResolvedValueOnce(updated);

    const { onClose, onSuccess } = renderModal();

    await user.clear(screen.getByDisplayValue("My Project"));
    await user.type(screen.getByPlaceholderText(/instagram campaign/i), "Updated Name");
    await user.selectOptions(screen.getByRole("combobox"), "Marketing");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mockUpdateProject).toHaveBeenCalledWith("proj-1", {
        name: "Updated Name",
        category: "Marketing",
      });
      expect(onSuccess).toHaveBeenCalledWith({
        name: "Updated Name",
        category: "Marketing",
      });
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("should show error message when updateProject fails", async () => {
    const user = userEvent.setup();
    mockUpdateProject.mockRejectedValueOnce(new Error("Update failed"));

    renderModal();

    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(screen.getByText("Update failed")).toBeInTheDocument();
    });
  });

  it("should close modal when cancel is clicked", async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();

    await user.click(screen.getByRole("button", { name: /cancel/i }));

    expect(onClose).toHaveBeenCalled();
  });

  it("should reset fields to initial values when reopened", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <EditProjectModal
        isOpen={true}
        onClose={vi.fn()}
        projectId="proj-1"
        initialName="My Project"
        initialCategory="Social Media"
      />,
    );

    await user.clear(screen.getByDisplayValue("My Project"));
    await user.type(screen.getByPlaceholderText(/instagram campaign/i), "Changed");

    rerender(
      <EditProjectModal
        isOpen={false}
        onClose={vi.fn()}
        projectId="proj-1"
        initialName="My Project"
        initialCategory="Social Media"
      />,
    );

    rerender(
      <EditProjectModal
        isOpen={true}
        onClose={vi.fn()}
        projectId="proj-1"
        initialName="My Project"
        initialCategory="Social Media"
      />,
    );

    expect(screen.getByDisplayValue("My Project")).toBeInTheDocument();
  });

    it("should submit on Enter key", async () => {
    const user = userEvent.setup();
    const updated = makeProjectWithCounts({ name: "My Project" });
    mockUpdateProject.mockResolvedValueOnce(updated);

    renderModal();

    const input = screen.getByDisplayValue("My Project");
    await user.click(input);
    await user.keyboard("{Enter}");

    await waitFor(() => {
        expect(mockUpdateProject).toHaveBeenCalled();
    });
    });
});
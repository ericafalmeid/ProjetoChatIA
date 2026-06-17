import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import { projectService } from "../services/project/project.service";
import type {
  ProjectWithCounts,
  CreateProjectPayload,
  UpdateProjectPayload,
} from "../services/project/project.types";
import { useAuth } from "./AuthContext"; // adjust path if needed

type ProjectContextValue = {
  projects: ProjectWithCounts[];
  isLoading: boolean;
  error: string | null;
  fetchProjects: () => Promise<void>;
  createProject: (payload: CreateProjectPayload) => Promise<ProjectWithCounts>;
  updateProject: (
    id: string,
    payload: UpdateProjectPayload,
  ) => Promise<ProjectWithCounts>;
  removeProject: (id: string) => Promise<void>;
};

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [projects, setProjects] = useState<ProjectWithCounts[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await projectService.list({}, token);
      setProjects(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects");
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  const createProject = useCallback(
    async (payload: CreateProjectPayload): Promise<ProjectWithCounts> => {
      if (!token) throw new Error("Not authenticated");
      const response = await projectService.create(payload, token);
      const newProject = response.data as ProjectWithCounts;
      setProjects((prev) => [newProject, ...prev]);
      return newProject;
    },
    [token],
  );

  const updateProject = useCallback(
    async (
      id: string,
      payload: UpdateProjectPayload,
    ): Promise<ProjectWithCounts> => {
      if (!token) throw new Error("Not authenticated");
      const response = await projectService.update(id, payload, token);
      const updated = response.data as ProjectWithCounts;
      setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
      return updated;
    },
    [token],
  );

  const removeProject = useCallback(
    async (id: string): Promise<void> => {
      if (!token) throw new Error("Not authenticated");
      await projectService.remove(id, token);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    },
    [token],
  );

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return (
    <ProjectContext.Provider
      value={{
        projects,
        isLoading,
        error,
        fetchProjects,
        createProject,
        updateProject,
        removeProject,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProjects() {
  const ctx = useContext(ProjectContext);
  if (!ctx) {
    throw new Error("useProjects must be used inside <ProjectProvider>");
  }
  return ctx;
}
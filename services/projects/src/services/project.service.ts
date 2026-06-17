import {
  ProjectRepository,
  Project,
  ProjectWithCounts,
  PaginatedResult,
} from '../repositories/project.repository.js';

export class ProjectService {
  static async listProjects(
    userId: string,
    page: number,
    limit: number
  ): Promise<PaginatedResult<ProjectWithCounts>> {
    return ProjectRepository.findAllByUser(userId, page, limit);
  }

  static async getProject(
    id: string,
    userId: string
  ): Promise<ProjectWithCounts> {
    const project = await ProjectRepository.findById(id);

    if (!project) {
      throw Object.assign(new Error('Project not found'), { statusCode: 404 });
    }

    if (project.user_id !== userId) {
      throw Object.assign(new Error('Access forbidden'), { statusCode: 403 });
    }

    return project;
  }

  static async createProject(
    userId: string,
    name: string,
    category: string | null
  ): Promise<Project> {
    return ProjectRepository.create(userId, name, category);
  }

  static async updateProject(
    id: string,
    userId: string,
    name: string,
    category: string | null
  ): Promise<Project> {
    const project = await ProjectRepository.findById(id);

    if (!project) {
      throw Object.assign(new Error('Project not found'), { statusCode: 404 });
    }

    if (project.user_id !== userId) {
      throw Object.assign(new Error('Access forbidden'), { statusCode: 403 });
    }

    return ProjectRepository.update(id, name, category);
  }

  static async deleteProject(id: string, userId: string): Promise<void> {
    const project = await ProjectRepository.findById(id);

    if (!project) {
      throw Object.assign(new Error('Project not found'), { statusCode: 404 });
    }

    if (project.user_id !== userId) {
      throw Object.assign(new Error('Access forbidden'), { statusCode: 403 });
    }

    await ProjectRepository.delete(id);
  }
}

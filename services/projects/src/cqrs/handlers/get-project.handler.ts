import { ProjectRepository } from "../../repositories/project.repository.js";
import type { GetProjectQuery } from "../queries/get-project.query.js";

export class GetProjectHandler {
  static async execute(query: GetProjectQuery) {
    const project = await ProjectRepository.findById(query.id);

    if (!project) {
      throw Object.assign(new Error("Project not found"), { statusCode: 404 });
    }

    if (project.user_id !== query.userId) {
      throw Object.assign(new Error("Access forbidden"), { statusCode: 403 });
    }

    return project;
  }
}

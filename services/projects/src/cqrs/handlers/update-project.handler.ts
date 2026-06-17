import { ProjectRepository } from "../../repositories/project.repository.js";
import type { UpdateProjectCommand } from "../commands/update-project.command.js";

export class UpdateProjectHandler {
  static async execute(command: UpdateProjectCommand) {
    const project = await ProjectRepository.findCommandById(command.id);

    if (!project) {
      throw Object.assign(new Error("Project not found"), { statusCode: 404 });
    }

    if (project.user_id !== command.userId) {
      throw Object.assign(new Error("Access forbidden"), { statusCode: 403 });
    }

    return ProjectRepository.update(command.id, command.name, command.category);
  }
}

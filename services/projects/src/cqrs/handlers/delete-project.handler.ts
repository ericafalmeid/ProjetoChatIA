import { ProjectRepository } from "../../repositories/project.repository.js";
import type { DeleteProjectCommand } from "../commands/delete-project.command.js";

export class DeleteProjectHandler {
  static async execute(command: DeleteProjectCommand) {
    const project = await ProjectRepository.findCommandById(command.id);

    if (!project) {
      throw Object.assign(new Error("Project not found"), { statusCode: 404 });
    }

    if (project.user_id !== command.userId) {
      throw Object.assign(new Error("Access forbidden"), { statusCode: 403 });
    }

    await ProjectRepository.delete(command.id);
  }
}

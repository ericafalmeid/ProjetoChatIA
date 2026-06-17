import { ProjectRepository } from "../../repositories/project.repository.js";
import type { CreateProjectCommand } from "../commands/create-project.command.js";

export class CreateProjectHandler {
  static async execute(command: CreateProjectCommand) {
    return ProjectRepository.create(
      command.userId,
      command.name,
      command.category,
    );
  }
}

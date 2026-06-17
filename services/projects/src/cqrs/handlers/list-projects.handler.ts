import { ProjectRepository } from "../../repositories/project.repository.js";
import type { ListProjectsQuery } from "../queries/list-projects.query.js";

export class ListProjectsHandler {
  static async execute(query: ListProjectsQuery) {
    return ProjectRepository.findAllByUser(
      query.userId,
      query.page,
      query.limit,
    );
  }
}

import { ImageRepository } from "../../repositories/image.repository.js";
import type { ListUserHistoryQuery } from "../queries/list-user-history.query.js";

export class ListUserHistoryHandler {
  static async execute(query: ListUserHistoryQuery) {
    return ImageRepository.listByUser(
      query.userId,
      query.page,
      query.limit,
      query.status,
      query.projectId,
      query.search,
      query.sortBy,
      query.sortOrder,
    );
  }
}

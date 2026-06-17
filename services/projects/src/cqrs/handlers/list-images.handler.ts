import { ImageRepository } from "../../repositories/image.repository.js";
import type { ListImagesQuery } from "../queries/list-images.query.js";

export class ListImagesHandler {
  static async execute(query: ListImagesQuery) {
    return ImageRepository.listByProject(
      query.projectId,
      query.userId,
      query.page,
      query.limit,
    );
  }
}

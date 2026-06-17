import { ImageRepository } from "../../repositories/image.repository.js";
import { GetImageQuery } from "../queries/get-image.query.js";

export class GetImageHandler {
  static async execute(query: GetImageQuery) {
    const image = await ImageRepository.findById(
      query.projectId,
      query.imageId,
      query.userId,
    );

    if (!image) {
      throw Object.assign(new Error("Image not found"), { statusCode: 404 });
    }

    return image;
  }
}

import { ImageRepository } from "../../repositories/image.repository.js";
import type { DeleteImageCommand } from "../commands/delete-image.command.js";

export class DeleteImageHandler {
  static async execute(command: DeleteImageCommand) {
    const deleted = await ImageRepository.softDelete(
      command.projectId,
      command.imageId,
      command.userId,
    );

    if (!deleted) {
      throw Object.assign(new Error("Image not found"), { statusCode: 404 });
    }
  }
}

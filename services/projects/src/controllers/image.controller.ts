import type { Request, Response } from "express";
import Joi from "joi";
import { handleServiceError } from "../helpers/http.helper.js";
import { ListImagesHandler } from "../cqrs/handlers/list-images.handler.js";
import { GetImageHandler } from "../cqrs/handlers/get-image.handler.js";
import { DeleteImageHandler } from "../cqrs/handlers/delete-image.handler.js";

const listImagesQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.userId) {
    throw Object.assign(new Error("Authentication token is required."), {
      statusCode: 401,
    });
  }

  return req.user.userId;
}

export class ImageController {
  static async list(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = listImagesQuerySchema.validate(req.query);

      if (error) {
        res.status(400).json({ error: error.details[0].message });
        return;
      }

      const result = await ListImagesHandler.execute({
        projectId: String(req.params.projectId),
        userId: getAuthenticatedUserId(req),
        page: value.page as number,
        limit: value.limit as number,
      });

      res.status(200).json(result);
    } catch (error) {
      handleServiceError(res, error);
    }
  }

  static async getOne(req: Request, res: Response): Promise<void> {
    try {
      const image = await GetImageHandler.execute({
        projectId: String(req.params.projectId),
        imageId: String(req.params.imageId),
        userId: getAuthenticatedUserId(req),
      });

      res.status(200).json({ data: image });
    } catch (error) {
      handleServiceError(res, error);
    }
  }

  static async remove(req: Request, res: Response): Promise<void> {
    try {
      await DeleteImageHandler.execute({
        projectId: String(req.params.projectId),
        imageId: String(req.params.imageId),
        userId: getAuthenticatedUserId(req),
      });

      res.status(204).send();
    } catch (error) {
      handleServiceError(res, error);
    }
  }
}

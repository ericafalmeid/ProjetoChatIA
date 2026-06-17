import { Request, Response } from "express";
import Joi from "joi";
import { ListUserHistoryHandler } from "../cqrs/handlers/list-user-history.handler.js";

const listHistorySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid("PENDING", "PROCESSING", "COMPLETED", "FAILED").optional(),
  projectId: Joi.string().uuid().optional(),
  search: Joi.string().allow("").optional(),
  sortBy: Joi.string().valid("created_at", "file_name", "status").optional(),
  sortOrder: Joi.string().valid("asc", "desc", "ASC", "DESC").optional(),
});

export class HistoryController {
  static async list(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = listHistorySchema.validate(req.query);

      if (error) {
        res.status(400).json({ error: error.details[0].message });
        return;
      }

      // @ts-ignore - set by authMiddleware
      const userId = req.user.userId;

      const result = await ListUserHistoryHandler.execute({
        userId,
        page: value.page,
        limit: value.limit,
        status: value.status,
        projectId: value.projectId,
        search: value.search,
        sortBy: value.sortBy,
        sortOrder: value.sortOrder,
      });

      res.status(200).json(result);
    } catch (error) {
      console.error("Error listing user history:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
}

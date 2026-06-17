import { Request, Response } from "express";
import {
  createProjectSchema,
  updateProjectSchema,
  listProjectsQuerySchema,
} from "../dtos/project.dto.js";
import { handleServiceError } from "../helpers/http.helper.js";
import { CreateProjectHandler } from "../cqrs/handlers/create-project.handler.js";
import { UpdateProjectHandler } from "../cqrs/handlers/update-project.handler.js";
import { DeleteProjectHandler } from "../cqrs/handlers/delete-project.handler.js";
import { ListProjectsHandler } from "../cqrs/handlers/list-projects.handler.js";
import { GetProjectHandler } from "../cqrs/handlers/get-project.handler.js";

export class ProjectController {
  static async list(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = listProjectsQuerySchema.validate(req.query);

      if (error) {
        res.status(400).json({ error: error.details[0].message });
        return;
      }

      const result = await ListProjectsHandler.execute({
        userId: req.user!.userId,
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
      const project = await GetProjectHandler.execute({
        id: String(req.params.id),
        userId: req.user!.userId,
      });

      res.status(200).json({ data: project });
    } catch (error) {
      handleServiceError(res, error);
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = createProjectSchema.validate(req.body);

      if (error) {
        res.status(400).json({ error: error.details[0].message });
        return;
      }

      const project = await CreateProjectHandler.execute({
        userId: req.user!.userId,
        name: value.name,
        category: value.category ?? null,
      });

      res.status(201).json({
        message: "Project created successfully",
        data: project,
      });
    } catch (error) {
      handleServiceError(res, error);
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = updateProjectSchema.validate(req.body);

      if (error) {
        res.status(400).json({ error: error.details[0].message });
        return;
      }

      const project = await UpdateProjectHandler.execute({
        id: String(req.params.id),
        userId: req.user!.userId,
        name: value.name,
        category: value.category ?? null,
      });

      res.status(200).json({
        message: "Project updated successfully",
        data: project,
      });
    } catch (error) {
      handleServiceError(res, error);
    }
  }

  static async remove(req: Request, res: Response): Promise<void> {
    try {
      await DeleteProjectHandler.execute({
        id: String(req.params.id),
        userId: req.user!.userId,
      });

      res.status(204).send();
    } catch (error) {
      handleServiceError(res, error);
    }
  }
}

import { pool } from "../db/db.js";

export interface Project {
  id: string;
  user_id: string;
  name: string;
  category: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface ImageCount {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
}

export interface ProjectWithCounts extends Project {
  image_count: ImageCount;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

type ProjectReadRow = {
  project_id: string;
  user_id: string;
  name: string;
  category: string | null;
  image_total: number;
  pending_count: number;
  processing_count: number;
  completed_count: number;
  failed_count: number;
  created_at: Date;
  updated_at: Date;
};

function mapReadRow(row: ProjectReadRow): ProjectWithCounts {
  return {
    id: row.project_id,
    user_id: row.user_id,
    name: row.name,
    category: row.category,
    created_at: row.created_at,
    updated_at: row.updated_at,
    image_count: {
      total: Number(row.image_total),
      pending: Number(row.pending_count),
      processing: Number(row.processing_count),
      completed: Number(row.completed_count),
      failed: Number(row.failed_count),
    },
  };
}

export class ProjectRepository {
  static async findAllByUser(
    userId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ProjectWithCounts>> {
    const offset = (page - 1) * limit;

    const countResult = await pool.query<{ count: string }>(
      "SELECT COUNT(*) FROM project_read_models WHERE user_id = $1",
      [userId],
    );

    const total = Number(countResult.rows[0].count);

    const result = await pool.query<ProjectReadRow>(
      `SELECT
         project_id,
         user_id,
         name,
         category,
         image_total,
         pending_count,
         processing_count,
         completed_count,
         failed_count,
         created_at,
         updated_at
       FROM project_read_models
       WHERE user_id = $1
       ORDER BY last_activity_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset],
    );

    return {
      data: result.rows.map(mapReadRow),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async findById(id: string): Promise<ProjectWithCounts | undefined> {
    const result = await pool.query<ProjectReadRow>(
      `SELECT
         project_id,
         user_id,
         name,
         category,
         image_total,
         pending_count,
         processing_count,
         completed_count,
         failed_count,
         created_at,
         updated_at
       FROM project_read_models
       WHERE project_id = $1`,
      [id],
    );

    const row = result.rows[0];

    if (!row) {
      return undefined;
    }

    return mapReadRow(row);
  }

  static async findCommandById(id: string): Promise<Project | undefined> {
    const result = await pool.query<Project>(
      "SELECT * FROM projects WHERE id = $1",
      [id],
    );

    return result.rows[0];
  }

  static async create(
    userId: string,
    name: string,
    category: string | null,
  ): Promise<Project> {
    const result = await pool.query<Project>(
      `INSERT INTO projects (user_id, name, category)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [userId, name, category ?? null],
    );

    const project = result.rows[0];

    await this.upsertReadModel(project);

    return project;
  }

  static async update(
    id: string,
    name: string,
    category: string | null,
  ): Promise<Project> {
    const result = await pool.query<Project>(
      `UPDATE projects
       SET name = $1, category = $2
       WHERE id = $3
       RETURNING *`,
      [name, category ?? null, id],
    );

    const project = result.rows[0];

    await this.upsertReadModel(project);

    return project;
  }

  static async delete(id: string): Promise<void> {
    await pool.query("DELETE FROM projects WHERE id = $1", [id]);
    await pool.query("DELETE FROM project_read_models WHERE project_id = $1", [
      id,
    ]);
    await pool.query("DELETE FROM image_read_models WHERE project_id = $1", [
      id,
    ]);
  }

  static async upsertReadModel(project: Project): Promise<void> {
    await pool.query(
      `INSERT INTO project_read_models (
         project_id,
         user_id,
         name,
         category,
         created_at,
         updated_at,
         last_activity_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
       ON CONFLICT (project_id) DO UPDATE SET
         name = EXCLUDED.name,
         category = EXCLUDED.category,
         updated_at = EXCLUDED.updated_at,
         last_activity_at = CURRENT_TIMESTAMP`,
      [
        project.id,
        project.user_id,
        project.name,
        project.category,
        project.created_at,
        project.updated_at,
      ],
    );
  }
}

import { pool } from "../db/db.js";
import { getPresignedUrl } from "../../../../shared/minioStorage.service.js";

export type ImageStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface ProjectImage {
  image_id: string;
  project_id: string;
  user_id: string;
  file_name: string;
  original_url: string;
  processed_url: string | null;
  status: ImageStatus;
  metadata: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
  project_name?: string;
}

export interface PaginatedImagesResult {
  data: ProjectImage[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProjectImageWithProjectName extends ProjectImage {
  project_name: string;
}

export interface PaginatedUserImagesResult {
  data: ProjectImageWithProjectName[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
async function applyPresignedUrls(image: ProjectImage): Promise<ProjectImage> {
  const originalObjectName =
    typeof image.original_url === "string" ? image.original_url : null;

  const processedObjectName =
    typeof image.processed_url === "string" ? image.processed_url : null;

  return {
    ...image,
    original_url:
      (await getPresignedUrl(originalObjectName)) || image.original_url,
    processed_url: processedObjectName
      ? (await getPresignedUrl(processedObjectName)) || image.processed_url
      : null,
  };
}

export class ImageRepository {
  static async listByProject(
    projectId: string,
    userId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedImagesResult> {
    const offset = (page - 1) * limit;

    const countResult = await pool.query<{ count: string }>(
      `SELECT COUNT(*)
       FROM image_read_models
       WHERE project_id = $1
       AND user_id = $2
       AND deleted_at IS NULL`,
      [projectId, userId],
    );

    const total = Number(countResult.rows[0].count);

    const result = await pool.query<ProjectImage>(
      `SELECT
         image_id,
         project_id,
         user_id,
         file_name,
         original_url,
         processed_url,
         status,
         metadata,
         created_at,
         updated_at,
         deleted_at
       FROM image_read_models
       WHERE project_id = $1
       AND user_id = $2
       AND deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [projectId, userId, limit, offset],
    );

    const data = await Promise.all(result.rows.map(applyPresignedUrls));

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async listByUser(
    userId: string,
    page: number,
    limit: number,
    status?: string,
    projectId?: string,
    search?: string,
    sortBy: string = 'created_at',
    sortOrder: string = 'DESC',
  ): Promise<PaginatedUserImagesResult> {
    const offset = (page - 1) * limit;

    const queryParams: any[] = [userId];
    let whereClause = `WHERE i.user_id = $1 AND i.deleted_at IS NULL`;

    if (status) {
      queryParams.push(status);
      whereClause += ` AND i.status = $${queryParams.length}`;
    }

    if (projectId) {
      queryParams.push(projectId);
      whereClause += ` AND i.project_id = $${queryParams.length}`;
    }

    if (search) {
      queryParams.push(`%${search}%`);
      whereClause += ` AND i.file_name ILIKE $${queryParams.length}`;
    }

    const countResult = await pool.query<{ count: string }>(
      `SELECT COUNT(*)
       FROM image_read_models i
       ${whereClause}`,
      queryParams,
    );

    const total = Number(countResult.rows[0].count);

    const validSortFields = ['created_at', 'file_name', 'status', 'project_name'];
    const safeSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const orderPrefix = safeSortBy === 'project_name' ? 'p' : 'i';

    const result = await pool.query<ProjectImageWithProjectName>(
      `SELECT
         i.image_id,
         i.project_id,
         i.user_id,
         i.file_name,
         i.original_url,
         i.processed_url,
         i.status,
         i.metadata,
         i.created_at,
         i.updated_at,
         i.deleted_at,
         p.name AS project_name
       FROM image_read_models i
       JOIN project_read_models p ON i.project_id = p.project_id
       ${whereClause}
       ORDER BY ${orderPrefix}.${safeSortBy} ${safeSortOrder}
       LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`,
      [...queryParams, limit, offset],
    );

    return {
      data: result.rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }


  static async findById(
    projectId: string,
    imageId: string,
    userId: string,
  ): Promise<ProjectImage | undefined> {
    const result = await pool.query<ProjectImage>(
      `SELECT
         image_id,
         project_id,
         user_id,
         file_name,
         original_url,
         processed_url,
         status,
         metadata,
         created_at,
         updated_at,
         deleted_at
       FROM image_read_models
       WHERE project_id = $1
       AND image_id = $2
       AND user_id = $3
       AND deleted_at IS NULL`,
      [projectId, imageId, userId],
    );

    const image = result.rows[0];

    if (!image) {
      return undefined;
    }

    return applyPresignedUrls(image);
  }

  static async softDelete(
    projectId: string,
    imageId: string,
    userId: string,
  ): Promise<boolean> {
    const result = await pool.query<{ project_id: string }>(
      `UPDATE images
       SET deleted_at = CURRENT_TIMESTAMP
       WHERE project_id = $1
       AND id = $2
       AND user_id = $3
       AND deleted_at IS NULL
       RETURNING project_id`,
      [projectId, imageId, userId],
    );

    const deletedImage = result.rows[0];

    if (!deletedImage) {
      return false;
    }

    await pool.query(
      `UPDATE image_read_models
       SET deleted_at = CURRENT_TIMESTAMP
       WHERE project_id = $1
       AND image_id = $2
       AND user_id = $3
       AND deleted_at IS NULL`,
      [projectId, imageId, userId],
    );

    await this.refreshProjectCounters(projectId);

    return true;
  }

  private static async refreshProjectCounters(
    projectId: string,
  ): Promise<void> {
    await pool.query(
      `UPDATE project_read_models
       SET
         image_total = stats.total,
         pending_count = stats.pending,
         processing_count = stats.processing,
         completed_count = stats.completed,
         failed_count = stats.failed,
         last_activity_at = CURRENT_TIMESTAMP
       FROM (
         SELECT
           COUNT(*)::INTEGER AS total,
           COUNT(*) FILTER (WHERE status = 'PENDING')::INTEGER AS pending,
           COUNT(*) FILTER (WHERE status = 'PROCESSING')::INTEGER AS processing,
           COUNT(*) FILTER (WHERE status = 'COMPLETED')::INTEGER AS completed,
           COUNT(*) FILTER (WHERE status = 'FAILED')::INTEGER AS failed
         FROM images
         WHERE project_id = $1
         AND deleted_at IS NULL
       ) stats
       WHERE project_read_models.project_id = $1`,
      [projectId],
    );
  }
}

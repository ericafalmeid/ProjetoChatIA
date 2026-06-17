import { pool } from "./postgres.js";

async function ensureProjectReadModel(projectId) {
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
    SELECT
      id,
      user_id,
      name,
      category,
      created_at,
      updated_at,
      CURRENT_TIMESTAMP
    FROM projects
    WHERE id = $1
    ON CONFLICT (project_id) DO NOTHING`,
    [projectId],
  );
}

async function refreshProjectCounters(projectId) {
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

export async function createPendingImage(payload) {
  await ensureProjectReadModel(payload.projectId);

  const result = await pool.query(
    `INSERT INTO images (
      id,
      project_id,
      user_id,
      file_name,
      stored_file_name,
      mime_type,
      file_size,
      original_url,
      processed_url,
      status,
      metadata
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NULL, 'PENDING', $9::jsonb)
    RETURNING *`,
    [
      payload.imageId,
      payload.projectId,
      payload.userId,
      payload.fileName,
      payload.storedFileName,
      payload.mimeType,
      payload.fileSize,
      payload.originalUrl,
      JSON.stringify(payload.metadata || {}),
    ],
  );

  const image = result.rows[0];

  await pool.query(
    `INSERT INTO image_read_models (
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
    )
    VALUES ($1, $2, $3, $4, $5, NULL, 'PENDING', $6::jsonb, $7, $8, NULL)
    ON CONFLICT (image_id) DO UPDATE SET
      status = EXCLUDED.status,
      metadata = EXCLUDED.metadata,
      updated_at = EXCLUDED.updated_at,
      deleted_at = NULL`,
    [
      image.id,
      image.project_id,
      image.user_id,
      image.file_name,
      image.original_url,
      JSON.stringify(image.metadata || {}),
      image.created_at,
      image.updated_at,
    ],
  );

  await refreshProjectCounters(payload.projectId);

  return image;
}

export async function markImageProcessing(imageId, metadata) {
  const result = await pool.query(
    `UPDATE images
     SET
       status = 'PROCESSING',
       metadata = metadata || $2::jsonb
     WHERE id = $1
     AND deleted_at IS NULL
     RETURNING *`,
    [imageId, JSON.stringify(metadata || {})],
  );

  const image = result.rows[0];

  if (!image) {
    throw new Error("Image not found");
  }

  await pool.query(
    `UPDATE image_read_models
     SET
       status = 'PROCESSING',
       metadata = metadata || $2::jsonb,
       updated_at = CURRENT_TIMESTAMP
     WHERE image_id = $1
     AND deleted_at IS NULL`,
    [imageId, JSON.stringify(metadata || {})],
  );

  await refreshProjectCounters(image.project_id);

  return image;
}

export async function markImageCompleted(imageId, processedUrl, metadata) {
  const result = await pool.query(
    `UPDATE images
     SET
       status = 'COMPLETED',
       processed_url = $2,
       metadata = metadata || $3::jsonb
     WHERE id = $1
     AND deleted_at IS NULL
     RETURNING *`,
    [imageId, processedUrl, JSON.stringify(metadata || {})],
  );

  const image = result.rows[0];

  if (!image) {
    throw new Error("Image not found");
  }

  await pool.query(
    `UPDATE image_read_models
     SET
       status = 'COMPLETED',
       processed_url = $2,
       metadata = metadata || $3::jsonb,
       updated_at = CURRENT_TIMESTAMP
     WHERE image_id = $1
     AND deleted_at IS NULL`,
    [imageId, processedUrl, JSON.stringify(metadata || {})],
  );

  await refreshProjectCounters(image.project_id);

  return image;
}

export async function markImageFailed(imageId, metadata) {
  const result = await pool.query(
    `UPDATE images
     SET
       status = 'FAILED',
       metadata = metadata || $2::jsonb
     WHERE id = $1
     AND deleted_at IS NULL
     RETURNING *`,
    [imageId, JSON.stringify(metadata || {})],
  );

  const image = result.rows[0];

  if (!image) {
    throw new Error("Image not found");
  }

  await pool.query(
    `UPDATE image_read_models
     SET
       status = 'FAILED',
       metadata = metadata || $2::jsonb,
       updated_at = CURRENT_TIMESTAMP
     WHERE image_id = $1
     AND deleted_at IS NULL`,
    [imageId, JSON.stringify(metadata || {})],
  );

  await refreshProjectCounters(image.project_id);

  return image;
}

export async function softDeleteImage(imageId, userId) {
  const result = await pool.query(
    `UPDATE images
     SET deleted_at = CURRENT_TIMESTAMP
     WHERE id = $1
     AND user_id = $2
     AND deleted_at IS NULL
     RETURNING *`,
    [imageId, userId],
  );

  const image = result.rows[0];

  if (!image) {
    return null;
  }

  await pool.query(
    `UPDATE image_read_models
     SET deleted_at = CURRENT_TIMESTAMP
     WHERE image_id = $1
     AND user_id = $2
     AND deleted_at IS NULL`,
    [imageId, userId],
  );

  await refreshProjectCounters(image.project_id);

  return image;
}

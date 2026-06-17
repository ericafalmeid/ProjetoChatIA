import { Request, Response } from 'express';
import { pool } from '../db/db.js';

export class AdminController {
  static async getMetrics(req: Request, res: Response): Promise<void> {
    try {
      // total users
      const usersQuery = await pool.query('SELECT COUNT(*) FROM users');
      const totalUsers = parseInt(usersQuery.rows[0].count, 10);

      // images processed by status
      const statusQuery = await pool.query(`
        SELECT status, COUNT(*) 
        FROM images 
        GROUP BY status
      `);
      
      const imagesByStatus = statusQuery.rows.reduce((acc, row) => {
        acc[row.status] = parseInt(row.count, 10);
        return acc;
      }, {} as Record<string, number>);

      const successfulImages = imagesByStatus['COMPLETED'] || 0;
      const failedImages = imagesByStatus['FAILED'] || 0;
      const pendingImages = imagesByStatus['PENDING'] || 0;
      const processingImages = imagesByStatus['PROCESSING'] || 0;
      const totalImages = successfulImages + failedImages + pendingImages + processingImages;

      // average processing time (for completed images)
      // updated_at is when it finished, created_at is when it started
      const avgTimeQuery = await pool.query(`
        SELECT AVG(EXTRACT(EPOCH FROM (updated_at - created_at))) as avg_processing_time_seconds
        FROM images
        WHERE status = 'COMPLETED'
      `);
      const averageProcessingTimeSeconds = parseFloat(avgTimeQuery.rows[0].avg_processing_time_seconds || '0');

      // error rates
      const totalProcessed = successfulImages + failedImages;
      const errorRate = totalProcessed > 0 ? (failedImages / totalProcessed) * 100 : 0;

      res.status(200).json({
        totalUsers,
        images: {
          total: totalImages,
          successful: successfulImages,
          failed: failedImages,
          pending: pendingImages,
          processing: processingImages
        },
        averageProcessingTimeSeconds: Number(averageProcessingTimeSeconds.toFixed(2)),
        errorRatePercentage: Number(errorRate.toFixed(2))
      });
    } catch (error) {
      console.error('[AdminController] Error fetching metrics:', error);
      res.status(500).json({
        code: 'INTERNAL_SERVER_ERROR',
        error: 'Failed to fetch global metrics.'
      });
    }
  }
}

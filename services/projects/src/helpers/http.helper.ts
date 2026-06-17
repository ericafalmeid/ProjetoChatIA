import { Response } from 'express';

export interface ServiceError extends Error {
  statusCode?: number;
}

export function handleServiceError(res: Response, error: unknown): void {
  if (error instanceof Error) {
    const err = error as ServiceError;
    const statusCode = err.statusCode;

    if (statusCode && statusCode >= 400 && statusCode < 500) {
      res.status(statusCode).json({ error: err.message });
      return;
    }
  }

  console.error('[ProjectController] Unexpected error:', error);
  res.status(500).json({ error: 'Internal server error' });
}

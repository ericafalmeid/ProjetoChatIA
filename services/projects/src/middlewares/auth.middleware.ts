import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { TokenPayload } from '../types/express.js';

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ 
      code: 'TOKEN_REQUIRED',
      error: 'Authentication token is required.' 
    });
    return;
  }

  const token = authHeader.split(' ')[1];
  
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('[CRITICAL] JWT_SECRET is not defined in the environment variables!');
    res.status(500).json({ 
      code: 'INTERNAL_SERVER_ERROR',
      error: 'Internal configuration error.' 
    });
    return;
  }

  try {
    const payload = jwt.verify(token, secret) as TokenPayload;
    
    req.user = payload;
    
    return next();
  } catch (error: unknown) {
    if (error instanceof jwt.TokenExpiredError) {
       res.status(401).json({ 
        code: 'TOKEN_EXPIRED',
        error: 'Your session has expired. Please log in again.' 
      });
      return;
    }

    if (error instanceof jwt.JsonWebTokenError) {
       res.status(401).json({ 
        code: 'INVALID_TOKEN',
        error: 'Invalid or malformed token.' 
      });
       return;
    }

    console.error('[Auth] Unexpected error:', error);
    res.status(401).json({ 
      code: 'AUTHENTICATION_FAILED',
      error: 'Authentication failed.' 
    });
  }
}
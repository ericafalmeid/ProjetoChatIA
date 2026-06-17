import "express";

export type TokenPayload = {
  userId: string;
  role: string;
  email: string;
  iat?: number;
  exp?: number;
};

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

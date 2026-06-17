import { Router, Request, Response, NextFunction } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { AdminController } from "../controllers/admin.controller.js";

const router = Router();

// Middleware to check if user is admin
const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({
      code: 'FORBIDDEN',
      error: 'You do not have permission to access this resource.'
    });
    return;
  }
  next();
};

router.use(authMiddleware);
router.use(requireAdmin);

router.get("/metrics", AdminController.getMetrics);

export default router;

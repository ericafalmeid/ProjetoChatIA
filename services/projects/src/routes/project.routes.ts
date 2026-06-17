import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { ProjectController } from "../controllers/project.controller.js";
import { ImageController } from "../controllers/image.controller.js";
import { HistoryController } from "../controllers/history.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/:projectId/images", ImageController.list);
router.get("/:projectId/images/:imageId", ImageController.getOne);
router.delete("/:projectId/images/:imageId", ImageController.remove);

router.get("/history", HistoryController.list);

router.get("/", ProjectController.list);
router.get("/:id", ProjectController.getOne);
router.post("/", ProjectController.create);
router.put("/:id", ProjectController.update);
router.delete("/:id", ProjectController.remove);

export default router;

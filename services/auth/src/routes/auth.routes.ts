import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/register', AuthController.register);
router.post('/login', AuthController.login);

router.put('/users/me', authMiddleware, AuthController.updateProfile);
router.delete('/users/me', authMiddleware, AuthController.deleteAccount);

export default router;

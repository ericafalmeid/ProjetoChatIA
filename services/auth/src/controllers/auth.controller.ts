import { Request, Response } from 'express';
import Joi from 'joi';
import { AuthService } from '../services/auth.service.js';

const registerSchema = Joi.object({
  name: Joi.string().min(3).max(255).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(255).required()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const updateProfileSchema = Joi.object({
  name: Joi.string().min(3).max(255).optional(),
  email: Joi.string().email().optional(),
  currentPassword: Joi.string().optional(),
  newPassword: Joi.string().min(6).max(255).optional()
}).with('newPassword', 'currentPassword');

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = registerSchema.validate(req.body);
      if (error) {
        res.status(400).json({ error: error.details[0].message });
        return;
      }

      const { name, email, password } = value;
      const user = await AuthService.registerUser(name, email, password);

      res.status(201).json({
        message: 'User registered successfully',
        user
      });
    } catch (error: unknown) {
      if (error instanceof Error && error.message === 'Email already registered') {
        res.status(409).json({ error: error.message });
      } else {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Internal server error' });
      }
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = loginSchema.validate(req.body);
      if (error) {
        res.status(400).json({ error: error.details[0].message });
        return;
      }

      const { email, password } = value;
      const { token } = await AuthService.loginUser(email, password);
      console.log(`[AuthService] Login bem-sucedido para o usuário: ${email}`);

      res.status(200).json({
        message: 'Login successful',
        token
      });
    } catch (error: unknown) {
      if (error instanceof Error && error.message === 'Invalid credentials') {
        res.status(401).json({ error: error.message });
      } else {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
      }
    }
  }

  static async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ error: 'User not authenticated' });
        return;
      }

      const { error, value } = updateProfileSchema.validate(req.body);
      if (error) {
        res.status(400).json({ error: error.details[0].message });
        return;
      }

      const { name, email, currentPassword, newPassword } = value;

      if (!name && !email && !newPassword) {
        res.status(400).json({ error: 'No data to update' });
        return;
      }

      const updatedUser = await AuthService.updateProfile(userId, {
        name,
        email,
        currentPassword,
        newPassword
      });

      res.status(200).json({
        message: 'Profile updated successfully',
        user: updatedUser
      });
    } catch (error: unknown) {
      if (error instanceof Error) {
        if (error.message === 'User not found') {
          res.status(404).json({ error: error.message });
          return;
        }
        if (error.message === 'Email already in use') {
          res.status(409).json({ error: error.message });
          return;
        }
        if (error.message === 'Invalid current password') {
          res.status(401).json({ error: error.message });
          return;
        }
      }
      console.error('Update profile error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  static async deleteAccount(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({ error: 'User not authenticated' });
        return;
      }

      await AuthService.deleteAccount(userId);

      res.status(200).json({
        message: 'Account deleted successfully'
      });
    } catch (error: unknown) {
      if (error instanceof Error && error.message === 'User not found') {
        res.status(404).json({ error: error.message });
        return;
      }
      console.error('Delete account error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}

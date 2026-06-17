import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/user.repository.js';

const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key_pixpro';
const JWT_EXPIRES_IN = '1d';

export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  created_at: Date;
  updated_at: Date;
}

export class AuthService {
  static async registerUser(
    name: string,
    email: string,
    passwordPlain: string
  ): Promise<Omit<User, 'password_hash' | 'updated_at'>> {
    const existingUser = await UserRepository.findByEmail(email);
    if (existingUser) {
      throw new Error('Email already registered');
    }

    const passwordHash = await bcrypt.hash(passwordPlain, SALT_ROUNDS);
    const user = await UserRepository.create(name, email, passwordHash);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
    };
  }

  static async loginUser(
    email: string,
    passwordPlain: string
  ): Promise<{ token: string; user: Pick<User, 'id' | 'name' | 'email' | 'role'> }> {
    const user = await UserRepository.findByEmail(email);
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(passwordPlain, user.password_hash);
    if (!isMatch) {
      throw new Error('Invalid credentials');
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  static async updateProfile(
    userId: string,
    data: {
      name?: string;
      email?: string;
      currentPassword?: string;
      newPassword?: string;
    }
  ): Promise<Omit<User, 'password_hash'>> {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    let passwordHash = user.password_hash;

    if (data.newPassword) {
      if (!data.currentPassword) {
        throw new Error('Current password is required to set a new password');
      }
      const isMatch = await bcrypt.compare(data.currentPassword, user.password_hash);
      if (!isMatch) {
        throw new Error('Invalid current password');
      }
      passwordHash = await bcrypt.hash(data.newPassword, SALT_ROUNDS);
    }

    let email = user.email;
    if (data.email && data.email !== user.email) {
      const existingUser = await UserRepository.findByEmail(data.email);
      if (existingUser) {
        throw new Error('Email already in use');
      }
      email = data.email;
    }

    const name = data.name || user.name;

    const updatedUser = await UserRepository.update(userId, name, email, passwordHash);

    return {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      created_at: updatedUser.created_at,
      updated_at: updatedUser.updated_at
    };
  }

  static async deleteAccount(userId: string): Promise<void> {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    await UserRepository.delete(userId);
  }
}

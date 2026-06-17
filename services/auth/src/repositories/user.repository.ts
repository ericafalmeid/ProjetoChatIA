import { pool } from '../db/db.js';
import { User } from '../services/auth.service.js';

export class UserRepository {
  static async findByEmail(email: string): Promise<User | undefined> {
    const result = await pool.query<User>(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  }

  static async create(
    name: string,
    email: string,
    passwordHash: string
  ): Promise<Pick<User, 'id' | 'name' | 'email' | 'role' | 'created_at'>> {
    const result = await pool.query<User>(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash]
    );
    return result.rows[0];
  }

  static async findById(id: string): Promise<User | undefined> {
    const result = await pool.query<User>(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async update(
    id: string,
    name: string,
    email: string,
    passwordHash: string
  ): Promise<Pick<User, 'id' | 'name' | 'email' | 'role' | 'created_at' | 'updated_at'>> {
    const result = await pool.query<User>(
      `UPDATE users
       SET name = $1, email = $2, password_hash = $3
       WHERE id = $4
       RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, passwordHash, id]
    );
    return result.rows[0];
  }

  static async delete(id: string): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM project_read_models WHERE user_id = $1', [id]);
      await client.query('DELETE FROM image_read_models WHERE user_id = $1', [id]);
      await client.query('DELETE FROM users WHERE id = $1', [id]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

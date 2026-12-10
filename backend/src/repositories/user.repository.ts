import type Database from 'better-sqlite3';
import crypto from 'node:crypto';
import type { PublicUser, User, UserRole } from '../models/types';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapRowToUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export class UserRepository {
  constructor(private readonly db: Database.Database) {}

  findByEmail(email: string): User | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email.trim().toLowerCase()) as UserRow | undefined;

    return row ? mapRowToUser(row) : null;
  }

  findById(id: string): User | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? mapRowToUser(row) : null;
  }

  create(data: { name: string; email: string; passwordHash: string; role?: UserRole }): User {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const role: UserRole = data.role ?? 'user';
    const normalizedEmail = data.email.trim().toLowerCase();

    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(id, data.name.trim(), normalizedEmail, data.passwordHash, role, createdAt);

    return {
      id,
      name: data.name.trim(),
      email: normalizedEmail,
      passwordHash: data.passwordHash,
      role,
      createdAt,
    };
  }
}

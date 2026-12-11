import mongoose from 'mongoose';
import { mapDocToUser } from '../db/mappers';
import { UserModel } from '../models/schemas';
import type { User, UserRole } from '../models/types';

export class UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const doc = await UserModel.findOne({ email: email.trim().toLowerCase() }).lean().exec();
    return doc ? mapDocToUser(doc) : null;
  }

  async findById(id: string): Promise<User | null> {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }
    const doc = await UserModel.findById(id).lean().exec();
    return doc ? mapDocToUser(doc) : null;
  }

  async create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: UserRole;
  }): Promise<User> {
    const doc = await UserModel.create({
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      passwordHash: data.passwordHash,
      role: data.role ?? 'user',
    });

    return mapDocToUser(doc.toObject());
  }
}

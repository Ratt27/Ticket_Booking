import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { toPublicUser } from '../db/mappers';
import type { JwtUserPayload, PublicUser } from '../models/types';
import { UserRepository } from '../repositories/user.repository';
import { ConflictError, UnauthorizedError } from '../utils/errors';

const BCRYPT_ROUNDS = 10;

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  constructor(private readonly userRepository: UserRepository) {}

  async register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    const existing = await this.userRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await this.userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'user',
    });

    const publicUser = toPublicUser(user);
    return {
      token: this.signToken(publicUser),
      user: publicUser,
    };
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const user = await this.userRepository.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const publicUser = toPublicUser(user);
    return {
      token: this.signToken(publicUser),
      user: publicUser,
    };
  }

  async verifyToken(token: string): Promise<PublicUser> {
    try {
      const payload = jwt.verify(token, env.jwtSecret) as JwtUserPayload;
      const user = await this.userRepository.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedError('User no longer exists');
      }
      return toPublicUser(user);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }

  private signToken(user: PublicUser): string {
    const payload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  }
}

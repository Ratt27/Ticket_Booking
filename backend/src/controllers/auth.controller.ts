import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../models/types';
import type { AuthService } from '../services/auth.service';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
  email: z.string().trim().email('A valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

const loginSchema = z.object({
  email: z.string().trim().email('A valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const parsed = registerSchema.parse(req.body);
    const result = await this.authService.register(parsed);
    res.status(201).json(result);
  };

  login = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const parsed = loginSchema.parse(req.body);
    const result = await this.authService.login(parsed);
    res.status(200).json(result);
  };

  me = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    res.status(200).json({ user: req.user });
  };
}

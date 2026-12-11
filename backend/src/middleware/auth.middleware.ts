import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../models/types';
import type { AuthService } from '../services/auth.service';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export function createAuthMiddleware(authService: AuthService) {
  async function authenticate(
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): Promise<void> {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or invalid Authorization header'));
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Authentication token is required'));
      return;
    }

    try {
      req.user = await authService.verifyToken(token);
      next();
    } catch (error) {
      next(error);
    }
  }

  function requireAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }
    if (req.user.role !== 'admin') {
      next(new ForbiddenError('Admin access is required for this action'));
      return;
    }
    next();
  }

  return { authenticate, requireAdmin };
}

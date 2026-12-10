import { Router, type RequestHandler } from 'express';
import type { AuthController } from '../controllers/auth.controller';
import { asyncHandler } from '../middleware/error.middleware';

export function createAuthRouter(
  authController: AuthController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.post('/register', asyncHandler(authController.register));
  router.post('/login', asyncHandler(authController.login));
  router.get('/me', authenticate, asyncHandler(authController.me));

  return router;
}

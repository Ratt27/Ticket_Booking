import cors from 'cors';
import express, { type Express } from 'express';
import type Database from 'better-sqlite3';
import { AuthController } from './controllers/auth.controller';
import { createAuthMiddleware } from './middleware/auth.middleware';
import { errorMiddleware } from './middleware/error.middleware';
import { UserRepository } from './repositories/user.repository';
import { createAuthRouter } from './routes/auth.routes';
import { AuthService } from './services/auth.service';

export function createApp(db: Database.Database): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const userRepository = new UserRepository(db);
  const authService = new AuthService(userRepository);
  const { authenticate } = createAuthMiddleware(authService);
  const authController = new AuthController(authService);

  app.use('/api/auth', createAuthRouter(authController, authenticate));

  app.use(errorMiddleware);

  return app;
}

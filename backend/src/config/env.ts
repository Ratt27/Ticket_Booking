import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production-eventhub-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  databasePath:
    process.env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data', 'database.sqlite'),
};

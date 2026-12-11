import { createApp } from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './db/database';
import { seedDatabase } from './db/seed';

async function bootstrap(): Promise<void> {
  await connectDatabase(env.mongoUri);
  await seedDatabase();

  const app = createApp();

  const server = app.listen(env.port, () => {
    console.log(`EventHub API server running on http://localhost:${env.port} (MongoDB connected)`);
  });

  const shutdown = () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

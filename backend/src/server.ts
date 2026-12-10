import { createApp } from './app';
import { env } from './config/env';
import { initDatabase } from './db/database';
import { seedDatabase } from './db/seed';

async function bootstrap(): Promise<void> {
  const db = initDatabase(env.databasePath);
  await seedDatabase(db);

  const app = createApp(db);

  const server = app.listen(env.port, () => {
    console.log(`EventHub API server running on http://localhost:${env.port}`);
  });

  const shutdown = () => {
    server.close(() => {
      db.close();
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

import { app } from './app';
import { env } from './config/env';
import { dataSource } from './database/dataSource';

async function startServer(): Promise<void> {
  await dataSource.initialize();
  app.listen(env.PORT, () => {
    console.info(`Server listening on port ${env.PORT}`);
  });
}

startServer().catch((error: unknown) => {
  console.error(
    'Failed to start server:',
    error instanceof Error ? error.name : 'UnknownError',
  );
  process.exitCode = 1;
});

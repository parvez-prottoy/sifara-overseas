import { serve } from '@hono/node-server';
import { app } from './app.js';
import { env } from './config/env.js';
import { disconnectPrisma } from './lib/prisma.js';

const server = serve(
  {
    fetch: app.fetch,
    port: env.PORT,
  },
  (info) => {
    console.log(
      `sifara-overseas-api listening on http://localhost:${info.port} (${env.NODE_ENV})`,
    );
  },
);

let isShuttingDown = false;

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log(`Received ${signal}. Starting graceful shutdown...`);

  try {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });

    await disconnectPrisma();
    console.log('Graceful shutdown completed.');
    process.exit(0);
  } catch (error) {
    console.error(
      'Error during graceful shutdown:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    process.exit(1);
  }
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

import { Hono } from 'hono';
import { getPrismaClient, isDatabaseConfigured } from '../lib/prisma.js';

export const healthRoutes = new Hono();

healthRoutes.get('/', (c) => {
  return c.json(
    {
      status: 'ok',
      service: 'sifara-overseas-api',
    },
    200,
  );
});

healthRoutes.get('/ready', async (c) => {
  if (!isDatabaseConfigured()) {
    return c.json(
      {
        status: 'not_ready',
        checks: {
          database: 'not_configured',
        },
      },
      503,
    );
  }

  try {
    const prisma = getPrismaClient();
    await prisma.$queryRaw`SELECT 1`;

    return c.json(
      {
        status: 'ready',
        checks: {
          database: 'connected',
        },
      },
      200,
    );
  } catch {
    return c.json(
      {
        status: 'not_ready',
        checks: {
          database: 'unavailable',
        },
      },
      503,
    );
  }
});

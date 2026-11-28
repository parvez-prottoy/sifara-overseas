import { PrismaNeon } from '@prisma/adapter-neon';
import { env } from '../config/env.js';
import { PrismaClient } from '../generated/prisma/client.js';

type GlobalWithPrisma = typeof globalThis & {
  __sifaraPrisma?: PrismaClient;
};

const globalForPrisma = globalThis as GlobalWithPrisma;

let prismaInstance: PrismaClient | undefined = globalForPrisma.__sifaraPrisma;
let disconnectPromise: Promise<void> | undefined;

/**
 * Returns whether a database connection string is configured.
 */
export function isDatabaseConfigured(): boolean {
  return Boolean(env.DATABASE_URL);
}

/**
 * Lazily initializes and returns the singleton PrismaClient instance.
 * Throws a safe configuration error if DATABASE_URL is not set.
 */
export function getPrismaClient(): PrismaClient {
  if (prismaInstance) {
    return prismaInstance;
  }

  if (!env.DATABASE_URL) {
    throw new Error(
      'Database is not configured: DATABASE_URL environment variable is missing',
    );
  }

  const adapter = new PrismaNeon({
    connectionString: env.DATABASE_URL,
  });

  const client = new PrismaClient({ adapter });
  prismaInstance = client;

  if (env.NODE_ENV !== 'production') {
    globalForPrisma.__sifaraPrisma = client;
  }

  return client;
}

/**
 * Safely disconnects PrismaClient if it was initialized.
 * Idempotent across repeated or concurrent shutdown calls.
 */
export async function disconnectPrisma(): Promise<void> {
  if (disconnectPromise) {
    return disconnectPromise;
  }

  const client = prismaInstance ?? globalForPrisma.__sifaraPrisma;
  if (!client) {
    return;
  }

  disconnectPromise = (async () => {
    try {
      await client.$disconnect();
    } finally {
      prismaInstance = undefined;
      delete globalForPrisma.__sifaraPrisma;
      disconnectPromise = undefined;
    }
  })();

  return disconnectPromise;
}

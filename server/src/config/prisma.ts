import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

function createPrismaClient() {
  const basePrisma = new PrismaClient({
    datasources: {
      db: {
        url: env.DATABASE_URL,
      },
    },
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

  return basePrisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          let attempts = 0;
          const maxRetries = 3;
          while (attempts < maxRetries) {
            try {
              return await query(args);
            } catch (error: any) {
              attempts++;
              const errorStr = (error?.message || '') + (error?.stack || '');
              const isTransientDbDrop =
                errorStr.includes('57P01') ||
                errorStr.includes('terminating connection') ||
                errorStr.includes('administrator command') ||
                errorStr.includes('Connection closed');

              if (isTransientDbDrop && attempts < maxRetries) {
                console.warn(
                  `⚠️ [Prisma Auto-Retry] ${model}.${operation} caught transient disconnect (57P01 / scale-to-zero). Retrying attempt ${attempts}/${maxRetries} in ${attempts * 200}ms...`
                );
                await new Promise((resolve) => setTimeout(resolve, attempts * 200));
                continue;
              }
              throw error;
            }
          }
        },
      },
    },
  });
}

const globalForPrisma = globalThis as unknown as { prisma: ReturnType<typeof createPrismaClient> };

export const prisma = globalForPrisma.prisma || createPrismaClient();

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

/**
 * Robust retry handler for complex custom transactions and operations
 */
export async function withPrismaRetry<T>(
  operation: () => Promise<T>,
  retries = 3,
  delayMs = 800
): Promise<T> {
  let attempt = 0;
  while (attempt < retries) {
    try {
      return await operation();
    } catch (error: any) {
      attempt++;
      console.warn(`[Prisma Retry] Attempt ${attempt}/${retries} failed: ${error.message}`);
      if (attempt >= retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    }
  }
  throw new Error('Prisma retry limit exceeded');
}



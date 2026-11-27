import 'dotenv/config';
import dns from 'dns';
import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

// Prefer IPv4 first to avoid Windows IPv6 resolution timeouts to cloud databases
dns.setDefaultResultOrder('ipv4first');

function createPrismaClient() {
  const basePrisma = new PrismaClient({
    datasources: {
      db: {
        url: env.DATABASE_URL,
      },
    },
    // Use event-based logging to intercept engine disconnects gracefully
    log: [
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'warn' },
    ],
  });

  // Intercept engine-level connection errors
  basePrisma.$on('error' as never, (e: any) => {
    const errorStr = typeof e === 'string' ? e : e?.message || JSON.stringify(e);
    const isTransientDbDrop =
      errorStr.includes('57P01') ||
      errorStr.includes('terminating connection') ||
      errorStr.includes('administrator command') ||
      errorStr.includes('Connection closed');

    if (isTransientDbDrop) {
      console.log(
        'ℹ️ [Prisma / Neon] Serverless DB entered standby or closed idle connection (57P01). Reconnecting automatically on next query.'
      );
      return;
    }
    console.error('❌ [Prisma Error]:', e?.message || e);
  });

  basePrisma.$on('warn' as never, (e: any) => {
    const warnStr = typeof e === 'string' ? e : e?.message || JSON.stringify(e);
    if (warnStr.includes('57P01') || warnStr.includes('terminating connection')) {
      return;
    }
    console.warn('⚠️ [Prisma Warning]:', e?.message || e);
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
                // Neon compute cold start takes ~1-2 seconds; backoff accordingly
                const delayMs = attempts === 1 ? 800 : attempts === 2 ? 1600 : 2500;
                console.warn(
                  `⚠️ [Prisma Auto-Retry] ${model}.${operation} caught transient disconnect (57P01 / scale-to-zero). Retrying attempt ${attempts}/${maxRetries} in ${delayMs}ms...`
                );
                await new Promise((resolve) => setTimeout(resolve, delayMs));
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



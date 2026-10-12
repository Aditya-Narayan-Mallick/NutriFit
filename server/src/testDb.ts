import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

async function test() {
  const directUrl = process.env.DATABASE_URL!;
  const poolerUrl = directUrl.replace('ep-floral-credit-b36xvbi1.', 'ep-floral-credit-b36xvbi1-pooler.');
  
  console.log('--- Testing Pooler URL ---');
  const prismaPooler = new PrismaClient({ datasources: { db: { url: poolerUrl } } });
  try {
    const res = await prismaPooler.$queryRaw`SELECT 1 as result`;
    console.log('✅ Pooler Connection Successful:', res);
  } catch (err: any) {
    console.error('❌ Pooler Connection Failed:', err.message);
  } finally {
    await prismaPooler.$disconnect();
  }
}

test();

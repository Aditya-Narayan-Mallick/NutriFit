import 'dotenv/config';
import dns from 'dns';
dns.setDefaultResultOrder('ipv4first');
import { PrismaClient } from '@prisma/client';

async function test() {
  const ip = '3.0.27.201';
  const pass = 'npg_sWAM2zKJOU5h';
  const endpoint = 'ep-floral-credit-b36xvbi1';

  // Format 1: endpoint in options
  const url1 = `postgresql://neondb_owner:${pass}@${ip}:5432/neondb?sslmode=require&options=endpoint%3D${endpoint}`;
  console.log('--- Testing Format 1 (options=endpoint) ---');
  const prisma1 = new PrismaClient({ datasources: { db: { url: url1 } } });
  try {
    const res = await prisma1.$queryRaw`SELECT 1 as result`;
    console.log('✅ Format 1 Successful:', res);
  } catch (err: any) {
    console.error('❌ Format 1 Failed:', err.message);
  } finally {
    await prisma1.$disconnect();
  }

  // Format 2: endpoint in username
  const url2 = `postgresql://neondb_owner$${endpoint}:${pass}@${ip}:5432/neondb?sslmode=require`;
  console.log('--- Testing Format 2 (username$endpoint) ---');
  const prisma2 = new PrismaClient({ datasources: { db: { url: url2 } } });
  try {
    const res = await prisma2.$queryRaw`SELECT 1 as result`;
    console.log('✅ Format 2 Successful:', res);
  } catch (err: any) {
    console.error('❌ Format 2 Failed:', err.message);
  } finally {
    await prisma2.$disconnect();
  }
}

test();

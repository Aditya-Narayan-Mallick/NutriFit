import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/server.js';
import { prisma } from '../../src/config/prisma.js';

describe('NutriFit Admin Panel & Verified Bulk Import Suite', () => {
  const adminEmail = `admin_${Date.now()}@nutrifit.io`;
  const normalUserEmail = `normal_${Date.now()}@nutrifit.io`;
  const password = 'Password123!';

  let adminToken = '';
  let normalUserToken = '';

  it('1. should register a normal user and verify that admin routes return 403 Forbidden', async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({ email: normalUserEmail, password });

    expect(regRes.status).toBe(201);
    normalUserToken = regRes.body.token;

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${normalUserToken}`);

    expect(statsRes.status).toBe(403);
    expect(statsRes.body.code).toBe('FORBIDDEN');
  });

  it('2. should register an admin user and access system metrics', async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({ email: adminEmail, password });

    expect(regRes.status).toBe(201);
    const adminUser = regRes.body.user;

    // Elevate role to ADMIN in DB
    await prisma.user.update({
      where: { id: adminUser.id },
      data: { role: 'ADMIN' },
    });

    // Re-login to get admin token
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: adminEmail, password });

    expect(loginRes.status).toBe(200);
    adminToken = loginRes.body.token;

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(statsRes.status).toBe(200);
    expect(statsRes.body.metrics.totalUsers).toBeGreaterThan(0);
    expect(statsRes.body.databaseStatus).toBe('CONNECTED');
  });

  it('3. should bulk import verified food catalog items with mandatory source citations', async () => {
    const bulkPayload = {
      foods: [
        {
          name: `Verified Bulk Food ${Date.now()}`,
          servingSizeG: 100,
          servingLabel: '100g portion',
          source: 'USDA FoodData Central 2024',
          sourceUrl: 'https://fdc.nal.usda.gov',
          nutrients: [
            { nutrientCode: 'CALORIES', amount: 180 },
            { nutrientCode: 'PROTEIN', amount: 22 },
            { nutrientCode: 'FAT', amount: 8 },
            { nutrientCode: 'CARBS', amount: 5 },
          ],
        },
      ],
    };

    const res = await request(app)
      .post('/api/admin/foods/bulk-import')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(bulkPayload);

    expect(res.status).toBe(201);
    expect(res.body.count).toBe(1);
  }, 35000);

  it('4. should list verified nutrient reference standards', async () => {
    const res = await request(app)
      .get('/api/admin/references')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.references.length).toBeGreaterThan(0);
  });
});

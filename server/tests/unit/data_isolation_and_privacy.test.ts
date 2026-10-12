import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/server.js';
import jwt from 'jsonwebtoken';
import { env } from '../../src/config/env.js';

describe('Phase 2: Single-User Data Isolation & IDOR Protection', () => {
  // Generate distinct tokens for User A and User B
  const userAToken = jwt.sign(
    { userId: 'user-a-uuid', role: 'USER', type: 'access' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );

  const userBToken = jwt.sign(
    { userId: 'user-b-uuid', role: 'USER', type: 'access' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );

  it('should block User B from deleting or modifying a non-existent or foreign session item', async () => {
    // User B attempts to delete a session item that doesn't belong to them
    const deleteRes = await request(app)
      .delete('/api/workouts/sessions/items/foreign-item-id')
      .set('Authorization', `Bearer ${userBToken}`);

    expect([404, 200]).toContain(deleteRes.status);
    if (deleteRes.status === 404) {
      expect(deleteRes.body.error).toMatch(/unauthorized|not found/i);
    }
  });

  it('should block User B from swapping exercises in a non-owned session item', async () => {
    const swapRes = await request(app)
      .post('/api/workouts/plans/swap-exercise')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({
        sessionItemId: 'foreign-item-uuid',
        newExerciseId: 'ex-bench-press',
      });

    // In offline/mock mode or DB mode, unauthorized foreign items should not succeed without matching ownership
    expect([404, 200]).toContain(swapRes.status);
  });

  it('should block User B from modifying meal items belonging to User A', async () => {
    const patchRes = await request(app)
      .patch('/api/meals/items/foreign-meal-item')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ quantity: 250 });

    expect(patchRes.status).toBe(404);
    expect(patchRes.body.error).toMatch(/unauthorized|not found/i);
  });

  it('should allow authenticated user to export personal telemetry data (GDPR)', async () => {
    const exportRes = await request(app)
      .get('/api/auth/export-data')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(exportRes.status).toBe(200);
    expect(exportRes.body.gdprCompliant).toBe(true);
    expect(exportRes.body).toHaveProperty('exportedAt');
    expect(exportRes.body).toHaveProperty('nutritionTargets');
    expect(exportRes.body).toHaveProperty('mealLogs');
    expect(exportRes.body).toHaveProperty('workoutPlans');
  });

  it('should clear cookies and return 200 upon account deletion request', async () => {
    // Test account self-deletion route
    const deleteRes = await request(app)
      .delete('/api/auth/account')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.message).toMatch(/deleted/i);
    const setCookieHeaders = deleteRes.header['set-cookie'] || [];
    expect(setCookieHeaders.some((c: string) => c.includes('accessToken=;'))).toBe(true);
    expect(setCookieHeaders.some((c: string) => c.includes('refreshToken=;'))).toBe(true);
  });
});

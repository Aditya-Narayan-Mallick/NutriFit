import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/server.js';

describe('NutriFit Auth & Target Engine Integration Test', () => {
  const testEmail = `test_${Date.now()}@nutrifit.io`;
  const testPassword = 'Password123!';
  let authToken = '';

  it('should register a new user with default meal sections and return a JWT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: testEmail,
        password: testPassword,
      });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe(testEmail);
    expect(res.body.token).toBeDefined();
    authToken = res.body.token;
  });

  it('should save user profile and automatically compute Mifflin-St Jeor targets', async () => {
    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        dob: '1999-05-15',
        sex: 'MALE',
        heightCm: 175,
        weightKg: 70,
        activity: 'MODERATE',
        goal: 'MAINTAIN',
        dietType: 'NON_VEG',
      });

    expect(res.status).toBe(200);
    expect(res.body.profile).toBeDefined();
    expect(res.body.calculatedTargets).toBeDefined();
    expect(res.body.calculatedTargets.bmr).toBeGreaterThan(1500);
    expect(res.body.calculatedTargets.tdee).toBeGreaterThan(2000);
  });

  it('should return suggested targets with DRI and ICMR-NIN references', async () => {
    const res = await request(app)
      .get('/api/targets/suggested')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.suggested).toBeDefined();
    expect(res.body.micronutrientStandards).toBeDefined();
    expect(res.body.micronutrientStandards.length).toBeGreaterThan(0);
  });

  it('should allow manual target override and persist isManual flag', async () => {
    const res = await request(app)
      .put('/api/targets/override')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        nutrientCode: 'CALORIES',
        value: 2800,
      });

    expect(res.status).toBe(200);
    expect(res.body.target.value).toBe(2800);
    expect(res.body.target.isManual).toBe(true);
  });

  it('should reset targets back to scientific suggestions', async () => {
    const res = await request(app)
      .post('/api/targets/reset')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('reset');
  });
});

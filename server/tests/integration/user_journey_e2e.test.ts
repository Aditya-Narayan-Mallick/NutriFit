import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/server.js';

describe('NutriFit End-to-End User Journey Simulation', () => {
  const userEmail = `journey_${Date.now()}@nutrifit.io`;
  const password = 'Password123!';
  const todayStr = new Date().toISOString().split('T')[0];

  let token = '';
  let breakfastId = '';
  let lunchId = '';

  it('Step 1: User registers and receives JWT authentication token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: userEmail, password });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    token = res.body.token;
  });

  it('Step 2: User completes onboarding profile, triggering Mifflin-St Jeor engine', async () => {
    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        dob: '1996-08-20',
        sex: 'MALE',
        heightCm: 178,
        weightKg: 74,
        activity: 'MODERATE',
        goal: 'MAINTAIN',
        dietType: 'NON_VEG',
      });

    expect(res.status).toBe(200);
    expect(res.body.calculatedTargets).toBeDefined();
    expect(res.body.calculatedTargets.bmr).toBeGreaterThan(1500);
    expect(res.body.calculatedTargets.tdee).toBeGreaterThan(2000);
  });

  it('Step 3: User fetches initial daily dashboard with zero intake', async () => {
    const res = await request(app)
      .get(`/api/dashboard/daily?date=${todayStr}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.summary.consumedCalories).toBe(0);
    expect(res.body.summary.targetCalories).toBeGreaterThan(2000);
  });

  it('Step 4: User discovers meal sections and uses AI Fast-Log for Breakfast', async () => {
    const sectionsRes = await request(app)
      .get('/api/meals/sections')
      .set('Authorization', `Bearer ${token}`);

    expect(sectionsRes.status).toBe(200);
    breakfastId = sectionsRes.body.sections[0].id;
    lunchId = sectionsRes.body.sections[1].id;

    // AI Fast-log prompt
    const aiRes = await request(app)
      .post('/api/ai/parse-meal')
      .set('Authorization', `Bearer ${token}`)
      .send({
        text: '3 whole eggs and 100g rolled oats',
      });

    expect(aiRes.status).toBe(200);
    expect(aiRes.body.parsedItems.length).toBeGreaterThan(0);

    // Commit parsed items into Breakfast
    for (const item of aiRes.body.parsedItems) {
      if (item.foodId) {
        await request(app)
          .post(`/api/meals/logs/${todayStr}/items`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            mealId: breakfastId,
            foodId: item.foodId,
            quantity: item.quantity,
            unit: item.unit,
          });
      }
    }
  });

  it('Step 5: User searches catalog and logs Grilled Chicken Breast to Lunch', async () => {
    const searchRes = await request(app)
      .get('/api/foods?q=Chicken')
      .set('Authorization', `Bearer ${token}`);

    expect(searchRes.status).toBe(200);
    const chickenFood = searchRes.body.data[0];

    const logRes = await request(app)
      .post(`/api/meals/logs/${todayStr}/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        mealId: lunchId,
        foodId: chickenFood.id,
        quantity: 200,
        unit: 'g',
      });

    expect(logRes.status).toBe(201);
  });

  it('Step 6: User dashboard now reflects aggregated calories and macro split', async () => {
    const res = await request(app)
      .get(`/api/dashboard/daily?date=${todayStr}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.summary.consumedCalories).toBeGreaterThan(400);
    expect(res.body.macros.protein.current).toBeGreaterThan(30);
    expect(res.body.mealDistribution.length).toBeGreaterThan(0);
  });

  it('Step 7: User logs a 45-minute workout session with MET caloric expenditure', async () => {
    const exRes = await request(app)
      .get('/api/workouts/exercises')
      .set('Authorization', `Bearer ${token}`);

    expect(exRes.status).toBe(200);
    const exerciseId = exRes.body.exercises[0].id;

    const sessionRes = await request(app)
      .post('/api/workouts/sessions/log')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Hypertrophy Upper Body',
        date: todayStr,
        durationMins: 45,
        sets: [
          {
            exerciseId,
            setNumber: 1,
            reps: 10,
            weightKg: 75,
            rpe: 8,
            completed: true,
          },
        ],
      });

    expect(sessionRes.status).toBe(201);
    expect(sessionRes.body.caloriesBurned).toBeGreaterThan(150);
  });

  it('Step 8: User consults AI Coach for trailing nutrient gaps and recovery guidance', async () => {
    const coachRes = await request(app)
      .post('/api/ai/workout-advisor')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fatigueLevel: 'MODERATE',
        sorenessMuscles: ['LEGS'],
      });

    expect(coachRes.status).toBe(200);
    expect(coachRes.body.adviceSummary).toBeDefined();
  });

  it('Step 9: User overrides target to 2,800 kcal and verifies persistence', async () => {
    const overrideRes = await request(app)
      .put('/api/targets/override')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nutrientCode: 'CALORIES',
        value: 2800,
      });

    expect(overrideRes.status).toBe(200);

    const dashRes = await request(app)
      .get(`/api/dashboard/daily?date=${todayStr}`)
      .set('Authorization', `Bearer ${token}`);

    expect(dashRes.body.summary.targetCalories).toBe(2800);
  });
});

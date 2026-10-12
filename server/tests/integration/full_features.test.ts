import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/server.js';

describe('NutriFit Full Stack API Integration Suite', () => {
  const testEmail = `user_${Date.now()}@nutrifit.io`;
  const testPassword = 'Password123!';
  let authToken = '';
  let breakfastMealId = '';
  let seededFoodId = '';
  let loggedItemId = '';
  let seededExerciseId = '';

  it('1. should register user and receive token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: testEmail,
        password: testPassword,
      });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    authToken = res.body.token;
  });

  it('2. should set user profile and compute targets', async () => {
    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        dob: '2000-01-01',
        sex: 'MALE',
        heightCm: 180,
        weightKg: 75,
        activity: 'MODERATE',
        goal: 'LEAN_MUSCLE',
        dietType: 'NON_VEG',
      });

    expect(res.status).toBe(200);
    expect(res.body.calculatedTargets.targetCalories).toBeGreaterThan(2000);
  });

  it('3. should search food database and find seeded whole eggs or chicken breast', async () => {
    const res = await request(app)
      .get('/api/foods?q=Eggs')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    seededFoodId = res.body.data[0].id;
    expect(res.body.data[0].name).toContain('Eggs');
  });

  it('4. should retrieve user meal sections', async () => {
    const res = await request(app)
      .get('/api/meals/sections')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.sections.length).toBeGreaterThan(0);
    breakfastMealId = res.body.sections[0].id;
  });

  it('5. should log a food item to Breakfast for today', async () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const res = await request(app)
      .post(`/api/meals/logs/${todayStr}/items`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        mealId: breakfastMealId,
        foodId: seededFoodId,
        quantity: 150,
        unit: 'g',
      });

    expect(res.status).toBe(201);
    expect(res.body.item).toBeDefined();
    loggedItemId = res.body.item.id;
  });

  it('6. should retrieve daily dashboard aggregating calories and micronutrients', async () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const res = await request(app)
      .get(`/api/dashboard/daily?date=${todayStr}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.summary.consumedCalories).toBeGreaterThan(0);
    expect(res.body.macros.protein.current).toBeGreaterThan(0);
    expect(res.body.micronutrients.length).toBeGreaterThan(0);
  });

  it('7. should retrieve weekly dashboard timeline', async () => {
    const res = await request(app)
      .get('/api/dashboard/weekly')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.days.length).toBe(7);
  });

  it('8. should retrieve exercises and log workout session with MET energy expenditure', async () => {
    const exRes = await request(app)
      .get('/api/workouts/exercises')
      .set('Authorization', `Bearer ${authToken}`);

    expect(exRes.status).toBe(200);
    expect(exRes.body.exercises.length).toBeGreaterThan(0);
    seededExerciseId = exRes.body.exercises[0].id;

    const todayStr = new Date().toISOString().split('T')[0];
    const sessionRes = await request(app)
      .post('/api/workouts/sessions/log')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Full Body Test Session',
        date: todayStr,
        durationMins: 60,
        sets: [
          {
            exerciseId: seededExerciseId,
            setNumber: 1,
            reps: 10,
            weightKg: 80,
            rpe: 8,
            completed: true,
          },
        ],
      });

    expect(sessionRes.status).toBe(201);
    expect(sessionRes.body.caloriesBurned).toBeGreaterThan(100);
    expect(sessionRes.body.session.sets.length).toBe(1);
  });

  it('9. should parse unstructured natural language meal text via AI endpoint', async () => {
    const res = await request(app)
      .post('/api/ai/parse-meal')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        text: '2 boiled eggs and 80g rolled oats',
      });

    expect(res.status).toBe(200);
    expect(res.body.parsedItems.length).toBeGreaterThan(0);
    expect(res.body.summary.totalCalories).toBeGreaterThan(0);
  });

  it('10. should return evidence-based nutrient gap advisor suggestions', async () => {
    const res = await request(app)
      .post('/api/ai/nutrient-advisor')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ days: 7 });

    expect(res.status).toBe(200);
    expect(res.body.recommendations.length).toBeGreaterThan(0);
  });

  it('11. should clean up logged item', async () => {
    const res = await request(app)
      .delete(`/api/meals/items/${loggedItemId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('removed');
  });
});

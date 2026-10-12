import { describe, it, expect } from 'vitest';
import { calculateBMR, calculateTDEE, calculateNutritionTargets } from '../../src/utils/bmrCalculator.js';

describe('BMR & TDEE Scientific Calculations (NutriFit SRS v1.1)', () => {
  it('Criterion 1: should calculate BMR = 1674 kcal for a 25yo male, 175cm, 70kg', () => {
    // Male: 10 * 70 + 6.25 * 175 - 5 * 25 + 5 = 700 + 1093.75 - 125 + 5 = 1673.75 -> 1674 kcal
    const { bmr, formula } = calculateBMR('MALE', 70, 175, 25);
    expect(bmr).toBe(1674);
    expect(formula).toBe('Mifflin-St Jeor');
  });

  it('Criterion 1: with 6 gym days × 80 min (MET 5) and lifestyle factor 1.3, TDEE ≈ 2500 kcal', () => {
    const { bmr } = calculateBMR('MALE', 70, 175, 25);
    // (5 - 1) * 70 * (80/60) = 373.33 kcal/session * 6 = 2240 kcal / 7 = 320 kcal/day
    // Base = 1674 * 1.3 = 2176.2 + 320 = 2496 kcal ≈ 2500 kcal
    const { tdee, exerciseKcalDaily } = calculateTDEE(bmr, 70, {
      lifestyleFactor: 1.3,
      activities: [{ type: 'Gym', met: 5, daysPerWeek: 6, minutesPerSession: 80 }],
    });

    expect(exerciseKcalDaily).toBe(320);
    expect(Math.abs(tdee - 2500)).toBeLessThanOrEqual(5);
  });

  it('Criterion 1: with daily 35-min jog (MET 6) and lifestyle factor 1.3, TDEE ≈ 2380 kcal', () => {
    const { bmr } = calculateBMR('MALE', 70, 175, 25);
    // (6 - 1) * 70 * (35/60) = 204.167 kcal/session * 7 / 7 = 204 kcal/day
    // Base = 1674 * 1.3 = 2176.2 + 204 = 2380 kcal
    const { tdee, exerciseKcalDaily } = calculateTDEE(bmr, 70, {
      lifestyleFactor: 1.3,
      activities: [{ type: 'Jogging', met: 6, daysPerWeek: 7, minutesPerSession: 35 }],
    });

    expect(exerciseKcalDaily).toBe(204);
    expect(Math.abs(tdee - 2380)).toBeLessThanOrEqual(2);
  });

  it('Criterion 1a: fallback mode with 8 weekly exercise hours and lifestyle 1.3 uses factor 1.45 (≈ 2430 kcal)', () => {
    const { bmr } = calculateBMR('MALE', 70, 175, 25);
    const { tdee, lifestyleFactor } = calculateTDEE(bmr, 70, {
      lifestyleFactor: 1.3,
      weeklyExerciseHours: 8,
    });

    expect(lifestyleFactor).toBeCloseTo(1.45, 2);
    expect(Math.abs(tdee - 2430)).toBeLessThanOrEqual(5);
  });

  it('Criterion 1b: user flagged pregnant, or under 18, receives no deficit/bulk target and sees safety message', () => {
    const resultUnderage = calculateNutritionTargets({
      sex: 'MALE',
      ageYears: 16,
      weightKg: 65,
      heightCm: 170,
      activityLevel: 'MODERATE',
      goal: 'FAT_LOSS',
    });

    expect(resultUnderage.isGated).toBe(true);
    expect(resultUnderage.safetyMessage).toContain('under 18');
    expect(resultUnderage.adjustmentPercentage).toBe(0);

    const resultPregnant = calculateNutritionTargets({
      sex: 'FEMALE',
      ageYears: 28,
      weightKg: 65,
      heightCm: 165,
      activityLevel: 'LIGHT',
      healthFlags: ['pregnancy'],
      goal: 'FAT_LOSS',
    });

    expect(resultPregnant.isGated).toBe(true);
    expect(resultPregnant.safetyMessage).toContain('Pregnancy');
    expect(resultPregnant.adjustmentPercentage).toBe(0);
  });

  it('Criterion 1c: a 120 kg user with BMI ≥ 30 gets protein computed from goal weight, not 240g', () => {
    // 120kg, 175cm -> BMI = 39.2 (>= 30)
    // Goal weight = 75kg -> 75 * 2.0g/kg = 150g protein (not 120 * 2 = 240g)
    const result = calculateNutritionTargets({
      sex: 'MALE',
      ageYears: 30,
      weightKg: 120,
      heightCm: 175,
      goalWeightKg: 75,
      activityLevel: 'SEDENTARY',
      goal: 'FAT_LOSS',
    });

    expect(result.macros.protein.grams).toBe(150);
    expect(result.macros.protein.grams).toBeLessThan(200);
  });

  it('Criterion 1d: if protein, fat and carb floor conflict, fat and protein are reduced per FR-2.15 and carbs never go negative', () => {
    // Very low calories scenario
    const result = calculateNutritionTargets({
      sex: 'FEMALE',
      ageYears: 40,
      weightKg: 50,
      heightCm: 155,
      activityLevel: 'SEDENTARY',
      goal: 'FAT_LOSS',
    });

    expect(result.macros.carbs.grams).toBeGreaterThanOrEqual(100);
    expect(result.macros.carbs.grams).toBeGreaterThan(0);
    expect(result.macros.protein.grams).toBeGreaterThan(0);
    expect(result.macros.fat.grams).toBeGreaterThan(0);
  });

  it('should support Katch-McArdle BMR formula when body fat % is provided (FR-2.1a)', () => {
    // 80kg, 15% body fat -> Lean Body Mass = 68kg
    // BMR = 370 + 21.6 * 68 = 370 + 1468.8 = 1838.8 -> 1839 kcal
    const { bmr, formula } = calculateBMR('MALE', 80, 180, 25, 15);
    expect(bmr).toBe(1839);
    expect(formula).toBe('Katch-McArdle');
  });
});


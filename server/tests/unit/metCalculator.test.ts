import { describe, it, expect } from 'vitest';
import { calculateCaloriesBurned, STANDARD_MET_VALUES } from '../../src/utils/metCalculator.js';

describe('MET Calorie Burn Scientific Engine (Compendium of Physical Activities)', () => {
  it('should accurately calculate calories burned for moderate weight training', () => {
    // 5.0 MET * 75kg * (60 mins / 60) = 375 kcal
    const burned = calculateCaloriesBurned({
      met: STANDARD_MET_VALUES.WEIGHT_TRAINING_MODERATE,
      weightKg: 75,
      durationMinutes: 60,
    });

    expect(burned).toBe(375);
  });

  it('should calculate vigorous running at 10kph (9.8 MET) for a 70kg runner', () => {
    // 9.8 MET * 70kg * (30 mins / 60) = 343 kcal
    const burned = calculateCaloriesBurned({
      met: STANDARD_MET_VALUES.RUNNING_MODERATE_10KPH,
      weightKg: 70,
      durationMinutes: 30,
    });

    expect(burned).toBe(343);
  });

  it('should return 0 when duration, weight, or MET is zero or negative', () => {
    expect(calculateCaloriesBurned({ met: 5.0, weightKg: 70, durationMinutes: 0 })).toBe(0);
    expect(calculateCaloriesBurned({ met: 0, weightKg: 70, durationMinutes: 45 })).toBe(0);
    expect(calculateCaloriesBurned({ met: 5.0, weightKg: 0, durationMinutes: 45 })).toBe(0);
    expect(calculateCaloriesBurned({ met: -3, weightKg: 70, durationMinutes: 45 })).toBe(0);
  });

  it('should handle short interval sessions accurately', () => {
    // 8.3 MET * 80kg * (15 / 60) = 166 kcal
    const burned = calculateCaloriesBurned({
      met: STANDARD_MET_VALUES.RUNNING_EASY_8KPH,
      weightKg: 80,
      durationMinutes: 15,
    });

    expect(burned).toBe(166);
  });
});

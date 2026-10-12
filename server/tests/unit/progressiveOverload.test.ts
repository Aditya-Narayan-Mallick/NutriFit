import { describe, it, expect } from 'vitest';
import {
  calculateEpley1RM,
  calculateNetCalories,
  evaluateDoubleProgression,
  calculateSessionRPE,
  calculateACWR,
  generateNSCAWarmUpRamp,
  calculateOlympicPlates,
  calculateMuscleRecoveryReadiness,
} from '../../src/utils/progressiveOverload.js';

describe('Scientific Workout Calculations (ACSM, NSCA, Ainsworth Compendium)', () => {
  describe('Epley 1RM Formula', () => {
    it('returns exact weight for a 1-rep max', () => {
      expect(calculateEpley1RM(100, 1)).toBe(100);
    });

    it('calculates 1RM accurately for standard hypertrophy reps', () => {
      // 100kg for 10 reps -> 100 * (1 + 10/30) = 133.3 kg
      const estimated1RM = calculateEpley1RM(100, 10);
      expect(estimated1RM).toBe(133.3);
    });

    it('handles zero or negative inputs gracefully', () => {
      expect(calculateEpley1RM(0, 5)).toBe(0);
      expect(calculateEpley1RM(80, 0)).toBe(0);
    });
  });

  describe('Ainsworth 2024 Net MET Energy Expenditure', () => {
    it('calculates net calories burned correctly by subtracting 1.0 baseline MET', () => {
      // 70kg person, 5.0 MET resistance training for 60 mins:
      // Net MET = 5.0 - 1.0 = 4.0
      // Net kcal = 4.0 * 70 * (60/60) = 280 kcal
      const burned = calculateNetCalories(5.0, 70, 60);
      expect(burned).toBe(280);
    });

    it('handles 45-minute interval session accurately', () => {
      // 80kg person, 7.0 MET for 45 mins:
      // Net MET = 6.0
      // Net kcal = 6.0 * 80 * (45/60) = 360 kcal
      const burned = calculateNetCalories(7.0, 80, 45);
      expect(burned).toBe(360);
    });

    it('returns 0 for non-positive duration or weight', () => {
      expect(calculateNetCalories(6.0, 70, 0)).toBe(0);
      expect(calculateNetCalories(6.0, 0, 45)).toBe(0);
    });
  });

  describe('Foster Session RPE (sRPE) & Gabbett ACWR Workload Engine', () => {
    it('calculates session RPE as RPE * Duration in Arbitrary Units (AU)', () => {
      // RPE 8 for 60 mins = 480 AU
      const srpe = calculateSessionRPE(8, 60);
      expect(srpe).toBe(480);
    });

    it('evaluates ACWR sweet spot correctly (0.8 - 1.3)', () => {
      // Acute 7 days: 4 sessions of 400 AU = 1600 AU
      // Chronic 28 days: 4 weeks * 1600 AU = 6400 AU -> 4-week average = 1600 AU
      // ACWR = 1600 / 1600 = 1.0 -> SWEET_SPOT
      const loads = [
        400, 400, 400, 400, 0, 0, 0,
        400, 400, 400, 400, 0, 0, 0,
        400, 400, 400, 400, 0, 0, 0,
        400, 400, 400, 400, 0, 0, 0,
      ];
      const acwr = calculateACWR(loads);
      expect(acwr.ratio).toBe(1);
      expect(acwr.zone).toBe('SWEET_SPOT');
    });

    it('detects overtraining danger zone when acute spikes > 1.5x chronic load', () => {
      // Prior 3 weeks: low volume (200 AU/week)
      // Current week: sudden spike (1500 AU)
      const loads = [
        300, 300, 300, 300, 300, 0, 0, // 1500 acute
        50, 0, 50, 0, 50, 0, 0,        // 150
        50, 0, 50, 0, 50, 0, 0,        // 150
        50, 0, 50, 0, 50, 0, 0,        // 150
      ];
      const acwr = calculateACWR(loads);
      expect(acwr.ratio).toBeGreaterThan(1.5);
      expect(acwr.zone).toBe('DANGER');
    });
  });

  describe('NSCA 4-Tier Warm-Up Ramp Generator', () => {
    it('generates 4 progressive warm-up tiers for 100kg working weight', () => {
      const ramp = generateNSCAWarmUpRamp(100, true, 20);
      expect(ramp.length).toBe(4);
      expect(ramp.every((s) => s.isWarmup === true)).toBe(true);

      // Tier 1: 40% (40kg) x 10 reps
      expect(ramp[0].weightKg).toBe(40);
      expect(ramp[0].reps).toBe(10);

      // Tier 2: 50% (50kg) x 5 reps
      expect(ramp[1].weightKg).toBe(50);
      expect(ramp[1].reps).toBe(5);

      // Tier 3: 70% (70kg) x 3 reps
      expect(ramp[2].weightKg).toBe(70);
      expect(ramp[2].reps).toBe(3);

      // Tier 4: 85% (85kg) x 1 rep (potentiating)
      expect(ramp[3].weightKg).toBe(85);
      expect(ramp[3].reps).toBe(1);
    });
  });

  describe('Olympic Barbell Plate Math Calculator', () => {
    it('calculates exact plates per side for 100kg total on 20kg bar', () => {
      // (100 - 20) / 2 = 40kg per side -> 1x 25kg, 1x 15kg
      const breakdown = calculateOlympicPlates(100, 20);
      expect(breakdown.perSideWeightKg).toBe(40);
      expect(breakdown.remainderKg).toBe(0);

      const p25 = breakdown.platesPerSide.find((p) => p.weightKg === 25);
      const p15 = breakdown.platesPerSide.find((p) => p.weightKg === 15);
      expect(p25?.count).toBe(1);
      expect(p15?.count).toBe(1);
    });

    it('calculates 60kg bench press loading per side', () => {
      // (60 - 20) / 2 = 20kg per side -> 1x 20kg plate per side
      const breakdown = calculateOlympicPlates(60, 20);
      expect(breakdown.perSideWeightKg).toBe(20);
      const p20 = breakdown.platesPerSide.find((p) => p.weightKg === 20);
      expect(p20?.count).toBe(1);
    });
  });

  describe('Dynamic Muscle Recovery Decay Model', () => {
    it('returns FATIGUED (<50%) for compound lifts 12 hours after training', () => {
      const status = calculateMuscleRecoveryReadiness('Quadriceps', 12, true);
      expect(status.status).toBe('FATIGUED');
      expect(status.recoveryPercentage).toBeLessThan(50);
    });

    it('returns READY (>=85%) for small muscles 48 hours after training', () => {
      const status = calculateMuscleRecoveryReadiness('Biceps Brachii', 48, false);
      expect(status.status).toBe('READY');
      expect(status.recoveryPercentage).toBeGreaterThanOrEqual(85);
    });
  });

  describe('NSCA Double-Progression Overload Engine', () => {
    it('triggers progressive overload when all sets reach rep ceiling with RPE <= 8.5', () => {
      const workingSets = [
        { reps: 12, weightKg: 80, rpe: 7.5 },
        { reps: 12, weightKg: 80, rpe: 8.0 },
        { reps: 12, weightKg: 80, rpe: 8.0 },
      ];

      const suggestion = evaluateDoubleProgression('8-12', workingSets, 80, true);

      expect(suggestion.shouldProgress).toBe(true);
      expect(suggestion.type).toBe('WEIGHT');
      expect(suggestion.suggestedWeightKg).toBe(85); // +5kg (approx +5% rounded to 2.5kg step)
      expect(suggestion.suggestedReps).toBe(8); // Reset to rep floor
    });

    it('ignores warmup sets with isWarmup: true in progressive overload evaluation', () => {
      const setsWithWarmups = [
        { reps: 10, weightKg: 40, rpe: 4.0, isWarmup: true },
        { reps: 5, weightKg: 60, rpe: 5.0, isWarmup: true },
        { reps: 12, weightKg: 80, rpe: 7.5, isWarmup: false },
        { reps: 12, weightKg: 80, rpe: 8.0, isWarmup: false },
        { reps: 12, weightKg: 80, rpe: 8.0, isWarmup: false },
      ];

      const suggestion = evaluateDoubleProgression('8-12', setsWithWarmups, 80, true);

      expect(suggestion.shouldProgress).toBe(true);
      expect(suggestion.type).toBe('WEIGHT');
      expect(suggestion.suggestedWeightKg).toBe(85);
    });

    it('suggests maintaining current weight when sets do not hit ceiling', () => {
      const workingSets = [
        { reps: 12, weightKg: 80, rpe: 8.0 },
        { reps: 10, weightKg: 80, rpe: 9.0 }, // Did not hit 12
        { reps: 9, weightKg: 80, rpe: 9.5 },
      ];

      const suggestion = evaluateDoubleProgression('8-12', workingSets, 80, true);

      expect(suggestion.shouldProgress).toBe(false);
      expect(suggestion.type).toBe('MAINTAIN');
    });

    it('handles bodyweight exercise progressions (reps increment)', () => {
      const workingSets = [
        { reps: 15, weightKg: 0, rpe: 7.0 },
        { reps: 15, weightKg: 0, rpe: 7.5 },
        { reps: 15, weightKg: 0, rpe: 8.0 },
      ];

      const suggestion = evaluateDoubleProgression('10-15', workingSets, 0, false);

      expect(suggestion.shouldProgress).toBe(true);
      expect(suggestion.type).toBe('REPS');
      expect(suggestion.suggestedReps).toBe(17);
    });
  });
});


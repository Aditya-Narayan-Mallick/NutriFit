/**
 * Scientific Workout & Overload Calculation Engine
 * Standards: NSCA 4th Ed., ACSM 11th Ed., Ainsworth 2024 Compendium of Physical Activities
 */

export interface SetPerformance {
  reps: number;
  weightKg?: number | null;
  rpe?: number | null;
  isWarmup?: boolean;
}

export interface OverloadSuggestion {
  shouldProgress: boolean;
  type: 'WEIGHT' | 'REPS' | 'MAINTAIN' | 'DELOAD';
  suggestedWeightKg?: number;
  suggestedReps?: number;
  reason: string;
}

export interface WarmUpSet {
  setNo: number;
  percentage: number;
  reps: number;
  weightKg: number;
  isWarmup: true;
  label: string;
}

export interface PlateBreakdown {
  totalWeightKg: number;
  barWeightKg: number;
  perSideWeightKg: number;
  platesPerSide: Array<{ weightKg: number; count: number; colorHex: string }>;
  remainderKg: number;
}

export interface ACWRResult {
  acuteLoad: number; // 7-day total AU
  chronicLoad: number; // 28-day 4-week average AU
  ratio: number;
  zone: 'UNDER_TRAINING' | 'SWEET_SPOT' | 'CAUTION' | 'DANGER';
  message: string;
}

export interface MuscleRecoveryStatus {
  muscleName: string;
  hoursElapsed: number;
  recoveryPercentage: number; // 0 - 100
  status: 'READY' | 'RECOVERING' | 'FATIGUED';
  estimatedHoursRemaining: number;
  synergistWarning?: string;
}

/**
 * Calculates validated estimated 1RM using the Epley formula (valid for reps <= 10).
 * NSCA Reference: 1RM = w * (1 + r / 30)
 */
export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (reps <= 0 || weightKg <= 0) return 0;
  if (reps === 1) return weightKg;
  const epley = weightKg * (1 + reps / 30);
  return Math.round(epley * 10) / 10;
}

/**
 * Foster's Session RPE (sRPE) Training Load Engine
 * sRPE = Session RPE (1-10) * Duration in minutes
 * Unit: Arbitrary Units (AU)
 */
export function calculateSessionRPE(rpe: number, durationMinutes: number): number {
  if (durationMinutes <= 0 || rpe <= 0) return 0;
  const clampedRpe = Math.min(10, Math.max(1, rpe));
  return Math.round(clampedRpe * durationMinutes);
}

/**
 * Gabbett's Acute:Chronic Workload Ratio (ACWR) Engine
 * Acute: 7-Day sum of daily sRPE
 * Chronic: 28-Day sum divided by 4 (average weekly load)
 * Reference: Gabbett TJ. The training—injury prevention paradox: should athletes be training smarter and harder? Br J Sports Med 2016.
 */
export function calculateACWR(dailyLoads28Days: number[]): ACWRResult {
  const normalized28 = Array.from({ length: 28 }, (_, i) => dailyLoads28Days[i] || 0);
  const acute7 = normalized28.slice(0, 7).reduce((a, b) => a + b, 0);
  const total28 = normalized28.reduce((a, b) => a + b, 0);
  const chronic4WeekAvg = total28 / 4 || 1; // Prevent div by 0

  const ratio = Math.round((acute7 / chronic4WeekAvg) * 100) / 100;

  if (ratio < 0.8) {
    return {
      acuteLoad: acute7,
      chronicLoad: Math.round(chronic4WeekAvg),
      ratio,
      zone: 'UNDER_TRAINING',
      message: 'Under-training zone (ACWR < 0.8). Fitness decrement risk; consider progressively increasing volume.',
    };
  }
  if (ratio <= 1.3) {
    return {
      acuteLoad: acute7,
      chronicLoad: Math.round(chronic4WeekAvg),
      ratio,
      zone: 'SWEET_SPOT',
      message: 'Optimal Progression "Sweet Spot" (ACWR 0.8–1.3). Maximum progressive overload with lowest injury risk.',
    };
  }
  if (ratio <= 1.5) {
    return {
      acuteLoad: acute7,
      chronicLoad: Math.round(chronic4WeekAvg),
      ratio,
      zone: 'CAUTION',
      message: 'Over-reaching Caution zone (ACWR 1.3–1.5). Elevated fatigue; prioritize sleep and active recovery.',
    };
  }
  return {
    acuteLoad: acute7,
    chronicLoad: Math.round(chronic4WeekAvg),
    ratio,
    zone: 'DANGER',
    message: 'High Risk / Danger zone (ACWR > 1.5). High injury and overtraining risk. Recommend a deload or rest day.',
  };
}

/**
 * NSCA 4-Tier Warm-Up Ramp Generator
 * Tier 1: Empty Bar / 0% load (or 40% if working weight > 80kg) x 10 reps
 * Tier 2: 50% working weight x 5 reps
 * Tier 3: 70% working weight x 3 reps
 * Tier 4: 85% working weight x 1-2 reps (potentiating set)
 * Note: Warm-up sets must carry isWarmup: true and are excluded from working volume.
 */
export function generateNSCAWarmUpRamp(
  workingWeightKg: number,
  isBarbell: boolean = true,
  barWeightKg: number = 20
): WarmUpSet[] {
  if (workingWeightKg <= (isBarbell ? barWeightKg : 10)) {
    return [
      {
        setNo: 1,
        percentage: 0,
        reps: 10,
        weightKg: isBarbell ? barWeightKg : 5,
        isWarmup: true,
        label: 'Tier 1: Movement Specific Activation',
      },
    ];
  }

  const roundTo2_5 = (val: number) => Math.max(isBarbell ? barWeightKg : 2.5, Math.round(val / 2.5) * 2.5);

  const tier1Weight = workingWeightKg > 80 ? roundTo2_5(workingWeightKg * 0.4) : (isBarbell ? barWeightKg : 10);
  const tier2Weight = roundTo2_5(workingWeightKg * 0.5);
  const tier3Weight = roundTo2_5(workingWeightKg * 0.7);
  const tier4Weight = roundTo2_5(workingWeightKg * 0.85);

  return [
    {
      setNo: 1,
      percentage: Math.round((tier1Weight / workingWeightKg) * 100),
      reps: 10,
      weightKg: tier1Weight,
      isWarmup: true,
      label: 'Tier 1: Light Neural Priming',
    },
    {
      setNo: 2,
      percentage: 50,
      reps: 5,
      weightKg: tier2Weight,
      isWarmup: true,
      label: 'Tier 2: Specific Movement Groove',
    },
    {
      setNo: 3,
      percentage: 70,
      reps: 3,
      weightKg: tier3Weight,
      isWarmup: true,
      label: 'Tier 3: Moderate Load Acclimation',
    },
    {
      setNo: 4,
      percentage: 85,
      reps: 1,
      weightKg: tier4Weight,
      isWarmup: true,
      label: 'Tier 4: Heavy Potentiation Set',
    },
  ];
}

/**
 * Olympic Barbell Plate Math Calculator
 * Standard Olympic Plates: 25kg (Red), 20kg (Blue), 15kg (Yellow), 10kg (Green), 5kg (White), 2.5kg (Black), 1.25kg (Chrome)
 */
export function calculateOlympicPlates(
  targetWeightKg: number,
  barWeightKg: number = 20
): PlateBreakdown {
  const plateConfig = [
    { weightKg: 25, colorHex: '#ef4444' }, // Red
    { weightKg: 20, colorHex: '#3b82f6' }, // Blue
    { weightKg: 15, colorHex: '#eab308' }, // Yellow
    { weightKg: 10, colorHex: '#22c55e' }, // Green
    { weightKg: 5, colorHex: '#f8fafc' },  // White
    { weightKg: 2.5, colorHex: '#0f172a' },// Black
    { weightKg: 1.25, colorHex: '#94a3b8' },// Chrome/Gray
  ];

  const perSideTarget = Math.max(0, (targetWeightKg - barWeightKg) / 2);
  const platesPerSide: Array<{ weightKg: number; count: number; colorHex: string }> = [];
  let remainder = perSideTarget;

  for (const plate of plateConfig) {
    if (remainder >= plate.weightKg) {
      const count = Math.floor(remainder / plate.weightKg);
      platesPerSide.push({ weightKg: plate.weightKg, count, colorHex: plate.colorHex });
      remainder = Math.round((remainder - count * plate.weightKg) * 100) / 100;
    }
  }

  return {
    totalWeightKg: targetWeightKg,
    barWeightKg,
    perSideWeightKg: perSideTarget,
    platesPerSide,
    remainderKg: remainder * 2,
  };
}

/**
 * Dynamic Muscle Recovery Readiness Decay Model
 * Baseline Recovery Timelines:
 * - Small Muscles (Biceps, Triceps, Delts, Calves, Abs, Forearms): 36-48 Hours
 * - Large / Compound (Quads, Hamstrings, Glutes, Chest, Back, Traps, Spinal Erectors): 48-72 Hours
 */
export function calculateMuscleRecoveryReadiness(
  muscleName: string,
  hoursElapsed: number,
  isCompoundLift: boolean = true
): MuscleRecoveryStatus {
  const isSmallMuscle = [
    'bicep',
    'tricep',
    'deltoid',
    'calf',
    'calves',
    'abdominis',
    'abs',
    'core',
    'forearm',
  ].some((s) => muscleName.toLowerCase().includes(s));

  const targetRecoveryHours = isSmallMuscle ? 40 : isCompoundLift ? 72 : 48;
  const clampedHours = Math.max(0, hoursElapsed);

  // Exponential asymptotic readiness curve: Readiness = 100 * (1 - e^(-3.5 * (t / T_target)))
  const readiness = Math.min(
    100,
    Math.round(100 * (1 - Math.exp((-3.2 * clampedHours) / targetRecoveryHours)))
  );

  let status: 'READY' | 'RECOVERING' | 'FATIGUED' = 'READY';
  if (readiness < 50) {
    status = 'FATIGUED';
  } else if (readiness < 85) {
    status = 'RECOVERING';
  }

  const hoursRemaining = Math.max(0, Math.round(targetRecoveryHours - clampedHours));

  let synergistWarning: string | undefined;
  if (readiness < 65) {
    synergistWarning = `Secondary synergist (${muscleName}) is only ${readiness}% recovered. Reduce volume or choose alternative angle.`;
  }

  return {
    muscleName,
    hoursElapsed: clampedHours,
    recoveryPercentage: readiness,
    status,
    estimatedHoursRemaining: hoursRemaining,
    synergistWarning,
  };
}

/**
 * NSCA / ACSM Double-Progression Overload Protocol
 * Rule: When all prescribed sets hit or exceed the top of the rep bracket (e.g. 12 in 8-12)
 * with an RPE <= 8.5, trigger progressive overload.
 * Note: Sets marked with isWarmup: true are EXCLUDED from working volume evaluation.
 */
export function evaluateDoubleProgression(
  targetRepRange: string, // e.g. "8-12", "6-8", "10-15"
  workingSets: SetPerformance[],
  currentWeightKg: number = 0,
  isCompoundLift: boolean = true
): OverloadSuggestion {
  // Filter out warmups
  const trueWorkingSets = (workingSets || []).filter((s) => !s.isWarmup);

  if (trueWorkingSets.length === 0) {
    return { shouldProgress: false, type: 'MAINTAIN', reason: 'No completed working sets recorded.' };
  }

  // Parse rep ceiling
  const parts = targetRepRange.split('-').map((s) => parseInt(s.trim(), 10));
  const repCeiling = parts.length > 1 ? parts[1] : parts[0] || 10;
  const repFloor = parts[0] || 8;

  // Check if every working set hit the ceiling with RPE <= 8.5
  const allHitCeiling = trueWorkingSets.every((s) => s.reps >= repCeiling);
  const averageRpe =
    trueWorkingSets.filter((s) => s.rpe != null).reduce((sum, s) => sum + (s.rpe || 0), 0) /
      (trueWorkingSets.filter((s) => s.rpe != null).length || 1) || 7.5;

  if (allHitCeiling && averageRpe <= 8.5) {
    if (currentWeightKg > 0) {
      // Compound lifts: +2.5kg to +5kg (or +2.5% - 5%)
      // Isolation lifts: +1kg to +2.5kg
      const increment = isCompoundLift
        ? Math.max(2.5, Math.round((currentWeightKg * 0.05) / 2.5) * 2.5)
        : Math.max(1.0, Math.round((currentWeightKg * 0.025) / 1.0) * 1.0);

      const nextWeight = Math.round((currentWeightKg + increment) * 10) / 10;

      return {
        shouldProgress: true,
        type: 'WEIGHT',
        suggestedWeightKg: nextWeight,
        suggestedReps: repFloor,
        reason: `Goal achieved! You completed all ${trueWorkingSets.length} working sets at top rep target (${repCeiling}) with RPE ≤ ${averageRpe.toFixed(1)}. Ready for +${increment}kg progression.`,
      };
    } else {
      // Bodyweight: add 1-2 reps or advance to next progression stage
      return {
        shouldProgress: true,
        type: 'REPS',
        suggestedReps: repCeiling + 2,
        reason: `Target ceiling achieved across all ${trueWorkingSets.length} working sets! Increase target to ${repCeiling + 2} reps or advance to next variation.`,
      };
    }
  }

  return {
    shouldProgress: false,
    type: 'MAINTAIN',
    reason: `Maintain current load (${currentWeightKg}kg) and work toward hitting ${repCeiling} reps across all working sets before increasing load.`,
  };
}

/**
 * Computes Net Calories Burned (Ainsworth 2024 Compendium of Physical Activities)
 * Net Cal = (MET - 1.0) * Weight (kg) * (Duration Min / 60)
 * Note: Subtracting 1.0 MET baseline prevents double counting resting BMR in TDEE.
 */
export function calculateNetCalories(
  met: number,
  weightKg: number,
  durationMinutes: number
): number {
  if (durationMinutes <= 0 || weightKg <= 0) return 0;
  const netMet = Math.max(0.5, met - 1.0);
  const netKcal = netMet * weightKg * (durationMinutes / 60);
  return Math.round(netKcal);
}

/**
 * Scientific Target Calculation Engine — NutriFit SRS v1.1
 * References:
 * - Mifflin-St Jeor (1990) & Katch-McArdle Equations
 * - Compendium of Physical Activities (MET values)
 * - WHO / ACSM Physical Activity Guidelines & PAL Multipliers
 * - US Dietary Reference Intakes (DRI) & AMDR Macronutrient Ranges
 * - ICMR-NIN (2020) Reference Standards
 * - ISSN Position Stands on Protein & Diets/Body Composition
 */

export type Sex = 'MALE' | 'FEMALE' | 'OTHER';
export type Goal = 'FAT_LOSS' | 'MAINTAIN' | 'LEAN_MUSCLE' | 'MUSCLE_GROWTH' | 'BULK';
export type ActivityLevel = 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'VERY_ACTIVE' | 'ATHLETE' | 'ON_FEET' | 'MANUAL';
export type Experience = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface ActivityEntry {
  type?: string;
  met: number;
  daysPerWeek: number;
  minutesPerSession: number;
}

export interface TargetCalculationInput {
  sex: Sex;
  ageYears: number;
  weightKg: number;
  heightCm: number;
  activityLevel?: ActivityLevel;
  lifestyleFactor?: number; // 1.2 - 1.6
  activities?: ActivityEntry[];
  weeklyExerciseHours?: number;
  bodyFatPct?: number;
  goalWeightKg?: number;
  experience?: Experience;
  healthFlags?: string[]; // 'pregnancy', 'lactation', 'kidney', 'diabetes', 'eating_disorder', etc.
  goal: Goal;
}

export interface MacroTarget {
  grams: number;
  calories: number;
  percentage: number;
}

export interface TargetCalculationResult {
  bmr: number;
  bmrFormula: 'Mifflin-St Jeor' | 'Katch-McArdle';
  tdee: number;
  lifestyleFactor: number;
  exerciseKcalDaily: number;
  targetCalories: number;
  adjustmentPercentage: number;
  isGated?: boolean;
  safetyMessage?: string;
  calorieFloorWarning?: string;
  macros: {
    protein: MacroTarget;
    carbs: MacroTarget;
    fat: MacroTarget;
  };
  sources: {
    bmr: string;
    tdee: string;
    macros: string;
  };
}

/**
 * Calculates Basal Metabolic Rate
 * - Default: Mifflin-St Jeor (1990)
 *   Male: 10W + 6.25H - 5A + 5
 *   Female: 10W + 6.25H - 5A - 161
 *   Other: 10W + 6.25H - 5A - 78 (midpoint approximation)
 * - If bodyFatPct provided: Katch-McArdle
 *   BMR = 370 + 21.6 * Lean Body Mass (kg)
 */
export function calculateBMR(
  sex: Sex,
  weightKg: number,
  heightCm: number,
  ageYears: number,
  bodyFatPct?: number
): { bmr: number; formula: 'Mifflin-St Jeor' | 'Katch-McArdle' } {
  if (bodyFatPct != null && bodyFatPct > 3 && bodyFatPct < 60) {
    const leanBodyMassKg = weightKg * (1 - bodyFatPct / 100);
    const bmr = Math.round(370 + 21.6 * leanBodyMassKg);
    return { bmr, formula: 'Katch-McArdle' };
  }

  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  let bmrVal: number;
  if (sex === 'FEMALE') {
    bmrVal = base - 161;
  } else if (sex === 'OTHER') {
    bmrVal = base - 78; // Midpoint of +5 and -161 (FR-2.1)
  } else {
    bmrVal = base + 5;
  }

  return { bmr: Math.round(bmrVal), formula: 'Mifflin-St Jeor' };
}

/**
 * Lifestyle factor mappings (excludes workouts) (FR-2.2)
 * Mostly sitting: 1.2
 * Some walking/standing: 1.3
 * On feet much of the day: 1.4
 * Physical/manual job: 1.5 - 1.6
 */
export const LIFESTYLE_FACTORS: Record<string, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.3,
  MODERATE: 1.4,
  ON_FEET: 1.4,
  VERY_ACTIVE: 1.5,
  MANUAL: 1.55,
  ATHLETE: 1.6,
};

/**
 * Standard WHO / ACSM Activity Multipliers for legacy single-step fallback
 */
export const ACTIVITY_MULTIPLIERS: Record<string, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ON_FEET: 1.55,
  VERY_ACTIVE: 1.725,
  MANUAL: 1.725,
  ATHLETE: 1.9,
};

/**
 * Computes Total Daily Energy Expenditure (TDEE) using the two-part model (FR-2.2 - FR-2.6)
 * TDEE = (BMR * lifestyleFactor) + averageDailyExerciseCalories
 */
export function calculateTDEE(
  bmr: number,
  weightKg: number,
  options?: {
    activityLevel?: ActivityLevel;
    lifestyleFactor?: number;
    activities?: ActivityEntry[];
    weeklyExerciseHours?: number;
  }
): { tdee: number; lifestyleFactor: number; exerciseKcalDaily: number } {
  let lifestyleFactor = options?.lifestyleFactor ?? (options?.activityLevel ? LIFESTYLE_FACTORS[options.activityLevel] || 1.2 : 1.2);

  let exerciseKcalDaily = 0;

  if (options?.activities && options.activities.length > 0) {
    // Sum of net exercise kcal: (MET - 1) * weightKg * hours (FR-2.4)
    let totalWeeklyExerciseKcal = 0;
    for (const act of options.activities) {
      const netMet = Math.max(0, act.met - 1);
      const hoursPerSession = act.minutesPerSession / 60;
      const sessionKcal = netMet * weightKg * hoursPerSession;
      totalWeeklyExerciseKcal += sessionKcal * act.daysPerWeek;
    }
    exerciseKcalDaily = Math.round(totalWeeklyExerciseKcal / 7);
    const tdee = Math.round(bmr * lifestyleFactor + exerciseKcalDaily);
    return { tdee, lifestyleFactor, exerciseKcalDaily };
  }

  // Fallback mode (FR-2.5): if activity details skipped, use weekly exercise time adder
  if (options?.weeklyExerciseHours != null) {
    const hrs = options.weeklyExerciseHours;
    let adder = 0;
    if (hrs >= 9) adder = 0.20;
    else if (hrs >= 6) adder = 0.15;
    else if (hrs >= 3) adder = 0.10;
    else if (hrs >= 1) adder = 0.05;

    const effectiveFactor = lifestyleFactor + adder;
    const tdee = Math.round(bmr * effectiveFactor);
    return { tdee, lifestyleFactor: effectiveFactor, exerciseKcalDaily: Math.round(bmr * adder) };
  }

  // Single step fallback if only traditional activity level was given
  const fallbackFactor = options?.activityLevel ? (ACTIVITY_MULTIPLIERS[options.activityLevel] || lifestyleFactor) : lifestyleFactor;
  const tdee = Math.round(bmr * fallbackFactor);
  return { tdee, lifestyleFactor: fallbackFactor, exerciseKcalDaily: 0 };
}

/**
 * Computes full daily target calories and AMDR macro distribution per SRS v1.1
 */
export function calculateNutritionTargets(input: TargetCalculationInput): TargetCalculationResult {
  const { bmr, formula: bmrFormula } = calculateBMR(
    input.sex,
    input.weightKg,
    input.heightCm,
    input.ageYears,
    input.bodyFatPct
  );

  const { tdee, lifestyleFactor, exerciseKcalDaily } = calculateTDEE(bmr, input.weightKg, {
    activityLevel: input.activityLevel,
    lifestyleFactor: input.lifestyleFactor,
    activities: input.activities,
    weeklyExerciseHours: input.weeklyExerciseHours,
  });

  // Safety & Eligibility Gating (FR-2.12)
  const isUnderage = input.ageYears < 18;
  const healthFlagsLower = (input.healthFlags || []).map(f => f.toLowerCase());
  const hasPregnancy = healthFlagsLower.some(f => f.includes('pregnan') || f.includes('lactat') || f.includes('breastfeed'));
  const hasKidney = healthFlagsLower.some(f => f.includes('kidney') || f.includes('renal'));
  const hasEatingDisorder = healthFlagsLower.some(f => f.includes('eating') || f.includes('anorex') || f.includes('bulim'));
  const hasDiabetes = healthFlagsLower.some(f => f.includes('diabet'));

  const isGated = isUnderage || hasPregnancy || hasKidney || hasEatingDisorder || hasDiabetes;
  let safetyMessage: string | undefined;

  if (isGated) {
    if (isUnderage) {
      safetyMessage = 'User is under 18 years old. Automated caloric deficit or bulking targets are blocked. Please consult a pediatrician or pediatric dietitian.';
    } else if (hasPregnancy) {
      safetyMessage = 'Pregnancy/lactation flagged. Automated deficit/surplus targets are disabled. Please consult an OB-GYN or registered dietitian.';
    } else {
      safetyMessage = 'Clinical health flag detected (e.g. kidney disease, diabetes, or medical condition). Automated targets are held at baseline. Please consult your physician or clinical dietitian.';
    }
  }

  // Goal calorie adjustment (FR-2.8 - FR-2.11)
  let effectiveGoal = isGated ? 'MAINTAIN' : input.goal;
  let adjustmentPct = 0;

  switch (effectiveGoal) {
    case 'FAT_LOSS': {
      // Default -20% of TDEE (range -10 to -25%), capped at 0.5-1% of bodyweight loss/week (≈7,700 kcal/kg)
      const maxDailyDeficit = (input.weightKg * 0.01 * 7700) / 7; // e.g. 70kg -> 770 kcal max deficit
      const rawDeficit = tdee * 0.20;
      const effectiveDeficit = Math.min(rawDeficit, maxDailyDeficit);
      adjustmentPct = -(effectiveDeficit / tdee);
      break;
    }
    case 'LEAN_MUSCLE':
      // Default +8% (range +5 to +10%) (FR-2.9)
      adjustmentPct = 0.08;
      break;
    case 'BULK':
      // Default +10%; up to +15% only for beginners (FR-2.10)
      if (input.experience === 'BEGINNER') {
        adjustmentPct = 0.15;
      } else if (input.experience === 'ADVANCED') {
        adjustmentPct = 0.08;
      } else {
        adjustmentPct = 0.10;
      }
      break;
    case 'MUSCLE_GROWTH':
      adjustmentPct = 0.10;
      break;
    case 'MAINTAIN':
    default:
      adjustmentPct = 0.0;
      break;
  }

  let targetCalories = Math.round(tdee * (1 + adjustmentPct));

  // Enforce safety caloric floor (FR-2.11)
  let calorieFloorWarning: string | undefined;
  const minFloor = input.sex === 'FEMALE' ? 1200 : 1500;
  if (targetCalories < minFloor) {
    calorieFloorWarning = `Target adjusted to minimum safe physiological floor of ${minFloor} kcal/day for your biological profile.`;
    targetCalories = minFloor;
  }

  // Step 4 — Macros (FR-2.13 - FR-2.16)
  // BMI Check (FR-2.13): for BMI >= 30, compute protein from goal weight or lean mass
  const bmi = input.weightKg / Math.pow(input.heightCm / 100, 2);
  let refProteinWeightKg = input.weightKg;

  if (bmi >= 30) {
    if (input.goalWeightKg && input.goalWeightKg > 40) {
      refProteinWeightKg = input.goalWeightKg;
    } else if (input.bodyFatPct && input.bodyFatPct > 0) {
      refProteinWeightKg = input.weightKg * (1 - input.bodyFatPct / 100);
    } else {
      // Adjusted body weight estimation (IBW + 0.25*(Actual - IBW))
      const idealBmi = 24.9;
      refProteinWeightKg = Math.round(idealBmi * Math.pow(input.heightCm / 100, 2));
    }
  }

  // Protein per kg (FR-2.13):
  // Muscle goals and fat loss: 1.6 - 2.2 g/kg (default 2.0)
  // Maintenance: 1.0 - 1.2 g/kg (default 1.2)
  // If kidney disease flagged: cap at 0.8 - 1.0 g/kg
  let proteinPerKg = 1.2;
  if (hasKidney) {
    proteinPerKg = 0.8;
  } else if (input.goal === 'FAT_LOSS' || input.goal === 'LEAN_MUSCLE' || input.goal === 'MUSCLE_GROWTH' || input.goal === 'BULK') {
    proteinPerKg = 2.0;
  } else {
    proteinPerKg = 1.2;
  }

  let proteinGrams = Math.round(refProteinWeightKg * proteinPerKg);
  let proteinCalories = proteinGrams * 4;

  // Fat (FR-2.14): default 25% of calories (AMDR 20-35%), minimum 0.6 - 1.0 g/kg
  const minFatGrams = Math.round(0.6 * input.weightKg);
  let fatCalories = Math.round(targetCalories * 0.25);
  let fatGrams = Math.round(fatCalories / 9);
  if (fatGrams < minFatGrams) {
    fatGrams = minFatGrams;
    fatCalories = fatGrams * 9;
  }

  // Carbohydrates (FR-2.15): Remainder after protein and fat with floor enforcement
  // Minimum carb floor: 100g (or 3g/kg for users training >= 4 days/week)
  const trainingDays = (input.activities || []).reduce((acc, a) => acc + a.daysPerWeek, 0);
  const minCarbFloor = trainingDays >= 4 ? Math.min(100, Math.round(3 * input.weightKg)) : 100;

  let remainingCaloriesForCarbs = targetCalories - (proteinCalories + fatCalories);
  let carbGrams = Math.round(remainingCaloriesForCarbs / 4);

  // Carb-floor conflict resolver (FR-2.15 & Acceptance Criterion 1d)
  if (carbGrams < minCarbFloor) {
    // 1. Reduce fat toward its minimum floor (0.6 g/kg)
    const excessFatGrams = Math.max(0, fatGrams - minFatGrams);
    const fatKcalToReallocate = excessFatGrams * 9;
    fatGrams = minFatGrams;
    fatCalories = fatGrams * 9;

    remainingCaloriesForCarbs = targetCalories - (proteinCalories + fatCalories);
    carbGrams = Math.round(remainingCaloriesForCarbs / 4);

    // 2. If still below carb floor, reduce protein toward bottom of range (1.6 g/kg for deficit, 1.0 for maintain)
    if (carbGrams < minCarbFloor) {
      const minProteinPerKg = input.goal === 'MAINTAIN' ? 1.0 : 1.6;
      const minProteinGrams = Math.round(refProteinWeightKg * minProteinPerKg);
      proteinGrams = Math.max(minProteinGrams, Math.round((targetCalories - fatCalories - minCarbFloor * 4) / 4));
      proteinCalories = proteinGrams * 4;
      carbGrams = Math.max(0, Math.round((targetCalories - (proteinCalories + fatCalories)) / 4));
    }
  }

  const carbCalories = carbGrams * 4;

  return {
    bmr,
    bmrFormula,
    tdee,
    lifestyleFactor,
    exerciseKcalDaily,
    targetCalories,
    adjustmentPercentage: Math.round(adjustmentPct * 100),
    isGated,
    safetyMessage,
    calorieFloorWarning,
    macros: {
      protein: {
        grams: proteinGrams,
        calories: proteinCalories,
        percentage: Math.round((proteinCalories / targetCalories) * 100),
      },
      carbs: {
        grams: carbGrams,
        calories: carbCalories,
        percentage: Math.round((carbCalories / targetCalories) * 100),
      },
      fat: {
        grams: fatGrams,
        calories: fatCalories,
        percentage: Math.round((fatCalories / targetCalories) * 100),
      },
    },
    sources: {
      bmr: bmrFormula === 'Katch-McArdle' 
        ? 'Katch-McArdle (Body Fat % Lean Mass) Model' 
        : 'Mifflin-St Jeor Equation (1990) - Am J Clin Nutr',
      tdee: 'Two-part TDEE Model (Lifestyle Factor + Compendium MET Net Exercise Calories)',
      macros: 'DRI Acceptable Macronutrient Distribution Ranges & ISSN Protein Guidelines',
    },
  };
}


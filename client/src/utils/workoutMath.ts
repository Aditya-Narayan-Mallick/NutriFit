/**
 * Client-Side Scientific Workout Math & Kinesiology Algorithms
 * Standards: NSCA 4th Ed., ACSM 11th Ed., Gabbett 2016 ACWR
 */

export interface PlateBreakdown {
  totalWeightKg: number;
  barWeightKg: number;
  perSideWeightKg: number;
  platesPerSide: Array<{ weightKg: number; count: number; colorHex: string; label: string; textDark?: boolean }>;
  remainderKg: number;
}

export interface WarmUpSet {
  setNo: number;
  percentage: number;
  reps: number;
  weightKg: number;
  isWarmup: true;
  label: string;
}

export interface ACWRMetrics {
  acuteLoad: number;
  chronicLoad: number;
  ratio: number;
  zone: 'UNDER_TRAINING' | 'SWEET_SPOT' | 'CAUTION' | 'DANGER';
  message: string;
}

export interface MuscleRecoveryStatus {
  muscleName: string;
  hoursElapsed: number;
  recoveryPercentage: number;
  status: 'READY' | 'RECOVERING' | 'FATIGUED';
  estimatedHoursRemaining: number;
  synergistWarning?: string;
}

/**
 * Calculates estimated 1RM using Epley formula: 1RM = w * (1 + r / 30)
 */
export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (reps <= 0 || weightKg <= 0) return 0;
  if (reps === 1) return weightKg;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

/**
 * Foster Session RPE (sRPE)
 */
export function calculateSessionRPE(rpe: number, durationMinutes: number): number {
  if (durationMinutes <= 0 || rpe <= 0) return 0;
  return Math.round(Math.min(10, Math.max(1, rpe)) * durationMinutes);
}

/**
 * Gabbett's Acute:Chronic Workload Ratio (ACWR) Engine
 */
export function calculateACWR(dailyLoads28Days: number[]): ACWRMetrics {
  const normalized28 = Array.from({ length: 28 }, (_, i) => dailyLoads28Days[i] || 0);
  const acute7 = normalized28.slice(0, 7).reduce((a, b) => a + b, 0);
  const total28 = normalized28.reduce((a, b) => a + b, 0);
  const chronic4WeekAvg = total28 / 4 || 1;

  const ratio = Math.round((acute7 / chronic4WeekAvg) * 100) / 100;

  if (ratio < 0.8) {
    return {
      acuteLoad: acute7,
      chronicLoad: Math.round(chronic4WeekAvg),
      ratio,
      zone: 'UNDER_TRAINING',
      message: 'Under-training zone (ACWR < 0.8). Fitness decrement risk; consider increasing stimulus.',
    };
  }
  if (ratio <= 1.3) {
    return {
      acuteLoad: acute7,
      chronicLoad: Math.round(chronic4WeekAvg),
      ratio,
      zone: 'SWEET_SPOT',
      message: 'Optimal Progression "Sweet Spot" (ACWR 0.8–1.3). Maximum overload with lowest injury risk.',
    };
  }
  if (ratio <= 1.5) {
    return {
      acuteLoad: acute7,
      chronicLoad: Math.round(chronic4WeekAvg),
      ratio,
      zone: 'CAUTION',
      message: 'Over-reaching Caution zone (ACWR 1.3–1.5). Elevated fatigue; prioritize active recovery.',
    };
  }
  return {
    acuteLoad: acute7,
    chronicLoad: Math.round(chronic4WeekAvg),
    ratio,
    zone: 'DANGER',
    message: 'High Risk / Danger zone (ACWR > 1.5). High injury risk. Deload or rest day recommended.',
  };
}

/**
 * NSCA 4-Tier Warm-Up Ramp Generator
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
        label: 'Tier 1: Activation',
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
      label: 'Tier 1: Neural Priming',
    },
    {
      setNo: 2,
      percentage: 50,
      reps: 5,
      weightKg: tier2Weight,
      isWarmup: true,
      label: 'Tier 2: Specific Groove',
    },
    {
      setNo: 3,
      percentage: 70,
      reps: 3,
      weightKg: tier3Weight,
      isWarmup: true,
      label: 'Tier 3: Moderate Acclimation',
    },
    {
      setNo: 4,
      percentage: 85,
      reps: 1,
      weightKg: tier4Weight,
      isWarmup: true,
      label: 'Tier 4: Heavy Potentiation',
    },
  ];
}

/**
 * Olympic Barbell Plate Math Calculator
 * IWF / IPF Standard Color Coding:
 * 25kg = Red, 20kg = Blue, 15kg = Yellow, 10kg = Green, 5kg = White, 2.5kg = Black, 1.25kg = Chrome
 */
export function calculateOlympicPlates(
  targetWeightKg: number,
  barWeightKg: number = 20
): PlateBreakdown {
  const plateConfig = [
    { weightKg: 25, colorHex: '#ef4444', label: '25kg', textDark: false },
    { weightKg: 20, colorHex: '#3b82f6', label: '20kg', textDark: false },
    { weightKg: 15, colorHex: '#eab308', label: '15kg', textDark: true },
    { weightKg: 10, colorHex: '#22c55e', label: '10kg', textDark: false },
    { weightKg: 5, colorHex: '#f8fafc', label: '5kg', textDark: true },
    { weightKg: 2.5, colorHex: '#1e293b', label: '2.5kg', textDark: false },
    { weightKg: 1.25, colorHex: '#94a3b8', label: '1.25kg', textDark: true },
  ];

  const perSideTarget = Math.max(0, (targetWeightKg - barWeightKg) / 2);
  const platesPerSide: Array<{ weightKg: number; count: number; colorHex: string; label: string; textDark?: boolean }> = [];
  let remainder = perSideTarget;

  for (const plate of plateConfig) {
    if (remainder >= plate.weightKg) {
      const count = Math.floor(remainder / plate.weightKg);
      platesPerSide.push({
        weightKg: plate.weightKg,
        count,
        colorHex: plate.colorHex,
        label: plate.label,
        textDark: plate.textDark,
      });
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
 * Muscle Recovery Readiness Decay Model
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
    synergistWarning = `Synergist (${muscleName}) is ${readiness}% recovered. High fatigue risk.`;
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
 * Translates academic/clinical muscle sub-part names into simple,
 * friendly gym terms that everyday users immediately understand.
 */
export function formatFriendlyMuscleName(rawName?: string | null): string {
  if (!rawName) return 'Target Muscle';
  const trimmed = rawName.trim();

  const directMap: Record<string, string> = {
    'Mid Chest (Sternal)': 'Chest',
    'Mid/Lower Chest (Sternal Head)': 'Chest',
    'Upper Chest (Clavicular)': 'Upper Chest',
    'Lower Chest (Costal)': 'Lower Chest',
    'Anterior Deltoid (Front)': 'Front Shoulders',
    'Lateral Deltoid (Side)': 'Side Shoulders',
    'Posterior Deltoid (Rear)': 'Rear Shoulders',
    'Latissimus Dorsi (Lats)': 'Lats / Back',
    'Mid/Lower Trapezius & Rhomboids': 'Upper Back & Traps',
    'Erector Spinae (Lower Back)': 'Lower Back',
    'Quadriceps (Rectus Femoris & Vasti)': 'Quads',
    'Vasti Group': 'Quads',
    'Hamstrings (Biceps Femoris & Semis)': 'Hamstrings',
    'Gluteus Maximus': 'Glutes',
    'Gastrocnemius & Soleus (Calves)': 'Calves',
    'Gastrocnemius & Soleus': 'Calves',
    'Biceps Brachii (Long Head)': 'Biceps',
    'Biceps Brachii (Short Head)': 'Biceps',
    'Triceps (Lateral & Medial Heads)': 'Triceps',
    'Triceps (Long Head)': 'Triceps',
    'Lateral Head': 'Triceps',
    'Rectus Abdominis': 'Abs & Core',
    'Rectus Abdominis (Upper & Lower Abs)': 'Abs & Core',
    'Obliques': 'Side Abs',
    'Transverse Abdominis': 'Core',
    'Forearm Flexors & Extensors': 'Forearms',
  };

  if (directMap[trimmed]) {
    return directMap[trimmed];
  }

  // Check parenthetical hints: e.g. "Latissimus Dorsi (Lats)" -> "Lats"
  const parensMatch = trimmed.match(/\(([^)]+)\)/);
  if (parensMatch && parensMatch[1]) {
    const hint = parensMatch[1].trim().toLowerCase();
    if (hint === 'lats') return 'Lats / Back';
    if (hint === 'calves') return 'Calves';
    if (hint === 'front') return 'Front Shoulders';
    if (hint === 'side') return 'Side Shoulders';
    if (hint === 'rear') return 'Rear Shoulders';
    if (hint === 'lower back') return 'Lower Back';
    if (hint.includes('abs')) return 'Abs & Core';
  }

  // Keyword simplification
  const lower = trimmed.toLowerCase();
  if (lower.includes('bicep')) return 'Biceps';
  if (lower.includes('tricep')) return 'Triceps';
  if (lower.includes('quadriceps') || lower.includes('vasti')) return 'Quads';
  if (lower.includes('hamstring')) return 'Hamstrings';
  if (lower.includes('deltoid')) return 'Shoulders';
  if (lower.includes('trapezius') || lower.includes('rhomboid')) return 'Upper Back';
  if (lower.includes('pectoral') || lower.includes('chest')) return 'Chest';
  if (lower.includes('glute')) return 'Glutes';
  if (lower.includes('abdominis') || lower.includes('core')) return 'Abs & Core';
  if (lower.includes('calf') || lower.includes('calves')) return 'Calves';

  // Strip complex technical parentheses if nothing else matched
  return trimmed.replace(/\s*\(.*?\)\s*/g, ' ').trim() || trimmed;
}

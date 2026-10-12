/**
 * Metabolic Equivalent of Task (MET) Calorie Burn Engine
 * Reference: Compendium of Physical Activities, Ainsworth et al.
 * Formula: Calories Burned = MET * Weight (kg) * Duration (hours)
 * SRS Section 3.5 (FR-5.9)
 */

export const STANDARD_MET_VALUES: Record<string, number> = {
  // Strength Training
  WEIGHT_TRAINING_LIGHT: 3.5,
  WEIGHT_TRAINING_MODERATE: 5.0,
  WEIGHT_TRAINING_VIGOROUS: 6.0,
  BODYWEIGHT_CALISTHENICS: 4.5,
  
  // Cardio & Locomotion
  WALKING_BRISK_4KPH: 3.0,
  WALKING_FAST_5_5KPH: 4.3,
  RUNNING_EASY_8KPH: 8.3,
  RUNNING_MODERATE_10KPH: 9.8,
  RUNNING_TEMPO_12KPH: 11.8,
  CYCLING_LEISURE: 4.0,
  CYCLING_MODERATE: 7.0,
  CYCLING_RACE: 10.0,
  SWIMMING_FREESTYLE_MODERATE: 6.0,
  SWIMMING_VIGOROUS: 9.8,

  // Recovery & Flexibility
  YOGA_HATHA: 2.5,
  YOGA_POWER: 4.0,
  STRETCHING_MOBILITY: 2.3,
};

export interface CalorieBurnInput {
  met: number;
  weightKg: number;
  durationMinutes: number;
}

/**
 * Calculates estimated active energy expenditure from an exercise session
 */
export function calculateCaloriesBurned(input: CalorieBurnInput): number {
  if (input.durationMinutes <= 0 || input.weightKg <= 0 || input.met <= 0) {
    return 0;
  }
  const durationHours = input.durationMinutes / 60;
  const burnedKcal = input.met * input.weightKg * durationHours;
  return Math.round(burnedKcal);
}

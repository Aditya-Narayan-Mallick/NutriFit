import { z } from 'zod';

export const parseMealTextSchema = z.object({
  text: z.string().min(3).max(1000),
  mealId: z.string().uuid().optional(),
});

export const nutrientAdvisorSchema = z.object({
  days: z.number().int().min(1).max(30).default(7),
});

export const workoutAdvisorSchema = z.object({
  fatigueLevel: z.enum(['LOW', 'MODERATE', 'HIGH', 'EXTREME']).default('MODERATE'),
  sorenessMuscles: z.array(z.string()).optional().default([]),
  missedDays: z.number().int().min(0).default(0),
});

export type ParseMealTextInput = z.infer<typeof parseMealTextSchema>;
export type NutrientAdvisorInput = z.infer<typeof nutrientAdvisorSchema>;
export type WorkoutAdvisorInput = z.infer<typeof workoutAdvisorSchema>;

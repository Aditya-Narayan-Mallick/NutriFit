import { z } from 'zod';

export const createMealSectionSchema = z.object({
  name: z.string().min(1).max(50),
  position: z.number().int().min(0).optional(),
});

export const logMealItemSchema = z.object({
  mealId: z.string().min(1),
  foodId: z.string().min(1),
  quantity: z.number().positive(),
  unit: z.string().min(1).max(30).default('g'),
});

export const updateMealItemSchema = z.object({
  quantity: z.number().positive(),
  unit: z.string().min(1).max(30).optional(),
});

export const copyMealSchema = z.object({
  sourceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sourceMealId: z.string().uuid().optional(),
  targetMealId: z.string().uuid().optional(),
});

export type CreateMealSectionInput = z.infer<typeof createMealSectionSchema>;
export type LogMealItemInput = z.infer<typeof logMealItemSchema>;
export type UpdateMealItemInput = z.infer<typeof updateMealItemSchema>;
export type CopyMealInput = z.infer<typeof copyMealSchema>;

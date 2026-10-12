import { z } from 'zod';
import { FoodType } from '@prisma/client';

export const searchFoodSchema = z.object({
  q: z.string().optional().default(''),
  type: z.nativeEnum(FoodType).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const createFoodSchema = z.object({
  name: z.string().min(2).max(150),
  type: z.nativeEnum(FoodType).optional().default(FoodType.FOOD),
  servingSizeG: z.number().positive().default(100),
  servingLabel: z.string().max(100).optional(),
  nutrients: z.array(
    z.object({
      nutrientCode: z.string(),
      amount: z.number().min(0),
    })
  ).min(1, 'At least one nutrient (e.g. calories) must be provided'),
});

export const createRecipeSchema = z.object({
  name: z.string().min(2).max(150),
  servingsCount: z.number().positive().default(1),
  servingLabel: z.string().max(100).optional(),
  ingredients: z.array(
    z.object({
      foodId: z.string().uuid(),
      quantity: z.number().positive(),
      unit: z.string().default('g'),
    })
  ).min(1, 'Recipe must include at least one ingredient'),
});

export type SearchFoodQuery = z.infer<typeof searchFoodSchema>;
export type CreateFoodInput = z.infer<typeof createFoodSchema>;
export type CreateRecipeInput = z.infer<typeof createRecipeSchema>;

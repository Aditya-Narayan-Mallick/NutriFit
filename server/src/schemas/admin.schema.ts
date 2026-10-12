import { z } from 'zod';
import { FoodType, Sex } from '@prisma/client';

export const bulkImportFoodItemSchema = z.object({
  name: z.string().min(2).max(150),
  type: z.nativeEnum(FoodType).default(FoodType.FOOD),
  servingSizeG: z.number().positive().default(100),
  servingLabel: z.string().max(100).optional(),
  source: z.string().min(2, 'Scientific source attribution is mandatory (e.g. USDA FDC, IFCT 2017)'),
  sourceUrl: z.string().url().optional().or(z.literal('')),
  nutrients: z.array(
    z.object({
      nutrientCode: z.string(),
      amount: z.number().min(0),
    })
  ).min(1, 'At least one nutrient value is required'),
});

export const bulkImportFoodsSchema = z.object({
  foods: z.array(bulkImportFoodItemSchema).min(1, 'At least one food must be provided in bulk import payload'),
});

export const updateNutrientReferenceSchema = z.object({
  nutrientId: z.string().uuid(),
  sex: z.nativeEnum(Sex).nullable().optional(),
  ageMin: z.number().int().min(0).max(120),
  ageMax: z.number().int().min(0).max(120),
  value: z.number().positive(),
  source: z.string().min(3, 'Source citation is required (e.g. ICMR-NIN 2020)'),
  sourceUrl: z.string().url().optional().or(z.literal('')),
});

export type BulkImportFoodsInput = z.infer<typeof bulkImportFoodsSchema>;
export type UpdateNutrientReferenceInput = z.infer<typeof updateNutrientReferenceSchema>;

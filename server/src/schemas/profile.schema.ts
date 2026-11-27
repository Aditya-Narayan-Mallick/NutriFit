import { z } from 'zod';
import { Sex, Goal, ActivityLevel } from '@prisma/client';

export const profileSchema = z.object({
  dob: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
  sex: z.nativeEnum(Sex),
  heightCm: z.number().min(50).max(300),
  weightKg: z.number().min(20).max(500),
  activity: z.nativeEnum(ActivityLevel),
  goal: z.nativeEnum(Goal),
  dietType: z.string().optional(),
  avatar: z.string().optional(),
});

export const manualTargetOverrideSchema = z.object({
  nutrientCode: z.string(),
  value: z.number().min(0),
});

export type ProfileInput = z.infer<typeof profileSchema>;

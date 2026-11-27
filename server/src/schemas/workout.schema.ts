import { z } from 'zod';
import { Goal, Discipline, Level, MovementPattern, MechanicType, SessionStatus } from '@prisma/client';

export const generateWorkoutPlanSchema = z.object({
  goal: z.nativeEnum(Goal).optional().default(Goal.MUSCLE_GROWTH),
  discipline: z.nativeEnum(Discipline).default(Discipline.GYM),
  level: z.nativeEnum(Level).default(Level.BEGINNER),
  daysPerWeek: z.number().int().min(1).max(7).default(3),
  availableEquipment: z.array(z.string()).optional().default(['BARBELL', 'DUMBBELL', 'BENCH', 'BODYWEIGHT', 'CABLE']),
  injuries: z.array(z.string()).optional().default([]),
  sessionDurationMin: z.number().int().min(15).max(120).default(45),
  weekStart: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
  customDays: z.array(
    z.object({
      name: z.string().min(1).max(100),
      dayOffset: z.number().int().min(0).max(6).optional(),
      blank: z.boolean().optional().default(false),
    })
  ).optional(),
});

export const swapExerciseSchema = z.object({
  sessionItemId: z.string(),
  newExerciseId: z.string(),
});

export const addSessionItemSchema = z.object({
  sessionId: z.string(),
  exerciseId: z.string(),
  targetSets: z.number().int().min(1).max(10).default(3),
  targetReps: z.string().default('8-12'),
  restSec: z.number().int().min(10).max(300).default(90),
});

export const updateSessionItemSchema = z.object({
  targetSets: z.number().int().min(1).max(10).optional(),
  targetReps: z.string().optional(),
  restSec: z.number().int().min(10).max(300).optional(),
  position: z.number().int().optional(),
});

export const addSessionDaySchema = z.object({
  planId: z.string(),
  name: z.string().min(1).max(100),
  date: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
  durationMin: z.number().int().min(10).max(180).default(45),
});

export const updateSessionDaySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  date: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).optional(),
  durationMin: z.number().int().min(10).max(180).optional(),
});

export const logSetSchema = z.object({
  setNo: z.number().int().min(1),
  reps: z.number().int().min(1).optional(),
  weightKg: z.number().min(0).optional(),
  rpe: z.number().min(1).max(10).optional(),
  durationSec: z.number().int().min(1).optional(),
  distanceM: z.number().min(0).optional(),
  completed: z.boolean().default(true),
  isWarmup: z.boolean().optional().default(false),
});

export const completeSessionSchema = z.object({
  sessionId: z.string(),
  status: z.nativeEnum(SessionStatus).default(SessionStatus.COMPLETED),
  durationMin: z.number().int().positive().optional(),
  caloriesBurned: z.number().positive().optional(),
  setLogs: z.array(
    z.object({
      itemId: z.string(),
      sets: z.array(logSetSchema),
    })
  ).optional(),
});

export const createCustomExerciseSchema = z.object({
  name: z.string().min(2).max(100),
  aliases: z.array(z.string()).optional().default([]),
  discipline: z.nativeEnum(Discipline).default(Discipline.GYM),
  primarySubPartId: z.string(),
  secondaryMuscles: z.array(z.string()).optional().default([]),
  pattern: z.nativeEnum(MovementPattern).default(MovementPattern.PUSH),
  mechanic: z.nativeEnum(MechanicType).optional(),
  equipment: z.array(z.string()).default(['BODYWEIGHT']),
  level: z.nativeEnum(Level).default(Level.BEGINNER),
  met: z.number().positive().default(4.0),
  setup: z.string().optional(),
  steps: z.array(z.string()).default([]),
  breathing: z.string().optional(),
  mistakes: z.array(z.string()).default([]),
  safetyTips: z.array(z.string()).default([]),
  contraindications: z.array(z.string()).default([]),
});

export type GenerateWorkoutPlanInput = z.infer<typeof generateWorkoutPlanSchema>;
export type SwapExerciseInput = z.infer<typeof swapExerciseSchema>;
export type AddSessionItemInput = z.infer<typeof addSessionItemSchema>;
export type UpdateSessionItemInput = z.infer<typeof updateSessionItemSchema>;
export type AddSessionDayInput = z.infer<typeof addSessionDaySchema>;
export type UpdateSessionDayInput = z.infer<typeof updateSessionDaySchema>;
export type CompleteSessionInput = z.infer<typeof completeSessionSchema>;
export type CreateCustomExerciseInput = z.infer<typeof createCustomExerciseSchema>;

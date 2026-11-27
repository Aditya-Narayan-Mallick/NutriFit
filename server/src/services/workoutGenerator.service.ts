import { prisma } from '../config/prisma.js';
import { Goal, Discipline, Level, MovementPattern, ReviewStatus, SessionStatus } from '@prisma/client';
import { calculateNetCalories } from '../utils/progressiveOverload.js';
import { FALLBACK_EXERCISES } from '../utils/fallbackCatalog.js';

export interface GeneratePlanOptions {
  userId: string;
  goal: Goal;
  discipline?: Discipline;
  level?: Level;
  daysPerWeek: number;
  availableEquipment?: string[];
  injuries?: string[];
  sessionDurationMin?: number;
  weekStart: Date;
  customDays?: Array<{
    name: string;
    dayOffset?: number;
    blank?: boolean;
  }>;
}

interface SlotRequirement {
  subPartNameKeywords: string[];
  pattern?: MovementPattern;
  isCompound?: boolean;
  targetSets: number;
  targetReps: string;
  restSec: number;
}

interface DayBlueprint {
  dayOffset: number; // 0 = Mon, 1 = Tue, etc.
  name: string;
  slots: SlotRequirement[];
}

// In-Memory active plans cache for offline / network resilience
export const inMemoryPlanStore = new Map<string, any>();

export async function generateACSMWorkoutPlan(opts: GeneratePlanOptions) {
  const {
    userId,
    goal,
    discipline = Discipline.GYM,
    level = Level.BEGINNER,
    daysPerWeek,
    availableEquipment = ['BARBELL', 'DUMBBELL', 'BENCH', 'CABLE', 'BODYWEIGHT', 'MACHINE'],
    injuries = [],
    sessionDurationMin = 45,
    weekStart,
    customDays,
  } = opts;

  let userWeightKg = 70.0;
  let allExercises: any[] = [];

  // 1. Attempt to fetch profile and exercises from DB, or use fallback catalog
  try {
    const profile = await prisma.profile.findUnique({ where: { userId } });
    if (profile?.weightKg) userWeightKg = profile.weightKg;

    allExercises = await prisma.exercise.findMany({
      where: { status: ReviewStatus.PUBLISHED },
      include: { primarySubPart: { include: { bodyPart: true } }, media: true },
    });
  } catch (dbErr) {
    console.warn('⚠️ [Generator] Database unreachable, utilizing verified offline catalog fallback.');
  }

  if (!allExercises || allExercises.length === 0) {
    allExercises = FALLBACK_EXERCISES;
  }

  // Filter out any exercise containing user's contraindication tags
  const safeExercises = allExercises.filter((ex) => {
    if (ex.contraindications && ex.contraindications.length > 0 && injuries.length > 0) {
      const hasConflict = ex.contraindications.some((c: string) =>
        injuries.some((inj) => inj.toUpperCase().includes(c.toUpperCase()) || c.toUpperCase().includes(inj.toUpperCase()))
      );
      if (hasConflict) return false;
    }

    if (ex.equipment && ex.equipment.length > 0) {
      const hasEquipment = ex.equipment.some((eq: string) =>
        eq === 'BODYWEIGHT' || availableEquipment.includes(eq)
      );
      if (!hasEquipment) return false;
    }

    return true;
  });

  const pool = safeExercises.length > 0 ? safeExercises : allExercises;

  // Helper to pick the best matching exercise for a slot
  const pickExerciseForSlot = (slot: SlotRequirement, usedExerciseIds: Set<string>) => {
    let candidates = pool.filter((ex) => {
      if (usedExerciseIds.has(ex.id)) return false;
      const nameMatch = slot.subPartNameKeywords.some(
        (kw) =>
          ex.primarySubPart?.name?.toLowerCase().includes(kw.toLowerCase()) ||
          ex.primarySubPart?.bodyPart?.name?.toLowerCase().includes(kw.toLowerCase()) ||
          ex.name?.toLowerCase().includes(kw.toLowerCase())
      );
      const patternMatch = !slot.pattern || ex.pattern === slot.pattern;
      return nameMatch && patternMatch;
    });

    if (candidates.length === 0) {
      candidates = pool.filter((ex) => {
        if (usedExerciseIds.has(ex.id)) return false;
        return slot.subPartNameKeywords.some((kw) =>
          ex.primarySubPart?.name?.toLowerCase().includes(kw.toLowerCase()) ||
          ex.primarySubPart?.bodyPart?.name?.toLowerCase().includes(kw.toLowerCase())
        );
      });
    }

    if (candidates.length === 0) {
      candidates = pool.filter((ex) => !usedExerciseIds.has(ex.id));
    }

    if (candidates.length === 0) {
      return pool[0] || FALLBACK_EXERCISES[0];
    }

    const levelMatch = candidates.find((c) => c.level === level);
    return levelMatch || candidates[0];
  };

  // 3. Define Split Blueprints per ACSM frequency guidelines
  let dayBlueprints: DayBlueprint[] = [];

  const defaultSets = level === Level.BEGINNER ? 3 : level === Level.INTERMEDIATE ? 3 : 4;
  const repRange =
    goal === Goal.FAT_LOSS
      ? '10-15'
      : goal === Goal.BULK || goal === Goal.MUSCLE_GROWTH
      ? '8-12'
      : goal === Goal.LEAN_MUSCLE
      ? '8-12'
      : '10-12';

  if (customDays && customDays.length > 0) {
    dayBlueprints = customDays.map((cd, idx) => {
      const dayOffset = cd.dayOffset != null ? cd.dayOffset : idx;
      if (cd.blank) {
        return {
          dayOffset,
          name: cd.name,
          slots: [],
        };
      }

      const lower = cd.name.toLowerCase();
      let slots: SlotRequirement[] = [];

      if (lower.includes('push') || lower.includes('chest')) {
        slots = [
          { subPartNameKeywords: ['Mid Chest', 'CHEST'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Anterior Deltoid', 'Upper Chest', 'SHOULDERS'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Lateral Deltoid', 'SHOULDERS'], targetSets: 4, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Triceps', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
        ];
      } else if (lower.includes('pull') || lower.includes('back')) {
        slots = [
          { subPartNameKeywords: ['Latissimus', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Mid/Lower Trapezius', 'Rhomboids', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Posterior Deltoid', 'SHOULDERS'], targetSets: 3, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Biceps', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
        ];
      } else if (lower.includes('leg') || lower.includes('lower') || lower.includes('quad')) {
        slots = [
          { subPartNameKeywords: ['Quadriceps', 'LEGS'], pattern: MovementPattern.SQUAT, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 150 },
          { subPartNameKeywords: ['Hamstrings', 'LEGS'], pattern: MovementPattern.HINGE, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Calves', 'LEGS'], targetSets: 4, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Rectus Abdominis', 'CORE'], targetSets: 3, targetReps: '15', restSec: 60 },
        ];
      } else if (lower.includes('upper')) {
        slots = [
          { subPartNameKeywords: ['Mid Chest', 'CHEST'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: '8-10', restSec: 120 },
          { subPartNameKeywords: ['Latissimus', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: '8-10', restSec: 120 },
          { subPartNameKeywords: ['Lateral Deltoid', 'SHOULDERS'], targetSets: 3, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Triceps', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
          { subPartNameKeywords: ['Biceps', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
        ];
      } else if (lower.includes('shoulder') || lower.includes('arm')) {
        slots = [
          { subPartNameKeywords: ['Anterior Deltoid', 'SHOULDERS'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Lateral Deltoid', 'SHOULDERS'], targetSets: 4, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Biceps', 'ARMS'], targetSets: 4, targetReps: '10-12', restSec: 60 },
          { subPartNameKeywords: ['Triceps', 'ARMS'], targetSets: 4, targetReps: '10-12', restSec: 60 },
        ];
      } else if (lower.includes('cardio') || lower.includes('hiit') || lower.includes('conditioning')) {
        slots = [
          { subPartNameKeywords: ['Cardio', 'LEGS', 'CORE'], targetSets: 4, targetReps: '15-20', restSec: 45 },
          { subPartNameKeywords: ['Calves', 'LEGS'], targetSets: 3, targetReps: '15-20', restSec: 45 },
        ];
      } else {
        slots = [
          { subPartNameKeywords: ['Quadriceps', 'LEGS'], pattern: MovementPattern.SQUAT, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Mid Chest', 'CHEST'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Latissimus', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Rectus Abdominis', 'CORE'], pattern: MovementPattern.CORE, targetSets: 3, targetReps: '12-15', restSec: 60 },
        ];
      }

      return {
        dayOffset,
        name: cd.name,
        slots,
      };
    });
  } else if (daysPerWeek <= 3) {
    dayBlueprints = [
      {
        dayOffset: 0,
        name: 'Full Body (Session A)',
        slots: [
          { subPartNameKeywords: ['Quadriceps', 'LEGS'], pattern: MovementPattern.SQUAT, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Mid Chest', 'CHEST'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Latissimus', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Hamstrings', 'LEGS'], pattern: MovementPattern.HINGE, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Rectus Abdominis', 'CORE'], pattern: MovementPattern.CORE, targetSets: 3, targetReps: '12-15', restSec: 60 },
        ],
      },
      {
        dayOffset: 2,
        name: 'Full Body (Session B)',
        slots: [
          { subPartNameKeywords: ['Hamstrings', 'Gluteus', 'LEGS'], pattern: MovementPattern.HINGE, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Upper Chest', 'Anterior Deltoid', 'CHEST'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Mid/Lower Trapezius', 'Rhomboids', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Lateral Deltoid', 'SHOULDERS'], targetSets: 3, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Biceps', 'Triceps', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
        ],
      },
    ];

    if (daysPerWeek === 3) {
      dayBlueprints.push({
        dayOffset: 4,
        name: 'Full Body (Session C)',
        slots: [
          { subPartNameKeywords: ['Quadriceps', 'LEGS'], pattern: MovementPattern.SQUAT, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Mid/Lower Trapezius', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Lower Chest', 'Mid Chest', 'CHEST'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Posterior Deltoid', 'SHOULDERS'], targetSets: 3, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Calves', 'Gastrocnemius', 'LEGS'], targetSets: 3, targetReps: '15-20', restSec: 60 },
        ],
      });
    }
  } else if (daysPerWeek === 4) {
    dayBlueprints = [
      {
        dayOffset: 0,
        name: 'Upper Body (Power Focus)',
        slots: [
          { subPartNameKeywords: ['Mid Chest', 'CHEST'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: '6-8', restSec: 150 },
          { subPartNameKeywords: ['Latissimus', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: '6-8', restSec: 120 },
          { subPartNameKeywords: ['Anterior Deltoid', 'SHOULDERS'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: '8-10', restSec: 90 },
          { subPartNameKeywords: ['Mid/Lower Trapezius', 'BACK'], pattern: MovementPattern.PULL, targetSets: 3, targetReps: '8-12', restSec: 90 },
          { subPartNameKeywords: ['Triceps', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
        ],
      },
      {
        dayOffset: 1,
        name: 'Lower Body (Quad & Core Focus)',
        slots: [
          { subPartNameKeywords: ['Quadriceps', 'LEGS'], pattern: MovementPattern.SQUAT, isCompound: true, targetSets: defaultSets, targetReps: '6-8', restSec: 150 },
          { subPartNameKeywords: ['Hamstrings', 'LEGS'], pattern: MovementPattern.HINGE, isCompound: true, targetSets: defaultSets, targetReps: '8-10', restSec: 120 },
          { subPartNameKeywords: ['Calves', 'LEGS'], targetSets: 3, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Rectus Abdominis', 'CORE'], targetSets: 3, targetReps: '12-15', restSec: 60 },
        ],
      },
      {
        dayOffset: 3,
        name: 'Upper Body (Hypertrophy Focus)',
        slots: [
          { subPartNameKeywords: ['Upper Chest', 'CHEST'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: '8-12', restSec: 90 },
          { subPartNameKeywords: ['Mid/Lower Trapezius', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: '8-12', restSec: 90 },
          { subPartNameKeywords: ['Lateral Deltoid', 'SHOULDERS'], targetSets: 4, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Posterior Deltoid', 'SHOULDERS'], targetSets: 3, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Biceps', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
        ],
      },
      {
        dayOffset: 4,
        name: 'Lower Body (Posterior Chain Focus)',
        slots: [
          { subPartNameKeywords: ['Hamstrings', 'Gluteus', 'LEGS'], pattern: MovementPattern.HINGE, isCompound: true, targetSets: defaultSets, targetReps: '8-10', restSec: 120 },
          { subPartNameKeywords: ['Quadriceps', 'LEGS'], pattern: MovementPattern.SQUAT, targetSets: defaultSets, targetReps: '10-12', restSec: 90 },
          { subPartNameKeywords: ['Gluteus Medius', 'LEGS'], targetSets: 3, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Transverse Abdominis', 'CORE'], targetSets: 3, targetReps: '30s hold', restSec: 60 },
        ],
      },
    ];
  } else {
    dayBlueprints = [
      {
        dayOffset: 0,
        name: 'Push Day A (Chest & Triceps)',
        slots: [
          { subPartNameKeywords: ['Mid Chest', 'CHEST'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Anterior Deltoid', 'SHOULDERS'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Lateral Deltoid', 'SHOULDERS'], targetSets: 4, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Triceps', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
        ],
      },
      {
        dayOffset: 1,
        name: 'Pull Day A (Back & Biceps)',
        slots: [
          { subPartNameKeywords: ['Latissimus', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Mid/Lower Trapezius', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Posterior Deltoid', 'SHOULDERS'], targetSets: 3, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Biceps', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
        ],
      },
      {
        dayOffset: 2,
        name: 'Legs Day A (Quads & Calves)',
        slots: [
          { subPartNameKeywords: ['Quadriceps', 'LEGS'], pattern: MovementPattern.SQUAT, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 150 },
          { subPartNameKeywords: ['Hamstrings', 'LEGS'], pattern: MovementPattern.HINGE, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Calves', 'LEGS'], targetSets: 4, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Rectus Abdominis', 'CORE'], targetSets: 3, targetReps: '15', restSec: 60 },
        ],
      },
      {
        dayOffset: 3,
        name: 'Push Day B (Incline & Lateral Delts)',
        slots: [
          { subPartNameKeywords: ['Upper Chest', 'CHEST'], pattern: MovementPattern.PUSH, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Lateral Deltoid', 'SHOULDERS'], targetSets: 4, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Lower Chest', 'Costal', 'CHEST'], targetSets: 3, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Triceps', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
        ],
      },
      {
        dayOffset: 4,
        name: 'Pull Day B (Upper Back & Core)',
        slots: [
          { subPartNameKeywords: ['Mid/Lower Trapezius', 'Rhomboids', 'BACK'], pattern: MovementPattern.PULL, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Latissimus', 'BACK'], pattern: MovementPattern.PULL, targetSets: defaultSets, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Biceps', 'Brachialis', 'ARMS'], targetSets: 3, targetReps: '10-12', restSec: 60 },
          { subPartNameKeywords: ['Transverse Abdominis', 'CORE'], targetSets: 3, targetReps: '15', restSec: 60 },
        ],
      },
    ];

    if (daysPerWeek === 6) {
      dayBlueprints.push({
        dayOffset: 5,
        name: 'Legs Day B (Posterior Chain & Glutes)',
        slots: [
          { subPartNameKeywords: ['Hamstrings', 'Gluteus', 'LEGS'], pattern: MovementPattern.HINGE, isCompound: true, targetSets: defaultSets, targetReps: repRange, restSec: 120 },
          { subPartNameKeywords: ['Quadriceps', 'LEGS'], pattern: MovementPattern.LUNGE, targetSets: 3, targetReps: repRange, restSec: 90 },
          { subPartNameKeywords: ['Gluteus Medius', 'LEGS'], targetSets: 3, targetReps: '12-15', restSec: 60 },
          { subPartNameKeywords: ['Calves', 'LEGS'], targetSets: 3, targetReps: '15-20', restSec: 60 },
        ],
      });
    }
  }

  // 4. Try Persisting Plan in DB Transaction, or create valid fallback object
  try {
    const plan = await prisma.$transaction(async (tx) => {
      const createdPlan = await tx.workoutPlan.create({
        data: {
          userId,
          goal,
          weekStart,
          isManual: false,
        },
      });

      for (const bp of dayBlueprints) {
        const sessionDate = new Date(weekStart);
        sessionDate.setDate(weekStart.getDate() + bp.dayOffset);

        const usedInSession = new Set<string>();
        const estimatedKcal = calculateNetCalories(5.0, userWeightKg, sessionDurationMin);

        const session = await tx.workoutSession.create({
          data: {
            planId: createdPlan.id,
            userId,
            name: bp.name,
            date: sessionDate,
            status: SessionStatus.PLANNED,
            durationMin: sessionDurationMin,
            caloriesEst: estimatedKcal,
          },
        });

        let pos = 1;
        for (const slot of bp.slots) {
          const exercise = pickExerciseForSlot(slot, usedInSession);
          usedInSession.add(exercise.id);

          await tx.sessionItem.create({
            data: {
              sessionId: session.id,
              exerciseId: exercise.id,
              position: pos++,
              targetSets: slot.targetSets,
              targetReps: slot.targetReps,
              restSec: slot.restSec,
            },
          });
        }
      }

      return tx.workoutPlan.findUnique({
        where: { id: createdPlan.id },
        include: {
          sessions: {
            include: {
              items: {
                include: {
                  exercise: {
                    include: { primarySubPart: { include: { bodyPart: true } }, media: true },
                  },
                  logs: true,
                },
                orderBy: { position: 'asc' },
              },
            },
            orderBy: { date: 'asc' },
          },
        },
      });
    });

    if (plan) {
      inMemoryPlanStore.set(userId, plan);
      return plan;
    }
  } catch (txErr) {
    console.warn('⚠️ [Generator] Database transaction fallback triggered:', txErr);
  }

  // Fallback in-memory constructed plan for offline / remote DB timeout resilience
  const fallbackPlanId = `plan-${Date.now()}`;
  const constructedSessions = dayBlueprints.map((bp, sIndex) => {
    const sessionDate = new Date(weekStart);
    sessionDate.setDate(weekStart.getDate() + bp.dayOffset);
    const sessionId = `session-${fallbackPlanId}-${sIndex}`;

    const usedInSession = new Set<string>();
    const items = bp.slots.map((slot, pIndex) => {
      const exercise = pickExerciseForSlot(slot, usedInSession);
      usedInSession.add(exercise.id);

      return {
        id: `item-${sessionId}-${pIndex}`,
        sessionId,
        exerciseId: exercise.id,
        exercise,
        position: pIndex + 1,
        targetSets: slot.targetSets,
        targetReps: slot.targetReps,
        restSec: slot.restSec,
        logs: [],
      };
    });

    return {
      id: sessionId,
      planId: fallbackPlanId,
      userId,
      name: bp.name,
      date: sessionDate.toISOString().split('T')[0],
      status: 'PLANNED',
      durationMin: sessionDurationMin,
      caloriesEst: calculateNetCalories(5.0, userWeightKg, sessionDurationMin),
      items,
    };
  });

  const fallbackPlan = {
    id: fallbackPlanId,
    userId,
    goal,
    weekStart: weekStart.toISOString(),
    isManual: false,
    sessions: constructedSessions,
  };

  inMemoryPlanStore.set(userId, fallbackPlan);
  return fallbackPlan;
}

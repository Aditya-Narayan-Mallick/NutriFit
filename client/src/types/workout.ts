export type Discipline = 'GYM' | 'CALISTHENICS' | 'YOGA' | 'CARDIO' | 'MOBILITY';
export type Level = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type MovementPattern = 'PUSH' | 'PULL' | 'SQUAT' | 'HINGE' | 'LUNGE' | 'CARRY' | 'CORE' | 'CARDIO' | 'MOBILITY';
export type MechanicType = 'COMPOUND' | 'ISOLATION';
export type SessionStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'PARTIAL' | 'SKIPPED';
export type Goal = 'FAT_LOSS' | 'MAINTAIN' | 'LEAN_MUSCLE' | 'MUSCLE_GROWTH' | 'BULK';

export type SubPartStatus = 'CORE' | 'VIEW' | 'SUPPORT';

export interface BodyPart {
  id: string;
  name: string;
  subParts: SubPart[];
}

export interface SubPart {
  id: string;
  bodyPartId: string;
  name: string;
  status?: SubPartStatus;
  parentId?: string | null;
  bodyPart?: BodyPart;
  _count?: {
    exercises: number;
  };
}

export interface ExerciseMedia {
  id: string;
  exerciseId: string;
  type: string;
  url: string;
  posterUrl?: string | null;
  altText: string;
  source: string;
  license: string;
  attribution?: string | null;
}

export interface Exercise {
  id: string;
  name: string;
  aliases: string[];
  discipline: Discipline;
  primarySubPartId: string;
  primarySubPart: SubPart;
  secondaryMuscles: string[];
  pattern: MovementPattern;
  mechanic?: MechanicType | null;
  equipment: string[];
  level: Level;
  met: number;
  progressionGroupId?: string | null;
  progressionLevel?: number | null;
  sanskritName?: string | null;
  yogaCategory?: string | null;
  holdSeconds?: number | null;
  breathCue?: string | null;
  setup?: string | null;
  steps: string[];
  breathing?: string | null;
  mistakes: string[];
  safetyTips: string[];
  regressionId?: string | null;
  progressionId?: string | null;
  contraindications: string[];
  category?: string | null;
  status: string;
  media: ExerciseMedia[];
  isAIGenerated?: boolean;
}

export interface SetLog {
  id?: string;
  setNo: number;
  reps?: number | null;
  weightKg?: number | null;
  rpe?: number | null;
  durationSec?: number | null;
  distanceM?: number | null;
  completed: boolean;
  isWarmup?: boolean;
}

export interface SessionItem {
  id: string;
  sessionId: string;
  exerciseId: string;
  exercise: Exercise;
  position: number;
  targetSets: number;
  targetReps: string;
  restSec: number;
  groupId?: string | null;
  groupOrder?: number | null;
  logs: SetLog[];
}

export interface WorkoutSession {
  id: string;
  planId?: string | null;
  userId: string;
  name: string;
  date: string;
  status: SessionStatus;
  durationMin?: number | null;
  caloriesEst?: number | null;
  items: SessionItem[];
}

export interface WorkoutPlan {
  id: string;
  userId: string;
  goal: Goal;
  weekStart: string;
  isManual: boolean;
  sessions: WorkoutSession[];
}

export interface OverloadSuggestion {
  shouldProgress: boolean;
  type: 'WEIGHT' | 'REPS' | 'MAINTAIN' | 'DELOAD';
  suggestedWeightKg?: number;
  suggestedReps?: number;
  reason: string;
}

export interface PersonalRecord {
  id: string;
  userId: string;
  exerciseId: string;
  exercise?: Exercise;
  type: string;
  value: number;
  date: string;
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

export interface WorkoutProgressSummary {
  totalCompletedSessions: number;
  weeklyMuscleVolume: Record<string, number>;
  personalRecords: PersonalRecord[];
  acwr?: ACWRMetrics;
  recoveryReadiness?: MuscleRecoveryStatus[];
}

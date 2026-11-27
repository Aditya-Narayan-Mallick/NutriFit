import { api } from './api';
import {
  BodyPart,
  Exercise,
  WorkoutPlan,
  WorkoutSession,
  SessionItem,
  WorkoutProgressSummary,
  OverloadSuggestion,
  Discipline,
  Level,
  Goal,
} from '../types/workout';

export const workoutService = {
  async getBodyParts(): Promise<{ bodyParts: BodyPart[] }> {
    return api.get('/workouts/body-parts');
  },

  async getExercises(params?: {
    bodyPartId?: string;
    subPartId?: string;
    discipline?: Discipline;
    level?: Level;
    equipment?: string;
    q?: string;
  }): Promise<{ exercises: Exercise[] }> {
    const query = new URLSearchParams();
    if (params?.bodyPartId) query.set('bodyPartId', params.bodyPartId);
    if (params?.subPartId) query.set('subPartId', params.subPartId);
    if (params?.discipline) query.set('discipline', params.discipline);
    if (params?.level) query.set('level', params.level);
    if (params?.equipment) query.set('equipment', params.equipment);
    if (params?.q) query.set('q', params.q);

    return api.get(`/workouts/exercises?${query.toString()}`);
  },

  async getExerciseById(id: string): Promise<{ exercise: Exercise; regression?: Exercise | null; progression?: Exercise | null }> {
    return api.get(`/workouts/exercises/${id}`);
  },

  async generateExerciseGuide(id: string): Promise<{ exercise: Exercise; guide: any }> {
    return api.post(`/workouts/exercises/${id}/generate-guide`);
  },

  async getExerciseAlternatives(id: string): Promise<{ alternatives: Exercise[] }> {
    return api.get(`/workouts/exercises/${id}/alternatives`);
  },

  async createCustomExercise(data: any): Promise<{ exercise: Exercise }> {
    return api.post('/workouts/exercises/custom', data);
  },

  async generatePlan(data: {
    goal?: Goal;
    discipline?: Discipline;
    level?: Level;
    daysPerWeek: number;
    availableEquipment?: string[];
    injuries?: string[];
    sessionDurationMin?: number;
    weekStart: string;
    customDays?: Array<{
      name: string;
      dayOffset?: number;
      blank?: boolean;
    }>;
  }): Promise<{ message: string; plan: WorkoutPlan }> {
    return api.post('/workouts/plans/generate', data);
  },

  async getActivePlan(): Promise<{ plan: WorkoutPlan | null }> {
    return api.get('/workouts/plan/active');
  },

  async swapExercise(data: { sessionItemId: string; newExerciseId: string }): Promise<{ message: string; item: SessionItem }> {
    return api.post('/workouts/plans/swap-exercise', data);
  },

  async logSession(data: {
    sessionId: string;
    status?: string;
    durationMin?: number;
    setLogs?: Array<{
      itemId: string;
      sets: Array<{
        setNo: number;
        reps?: number;
        weightKg?: number;
        rpe?: number;
        durationSec?: number;
        distanceM?: number;
        completed: boolean;
      }>;
    }>;
  }): Promise<{
    message: string;
    session: WorkoutSession;
    netCaloriesBurned: number;
    overloadInsights: Array<{ exerciseName: string; suggestion: OverloadSuggestion }>;
    personalRecordsAchieved: Array<{ exerciseName: string; type: string; value: number; unit: string }>;
  }> {
    return api.post('/workouts/sessions/log', data);
  },

  async addExerciseToSession(data: {
    sessionId: string;
    exerciseId: string;
    targetSets?: number;
    targetReps?: string;
    restSec?: number;
  }): Promise<{ message: string; item: SessionItem }> {
    return api.post('/workouts/sessions/items', data);
  },

  async removeExerciseFromSession(itemId: string): Promise<{ message: string }> {
    return api.delete(`/workouts/sessions/items/${itemId}`);
  },

  async updateSessionItem(
    itemId: string,
    data: {
      targetSets?: number;
      targetReps?: string;
      restSec?: number;
      position?: number;
    }
  ): Promise<{ message: string; item?: SessionItem }> {
    return api.patch(`/workouts/sessions/items/${itemId}`, data);
  },

  async addSessionDay(data: {
    planId: string;
    name: string;
    date: string;
    durationMin?: number;
  }): Promise<{ message: string; session: WorkoutSession }> {
    return api.post('/workouts/plans/days', data);
  },

  async removeSessionDay(sessionId: string): Promise<{ message: string }> {
    return api.delete(`/workouts/sessions/${sessionId}`);
  },

  async updateSession(
    sessionId: string,
    data: {
      name?: string;
      durationMin?: number;
      date?: string;
    }
  ): Promise<{ message: string; session?: WorkoutSession }> {
    return api.patch(`/workouts/sessions/${sessionId}`, data);
  },

  async getProgressSummary(): Promise<WorkoutProgressSummary> {
    return api.get('/workouts/progress/summary');
  },
};


import { api } from './api';

export interface ParsedMealItem {
  rawText: string;
  foodId: string | null;
  foodName: string;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: number;
}

export interface ParseMealResponse {
  parsedItems: ParsedMealItem[];
  summary: {
    totalCalories: number;
    totalProtein: number;
    totalCarbs: number;
    totalFat: number;
  };
}

export interface VisionNutritionResponse {
  plateRecognitionStatus: string;
  detectedItemsCount: number;
  analyzedItems: Array<{
    foodId: string;
    foodName: string;
    quantity: number;
    unit: string;
    confidence: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }>;
  summary: {
    totalCalories: number;
    totalProtein: number;
    totalCarbs: number;
    totalFat: number;
  };
}

export interface NutrientGapRecommendation {
  nutrientCode: string;
  targetLevel: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  message: string;
  recommendedWholeFoods: string[];
  recommendedSupplement: string;
}

export interface WorkoutAdviceResponse {
  fatigueLevel: string;
  goal: string;
  adviceSummary: string;
  recommendedActions: string[];
  substitutions: Array<{ muscleGroup: string; recommendation: string }>;
}

export interface ChatAdvisorResponse {
  reply: string;
  userContextSnapshot: {
    caloriesTarget: number;
    caloriesConsumed: number;
    proteinTarget: number;
    proteinConsumed: number;
    carbsTarget: number;
    carbsConsumed: number;
    fatTarget: number;
    fatConsumed: number;
    dietType: string;
    goal: string;
  };
  suggestedFollowUps: string[];
}

export const aiService = {
  async parseMeal(text: string, mealId?: string): Promise<ParseMealResponse> {
    return api.post<ParseMealResponse>('/ai/parse-meal', { text, mealId });
  },

  async analyzePlatePhoto(data: { imageDescription?: string; imageBase64?: string; mimeType?: string; fileName?: string }): Promise<VisionNutritionResponse> {
    return api.post<VisionNutritionResponse>('/ai/vision-nutrition', data, { timeoutMs: 35000 });
  },

  async getNutrientAdvice(days = 7): Promise<{ analysisDays: number; dietType: string; recommendations: NutrientGapRecommendation[] }> {
    return api.post('/ai/nutrient-advisor', { days });
  },

  async getWorkoutAdvice(data: { fatigueLevel: string; sorenessMuscles?: string[]; missedDays?: number }): Promise<WorkoutAdviceResponse> {
    return api.post<WorkoutAdviceResponse>('/ai/workout-advisor', data);
  },

  async chatAdvisor(
    message: string,
    history: Array<{ role: 'user' | 'assistant' | 'model'; content: string }> = []
  ): Promise<ChatAdvisorResponse> {
    return api.post<ChatAdvisorResponse>('/ai/chat', { message, history }, { timeoutMs: 25000 });
  },
};

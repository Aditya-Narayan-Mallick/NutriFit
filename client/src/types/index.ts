export interface User {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  profile?: Profile | null;
}

export interface Profile {
  id: string;
  userId: string;
  dob: string;
  sex: 'MALE' | 'FEMALE' | 'OTHER';
  heightCm: number;
  weightKg: number;
  activity: 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'VERY_ACTIVE' | 'ATHLETE';
  goal: 'FAT_LOSS' | 'MAINTAIN' | 'LEAN_MUSCLE' | 'MUSCLE_GROWTH' | 'BULK';
  dietType?: string | null;
  avatar?: string | null;
}

export interface NutrientItem {
  code: string;
  name: string;
  amount?: number;
  current?: number;
  target?: number;
  unit: string;
  percentage?: number;
  source?: string;
  category?: string;
}

export interface Food {
  id: string;
  name: string;
  type: 'FOOD' | 'SUPPLEMENT' | 'RECIPE';
  servingSizeG: number;
  servingLabel?: string;
  source?: string;
  isCustom?: boolean;
  nutrients: Array<{
    code: string;
    name: string;
    amount: number;
    unit: string;
    category?: string;
  }>;
}

export interface MealLogItem {
  id: string;
  foodId: string;
  name: string;
  quantity: number;
  unit: string;
  servingSizeG: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  nutrients: Record<string, number>;
}

export interface MealSectionData {
  mealId: string;
  name: string;
  position: number;
  isDefault: boolean;
  mealLogId: string | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  items: MealLogItem[];
}

export interface DailyDashboardData {
  date: string;
  summary: {
    targetCalories: number;
    consumedCalories: number;
    remainingCalories: number;
    progressPercent: number;
    isOverLimit: boolean;
    goal: string;
  };
  macros: {
    protein: { current: number; target: number; unit: string; calPercentage: number };
    carbs: { current: number; target: number; unit: string; calPercentage: number };
    fat: { current: number; target: number; unit: string; calPercentage: number };
  };
  mealDistribution: Array<{ name: string; calories: number; percentage: number }>;
  micronutrients: Array<{
    code: string;
    name: string;
    unit: string;
    current: number;
    target: number;
    percentage: number;
    source: string;
  }>;
}

export interface WeeklyDashboardData {
  weekStart: string;
  days: Array<{
    day: string;
    date: string;
    kcal: number;
    target: number;
    status: 'complete' | 'today' | 'upcoming' | 'missed';
  }>;
}

export * from './workout';


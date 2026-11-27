import { api } from './api';
import { DailyDashboardData, WeeklyDashboardData, Food, MealSectionData } from '../types';

export const nutritionService = {
  async getDailyDashboard(date?: string): Promise<DailyDashboardData> {
    const query = date ? `?date=${date}` : '';
    return api.get<DailyDashboardData>(`/dashboard/daily${query}`);
  },

  async getWeeklyDashboard(startDate?: string): Promise<WeeklyDashboardData> {
    const query = startDate ? `?startDate=${startDate}` : '';
    return api.get<WeeklyDashboardData>(`/dashboard/weekly${query}`);
  },

  async getMealLogs(date: string): Promise<{ date: string; summary: any; meals: MealSectionData[] }> {
    return api.get(`/meals/logs/${date}`);
  },

  async searchFoods(query: string, type?: string, page = 1): Promise<{ total: number; data: Food[] }> {
    const params = new URLSearchParams({
      q: query,
      page: page.toString(),
      limit: '20',
      ...(type ? { type } : {}),
    });
    return api.get(`/foods?${params.toString()}`);
  },

  async createMealSection(name: string, position?: number): Promise<any> {
    return api.post('/meals/sections', { name, position });
  },

  async deleteMealSection(sectionId: string): Promise<any> {
    return api.delete(`/meals/sections/${sectionId}`);
  },

  async logMealItem(date: string, mealId: string, foodId: string, quantity: number, unit = 'g'): Promise<any> {
    return api.post(`/meals/logs/${date}/items`, { mealId, foodId, quantity, unit });
  },

  async updateMealItem(itemId: string, quantity: number, unit?: string): Promise<any> {
    return api.patch(`/meals/items/${itemId}`, { quantity, unit });
  },

  async deleteMealItem(itemId: string): Promise<any> {
    return api.delete(`/meals/items/${itemId}`);
  },

  async overrideTarget(nutrientCode: string, value: number): Promise<any> {
    return api.put('/targets/override', { nutrientCode, value });
  },

  async resetTargets(): Promise<any> {
    return api.post('/targets/reset');
  },

  async createCustomFood(data: any): Promise<any> {
    return api.post('/foods/custom', data);
  },

  async getSavedFoods(query = ''): Promise<{ total: number; data: Food[] }> {
    const params = query ? `?q=${encodeURIComponent(query)}` : '';
    return api.get(`/foods/saved${params}`);
  },

  async saveCatalogFood(foodId: string): Promise<any> {
    return api.post(`/foods/save-from-catalog/${foodId}`);
  },

  async deleteSavedFood(foodId: string): Promise<any> {
    return api.delete(`/foods/saved/${foodId}`);
  },

  // Weight History (FR-1.3)
  async getWeightHistory(): Promise<{ logs: Array<{ id: string; weightKg: number; date: string }> }> {
    return api.get('/profile/weight');
  },

  async logWeight(weightKg: number, date?: string): Promise<any> {
    return api.post('/profile/weight', { weightKg, date });
  },

  // Custom Nutrient Selection Reorder (FR-3.8)
  async getNutrientSelections(): Promise<{ selections: any[] }> {
    return api.get('/profile/nutrient-selections');
  },

  async updateNutrientSelections(nutrientIds: string[]): Promise<any> {
    return api.put('/profile/nutrient-selections', { nutrientIds });
  },

  // GDPR Data Export (FR-1.4, NFR-4)
  async exportUserData(): Promise<any> {
    return api.get('/profile/export');
  },

  async deleteAccount(): Promise<any> {
    return api.delete('/profile/account');
  },
};

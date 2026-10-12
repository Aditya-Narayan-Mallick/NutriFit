import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import { prisma } from '../config/prisma.js';

export async function getDailyDashboard(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const dateStr = (req.query.date as string) || new Date().toISOString().split('T')[0];
  const targetDate = new Date(`${dateStr}T00:00:00.000Z`);

  try {
    // 1. Fetch Profile and Nutrition Targets
    const [profile, targets, allNutrients] = await Promise.all([
      prisma.profile.findUnique({ where: { userId } }),
      prisma.nutritionTarget.findMany({
        where: { userId },
        include: { nutrient: true },
      }),
      prisma.nutrient.findMany({
        include: { references: true },
      }),
    ]);

    const targetMap: Record<string, number> = {};
    targets.forEach((t: any) => {
      targetMap[t.nutrient.code] = t.value;
    });

    const calTarget = targetMap['CALORIES'] || 2450;
    const proteinTarget = targetMap['PROTEIN'] || 150;
    const carbsTarget = targetMap['CARBS'] || 250;
    const fatTarget = targetMap['FAT'] || 65;

    // 2. Fetch Meal Logs for this date
    const meals = await prisma.meal.findMany({
      where: { userId },
      orderBy: { position: 'asc' },
      include: {
        logs: {
          where: { date: targetDate },
          include: {
            items: {
              include: {
                food: {
                  include: {
                    nutrients: {
                      include: { nutrient: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;
    const nutrientTotals: Record<string, number> = {};
    const mealBreakdown: Array<{ name: string; calories: number; percentage: number; color?: string }> = [];

    meals.forEach((meal: any) => {
      let mealCal = 0;
      (meal.logs[0]?.items || []).forEach((item: any) => {
        const ratio = item.quantity / (item.food.servingSizeG || 100);
        item.food.nutrients.forEach((fn: any) => {
          const amt = fn.amount * ratio;
          nutrientTotals[fn.nutrient.code] = (nutrientTotals[fn.nutrient.code] || 0) + amt;
        });
      });

      mealCal = (meal.logs[0]?.items || []).reduce((acc: number, item: any) => {
        const ratio = item.quantity / (item.food.servingSizeG || 100);
        const cal = item.food.nutrients.find((n: any) => n.nutrient.code === 'CALORIES')?.amount || 0;
        return acc + (cal * ratio);
      }, 0);

      mealBreakdown.push({
        name: meal.name,
        calories: Math.round(mealCal),
        percentage: 0,
      });
    });

    totalCalories = Math.round(nutrientTotals['CALORIES'] || 0);
    totalProtein = Math.round((nutrientTotals['PROTEIN'] || 0) * 10) / 10;
    totalCarbs = Math.round((nutrientTotals['CARBS'] || 0) * 10) / 10;
    totalFat = Math.round((nutrientTotals['FAT'] || 0) * 10) / 10;

    mealBreakdown.forEach(m => {
      m.percentage = totalCalories > 0 ? Math.round((m.calories / totalCalories) * 100) : 0;
    });

    // Calculate Macro Percentages by Calories (4-4-9 rule)
    const proteinKcal = totalProtein * 4;
    const carbsKcal = totalCarbs * 4;
    const fatKcal = totalFat * 9;
    const macroSumKcal = proteinKcal + carbsKcal + fatKcal || 1;

    // Format Micronutrient Progress
    const micronutrientCodes = ['FIBER', 'SODIUM', 'POTASSIUM', 'CALCIUM', 'IRON', 'VIT_D', 'VIT_B12', 'SUGAR'];
    const micronutrientsList = allNutrients
      .filter((n: any) => micronutrientCodes.includes(n.code))
      .map((n: any) => {
        const current = Math.round((nutrientTotals[n.code] || 0) * 10) / 10;
        const refTarget = targetMap[n.code] || n.references[0]?.value || 0;
        const pct = refTarget > 0 ? Math.min(200, Math.round((current / refTarget) * 100)) : 0;
        return {
          code: n.code,
          name: n.name,
          unit: n.unit,
          current,
          target: refTarget,
          percentage: pct,
          source: n.references[0]?.source || 'DRI / ICMR-NIN',
        };
      });

    res.json({
      date: dateStr,
      summary: {
        targetCalories: calTarget,
        consumedCalories: totalCalories,
        remainingCalories: Math.max(0, calTarget - totalCalories),
        progressPercent: Math.min(100, Math.round((totalCalories / calTarget) * 100)),
        isOverLimit: totalCalories > calTarget,
        goal: profile?.goal || 'MAINTAIN',
      },
      macros: {
        protein: {
          current: totalProtein,
          target: proteinTarget,
          unit: 'g',
          calPercentage: Math.round((proteinKcal / macroSumKcal) * 100),
        },
        carbs: {
          current: totalCarbs,
          target: carbsTarget,
          unit: 'g',
          calPercentage: Math.round((carbsKcal / macroSumKcal) * 100),
        },
        fat: {
          current: totalFat,
          target: fatTarget,
          unit: 'g',
          calPercentage: Math.round((fatKcal / macroSumKcal) * 100),
        },
      },
      mealDistribution: mealBreakdown,
      micronutrients: micronutrientsList,
    });
  } catch (err) {
    console.warn('⚠️ [DailyDashboard] Returning offline fallback dashboard.');
    res.json({
      date: dateStr,
      summary: {
        targetCalories: 2450,
        consumedCalories: 0,
        remainingCalories: 2450,
        progressPercent: 0,
        isOverLimit: false,
        goal: 'MAINTAIN',
      },
      macros: {
        protein: { current: 0, target: 150, unit: 'g', calPercentage: 0 },
        carbs: { current: 0, target: 250, unit: 'g', calPercentage: 0 },
        fat: { current: 0, target: 65, unit: 'g', calPercentage: 0 },
      },
      mealDistribution: [
        { name: 'Breakfast', calories: 0, percentage: 0 },
        { name: 'Lunch', calories: 0, percentage: 0 },
        { name: 'Dinner', calories: 0, percentage: 0 },
        { name: 'Snacks', calories: 0, percentage: 0 },
      ],
      micronutrients: [
        { code: 'FIBER', name: 'Dietary Fiber', current: 0, target: 38, unit: 'g', percentage: 0, source: 'DRI RDA' },
        { code: 'SODIUM', name: 'Sodium', current: 0, target: 2000, unit: 'mg', percentage: 0, source: 'WHO Limit' },
        { code: 'POTASSIUM', name: 'Potassium', current: 0, target: 3500, unit: 'mg', percentage: 0, source: 'ICMR-NIN' },
        { code: 'IRON', name: 'Iron', current: 0, target: 19, unit: 'mg', percentage: 0, source: 'ICMR-NIN' },
        { code: 'CALCIUM', name: 'Calcium', current: 0, target: 1000, unit: 'mg', percentage: 0, source: 'ICMR-NIN' },
        { code: 'VIT_D', name: 'Vitamin D', current: 0, target: 600, unit: 'IU', percentage: 0, source: 'DRI RDA' },
        { code: 'VIT_B12', name: 'Vitamin B12', current: 0, target: 2.5, unit: 'mcg', percentage: 0, source: 'ICMR-NIN' },
      ],
    });
  }
}

export async function getWeeklyDashboard(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const today = new Date();
  
  // Calculate start of current week (Monday)
  const currentDay = today.getDay(); // 0 is Sunday, 1 is Monday
  const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  try {
    const calTargetRecord = await prisma.nutritionTarget.findFirst({
      where: {
        userId,
        nutrient: { code: 'CALORIES' },
      },
    });
    const targetCalories = calTargetRecord?.value || 2450;

    const weekData = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const targetDate = new Date(`${dateStr}T00:00:00.000Z`);

      const logs = await prisma.mealLog.findMany({
        where: {
          userId,
          date: targetDate,
        },
        include: {
          items: {
            include: {
              food: {
                include: {
                  nutrients: {
                    include: { nutrient: true },
                  },
                },
              },
            },
          },
        },
      });

      let dayKcal = 0;
      logs.forEach((l: any) => {
        l.items.forEach((item: any) => {
          const ratio = item.quantity / (item.food.servingSizeG || 100);
          const cal = item.food.nutrients.find((n: any) => n.nutrient.code === 'CALORIES')?.amount || 0;
          dayKcal += cal * ratio;
        });
      });

      const isToday = dateStr === today.toISOString().split('T')[0];
      const isPast = d < new Date(today.getFullYear(), today.getMonth(), today.getDate());

      let status = 'upcoming';
      if (isToday) status = 'today';
      else if (isPast && dayKcal > 0) status = 'complete';
      else if (isPast) status = 'missed';

      weekData.push({
        day: daysOfWeek[i],
        date: dateStr,
        kcal: Math.round(dayKcal),
        target: targetCalories,
        status,
      });
    }

    res.json({
      weekStart: monday.toISOString().split('T')[0],
      days: weekData,
    });
  } catch (err) {
    console.warn('⚠️ [WeeklyDashboard] Returning fallback weekly adherence.');
    const weekData = daysOfWeek.map((day, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const isToday = dateStr === today.toISOString().split('T')[0];
      return {
        day,
        date: dateStr,
        kcal: 0,
        target: 2450,
        status: isToday ? 'today' : 'upcoming',
      };
    });

    res.json({
      weekStart: monday.toISOString().split('T')[0],
      days: weekData,
    });
  }
}

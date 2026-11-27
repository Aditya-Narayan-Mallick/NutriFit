import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import { prisma } from '../config/prisma.js';
import { 
  createMealSectionSchema, 
  logMealItemSchema, 
  updateMealItemSchema, 
  copyMealSchema 
} from '../schemas/meal.schema.js';

export async function getMealSections(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  try {
    const sections = await prisma.meal.findMany({
      where: { userId },
      orderBy: { position: 'asc' },
    });

    if (sections && sections.length > 0) {
      res.json({ sections });
      return;
    }
  } catch (err) {
    console.warn('⚠️ [MealSections] Using default meal sections.');
  }

  res.json({
    sections: [
      { id: 'sec-breakfast', name: 'Breakfast', position: 0, isDefault: true },
      { id: 'sec-lunch', name: 'Lunch', position: 1, isDefault: true },
      { id: 'sec-dinner', name: 'Dinner', position: 2, isDefault: true },
      { id: 'sec-snacks', name: 'Snacks', position: 3, isDefault: true },
    ],
  });
}

export async function createMealSection(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const data = createMealSectionSchema.parse(req.body);

  try {
    const count = await prisma.meal.count({ where: { userId } });
    if (count === 0) {
      // Seed default 4 meal sections so they remain visible alongside new custom sections
      await prisma.meal.createMany({
        data: [
          { userId, name: 'Breakfast', position: 0, isDefault: true },
          { userId, name: 'Lunch', position: 1, isDefault: true },
          { userId, name: 'Dinner', position: 2, isDefault: true },
          { userId, name: 'Snacks', position: 3, isDefault: true },
        ],
      });
    }

    const currentCount = await prisma.meal.count({ where: { userId } });
    const position = data.position ?? currentCount;

    const section = await prisma.meal.create({
      data: {
        userId,
        name: data.name.trim(),
        position,
        isDefault: false,
      },
    });

    res.status(201).json({ section });
  } catch (err: any) {
    console.error('⚠️ [createMealSection] error:', err);
    res.status(500).json({ error: err.message || 'Failed to create meal section' });
  }
}

export async function deleteMealSection(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const sectionId = req.params.sectionId as string;

  try {
    const section = await prisma.meal.findFirst({
      where: { id: sectionId, userId },
    });

    if (!section) {
      res.status(404).json({ error: 'Meal section not found or unauthorized' });
      return;
    }

    if (section.isDefault) {
      res.status(400).json({ error: 'Default meal sections cannot be removed' });
      return;
    }

    await prisma.meal.delete({
      where: { id: sectionId },
    });

    res.json({ message: 'Meal section deleted successfully' });
  } catch (err: any) {
    console.error('⚠️ [deleteMealSection] error:', err);
    res.status(500).json({ error: err.message || 'Failed to delete meal section' });
  }
}

export async function getMealLogsByDate(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const { date } = req.params; // YYYY-MM-DD
  const targetDate = new Date(`${date}T00:00:00.000Z`);

  try {
    const meals = await prisma.meal.findMany({
      where: { userId },
      orderBy: { position: 'asc' },
      include: {
        logs: {
          where: {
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
        },
      },
    });

    // Calculate aggregated totals per meal and per day
    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;
    const nutrientTotals: Record<string, { name: string; code: string; unit: string; total: number }> = {};

    const structuredMeals = meals.map(meal => {
      let mealCalories = 0;
      let mealProtein = 0;
      let mealCarbs = 0;
      let mealFat = 0;

      const items = (meal.logs[0]?.items || []).map(item => {
        const servingG = item.food.servingSizeG || 100;
        const ratio = item.quantity / servingG;

        const itemNutrients: Record<string, number> = {};
        item.food.nutrients.forEach(fn => {
          const amount = Math.round(fn.amount * ratio * 10) / 10;
          itemNutrients[fn.nutrient.code] = amount;

          if (!nutrientTotals[fn.nutrient.code]) {
            nutrientTotals[fn.nutrient.code] = {
              name: fn.nutrient.name,
              code: fn.nutrient.code,
              unit: fn.nutrient.unit,
              total: 0,
            };
          }
          nutrientTotals[fn.nutrient.code].total += amount;
        });

        const cal = itemNutrients['CALORIES'] || 0;
        const prot = itemNutrients['PROTEIN'] || 0;
        const carb = itemNutrients['CARBS'] || 0;
        const fat = itemNutrients['FAT'] || 0;

        mealCalories += cal;
        mealProtein += prot;
        mealCarbs += carb;
        mealFat += fat;

        return {
          id: item.id,
          foodId: item.food.id,
          name: item.food.name,
          quantity: item.quantity,
          unit: item.unit,
          servingSizeG: item.food.servingSizeG,
          calories: cal,
          protein: prot,
          carbs: carb,
          fat: fat,
          nutrients: itemNutrients,
        };
      });

      totalCalories += mealCalories;
      totalProtein += mealProtein;
      totalCarbs += mealCarbs;
      totalFat += mealFat;

      return {
        mealId: meal.id,
        name: meal.name,
        position: meal.position,
        isDefault: meal.isDefault,
        mealLogId: meal.logs[0]?.id || null,
        calories: Math.round(mealCalories),
        protein: Math.round(mealProtein * 10) / 10,
        carbs: Math.round(mealCarbs * 10) / 10,
        fat: Math.round(mealFat * 10) / 10,
        items,
      };
    });

    res.json({
      date,
      summary: {
        calories: Math.round(totalCalories),
        protein: Math.round(totalProtein * 10) / 10,
        carbs: Math.round(totalCarbs * 10) / 10,
        fat: Math.round(totalFat * 10) / 10,
        nutrients: Object.values(nutrientTotals).map(n => ({
          ...n,
          total: Math.round(n.total * 10) / 10,
        })),
      },
      meals: structuredMeals,
    });
    return;
  } catch (err) {
    console.warn('⚠️ [MealLogsByDate] Using fallback meal sections.');
  }

  res.json({
    date,
    summary: {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      nutrients: [],
    },
    meals: [
      { mealId: 'sec-breakfast', name: 'Breakfast', position: 0, isDefault: true, mealLogId: null, calories: 0, protein: 0, carbs: 0, fat: 0, items: [] },
      { mealId: 'sec-lunch', name: 'Lunch', position: 1, isDefault: true, mealLogId: null, calories: 0, protein: 0, carbs: 0, fat: 0, items: [] },
      { mealId: 'sec-dinner', name: 'Dinner', position: 2, isDefault: true, mealLogId: null, calories: 0, protein: 0, carbs: 0, fat: 0, items: [] },
      { mealId: 'sec-snacks', name: 'Snacks', position: 3, isDefault: true, mealLogId: null, calories: 0, protein: 0, carbs: 0, fat: 0, items: [] },
    ],
  });
}

export async function logMealItem(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const { date } = req.params; // YYYY-MM-DD
  const data = logMealItemSchema.parse(req.body);
  const targetDate = new Date(`${date}T00:00:00.000Z`);

  // Ensure the meal section belongs to this user (prevent logging into another user's meal)
  if (!data.mealId.startsWith('sec-')) {
    const mealOwner = await prisma.meal.findFirst({
      where: { id: data.mealId, userId },
    });
    if (!mealOwner) {
      res.status(404).json({ error: 'Meal section not found or unauthorized' });
      return;
    }
  }

  // Ensure MealLog exists for user, meal, and date
  let mealLog = await prisma.mealLog.findFirst({
    where: {
      userId,
      mealId: data.mealId,
      date: targetDate,
    },
  });

  if (!mealLog) {
    mealLog = await prisma.mealLog.create({
      data: {
        userId,
        mealId: data.mealId,
        date: targetDate,
      },
    });
  }

  const logItem = await prisma.mealLogItem.create({
    data: {
      mealLogId: mealLog.id,
      foodId: data.foodId,
      quantity: data.quantity,
      unit: data.unit,
    },
    include: {
      food: {
        include: {
          nutrients: {
            include: { nutrient: true },
          },
        },
      },
    },
  });

  res.status(201).json({
    message: 'Food logged successfully',
    item: logItem,
  });
}

export async function updateMealItem(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const itemId = req.params.itemId as string;
  const data = updateMealItemSchema.parse(req.body);

  const existingItem = await prisma.mealLogItem.findUnique({
    where: { id: itemId },
    include: { mealLog: true } as any,
  });

  if (!existingItem || (existingItem as any).mealLog?.userId !== userId) {
    res.status(404).json({ error: 'Log item not found or unauthorized' });
    return;
  }

  const updatedItem = await prisma.mealLogItem.update({
    where: { id: itemId },
    data: {
      quantity: data.quantity,
      ...(data.unit ? { unit: data.unit } : {}),
    },
  });

  res.json({
    message: 'Log item updated successfully',
    item: updatedItem,
  });
}

export async function deleteMealItem(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const itemId = req.params.itemId as string;

  const existingItem = await prisma.mealLogItem.findUnique({
    where: { id: itemId },
    include: { mealLog: true } as any,
  });

  if (!existingItem || (existingItem as any).mealLog?.userId !== userId) {
    res.status(404).json({ error: 'Log item not found or unauthorized' });
    return;
  }

  await prisma.mealLogItem.delete({
    where: { id: itemId },
  });

  res.json({ message: 'Log item removed successfully' });
}

export async function copyMealLogs(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const data = copyMealSchema.parse(req.body);

  const sourceDate = new Date(`${data.sourceDate}T00:00:00.000Z`);
  const targetDate = new Date(`${data.targetDate}T00:00:00.000Z`);

  if (data.sourceMealId && !data.sourceMealId.startsWith('sec-')) {
    const sourceOwner = await prisma.meal.findFirst({
      where: { id: data.sourceMealId, userId },
    });
    if (!sourceOwner) {
      res.status(404).json({ error: 'Source meal section not found or unauthorized' });
      return;
    }
  }

  if (data.targetMealId && !data.targetMealId.startsWith('sec-')) {
    const targetOwner = await prisma.meal.findFirst({
      where: { id: data.targetMealId, userId },
    });
    if (!targetOwner) {
      res.status(404).json({ error: 'Target meal section not found or unauthorized' });
      return;
    }
  }

  const whereClause: any = {
    userId,
    date: sourceDate,
  };
  if (data.sourceMealId) {
    whereClause.mealId = data.sourceMealId;
  }

  const sourceLogs = await prisma.mealLog.findMany({
    where: whereClause,
    include: { items: true },
  });

  if (!sourceLogs.length) {
    res.status(400).json({ error: 'No meal logs found to copy from the source date' });
    return;
  }

  let copiedCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const sLog of sourceLogs) {
      const destinationMealId = data.targetMealId || sLog.mealId;

      let targetLog = await tx.mealLog.findFirst({
        where: {
          userId,
          mealId: destinationMealId,
          date: targetDate,
        },
      });

      if (!targetLog) {
        targetLog = await tx.mealLog.create({
          data: {
            userId,
            mealId: destinationMealId,
            date: targetDate,
          },
        });
      }

      for (const item of sLog.items) {
        await tx.mealLogItem.create({
          data: {
            mealLogId: targetLog.id,
            foodId: item.foodId,
            quantity: item.quantity,
            unit: item.unit,
          },
        });
        copiedCount++;
      }
    }
  });

  res.json({
    message: `Successfully copied ${copiedCount} item(s) to ${data.targetDate}`,
  });
}

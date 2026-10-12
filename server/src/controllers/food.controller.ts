import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import { prisma } from '../config/prisma.js';
import { searchFoodSchema, createFoodSchema, createRecipeSchema } from '../schemas/food.schema.js';
import { FoodType } from '@prisma/client';

export async function searchFoods(req: AuthRequest, res: Response): Promise<void> {
  const query = searchFoodSchema.parse(req.query);
  const userId = req.user?.id;

  const whereClause: any = {
    OR: [
      { ownerId: null },
      ...(userId ? [{ ownerId: userId }] : [])
    ]
  };

  if (query.q && query.q.trim()) {
    whereClause.name = {
      contains: query.q.trim(),
      mode: 'insensitive',
    };
  }

  if (query.type) {
    whereClause.type = query.type;
  }

  const skip = (query.page - 1) * query.limit;

  const [total, foods] = await Promise.all([
    prisma.food.count({ where: whereClause }),
    prisma.food.findMany({
      where: whereClause,
      include: {
        nutrients: {
          include: {
            nutrient: true,
          },
        },
      },
      skip,
      take: query.limit,
      orderBy: { name: 'asc' },
    }),
  ]);

  res.json({
    total,
    page: query.page,
    totalPages: Math.ceil(total / query.limit),
    data: foods.map(food => ({
      id: food.id,
      name: food.name,
      type: food.type,
      servingSizeG: food.servingSizeG,
      servingLabel: food.servingLabel,
      source: food.source,
      isCustom: Boolean(food.ownerId),
      nutrients: food.nutrients.map(fn => ({
        code: fn.nutrient.code,
        name: fn.nutrient.name,
        amount: fn.amount,
        unit: fn.nutrient.unit,
        category: fn.nutrient.category,
      })),
    })),
  });
}

export async function getFoodById(req: AuthRequest, res: Response): Promise<void> {
  const id = req.params.id as string;
  const food = await prisma.food.findUnique({
    where: { id },
    include: {
      nutrients: {
        include: {
          nutrient: true,
        },
      },
      recipeItems: {
        include: {
          ingredient: {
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

  if (!food) {
    res.status(404).json({ error: 'Food not found' });
    return;
  }

  const rawFood = food as any;

  res.json({
    id: food.id,
    name: food.name,
    type: food.type,
    servingSizeG: food.servingSizeG,
    servingLabel: food.servingLabel,
    source: food.source,
    isCustom: Boolean(food.ownerId),
    nutrients: (rawFood.nutrients || []).map((fn: any) => ({
      code: fn.nutrient.code,
      name: fn.nutrient.name,
      amount: fn.amount,
      unit: fn.nutrient.unit,
      category: fn.nutrient.category,
    })),
    recipeIngredients: (rawFood.recipeItems || []).map((ri: any) => ({
      ingredientId: ri.ingredient.id,
      ingredientName: ri.ingredient.name,
      quantity: ri.quantity,
      unit: ri.unit,
    })),
  });
}

export async function createCustomFood(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const data = createFoodSchema.parse(req.body);

  const nutrientCodes = data.nutrients.map(n => n.nutrientCode);
  const nutrientsInDb = await prisma.nutrient.findMany({
    where: { code: { in: nutrientCodes } },
  });

  const nutrientMap = new Map(nutrientsInDb.map(n => [n.code, n.id]));

  const createdFood = await prisma.$transaction(async (tx) => {
    const food = await tx.food.create({
      data: {
        name: data.name,
        type: data.type,
        servingSizeG: data.servingSizeG,
        servingLabel: data.servingLabel || `${data.servingSizeG}g`,
        source: 'USER_CUSTOM',
        ownerId: userId,
      },
    });

    for (const item of data.nutrients) {
      const nutrientId = nutrientMap.get(item.nutrientCode);
      if (nutrientId) {
        await tx.foodNutrient.create({
          data: {
            foodId: food.id,
            nutrientId,
            amount: item.amount,
          },
        });
      }
    }

    return tx.food.findUnique({
      where: { id: food.id },
      include: {
        nutrients: {
          include: { nutrient: true },
        },
      },
    });
  });

  res.status(201).json({
    message: 'Custom food created successfully',
    food: createdFood,
  });
}

export async function createRecipe(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const data = createRecipeSchema.parse(req.body);

  // Fetch all ingredients
  const ingredientIds = data.ingredients.map(i => i.foodId);
  const ingredients = await prisma.food.findMany({
    where: { id: { in: ingredientIds } },
    include: {
      nutrients: {
        include: { nutrient: true },
      },
    },
  });

  const ingredientMap = new Map(ingredients.map(i => [i.id, i]));

  // Calculate composite nutrients per serving
  const aggregateNutrients: Record<string, { nutrientId: string; totalAmount: number }> = {};
  let totalWeightG = 0;

  for (const item of data.ingredients) {
    const ing = ingredientMap.get(item.foodId);
    if (!ing) continue;

    const ratio = item.quantity / (ing.servingSizeG || 100);
    totalWeightG += item.quantity;

    for (const fn of ing.nutrients) {
      if (!aggregateNutrients[fn.nutrient.code]) {
        aggregateNutrients[fn.nutrient.code] = {
          nutrientId: fn.nutrientId,
          totalAmount: 0,
        };
      }
      aggregateNutrients[fn.nutrient.code].totalAmount += fn.amount * ratio;
    }
  }

  const servingWeightG = Math.round(totalWeightG / data.servingsCount);

  const recipe = await prisma.$transaction(async (tx) => {
    const createdRecipe = await tx.food.create({
      data: {
        name: data.name,
        type: FoodType.RECIPE,
        servingSizeG: servingWeightG,
        servingLabel: data.servingLabel || `1 serving (${servingWeightG}g)`,
        source: 'USER_RECIPE',
        ownerId: userId,
      },
    });

    // Save recipe ingredients
    for (const item of data.ingredients) {
      await tx.recipeIngredient.create({
        data: {
          recipeId: createdRecipe.id,
          foodId: item.foodId,
          quantity: item.quantity,
          unit: item.unit,
        },
      });
    }

    // Save aggregated nutrients divided by servingsCount
    for (const [code, val] of Object.entries(aggregateNutrients)) {
      await tx.foodNutrient.create({
        data: {
          foodId: createdRecipe.id,
          nutrientId: val.nutrientId,
          amount: Math.round((val.totalAmount / data.servingsCount) * 100) / 100,
        },
      });
    }

    return tx.food.findUnique({
      where: { id: createdRecipe.id },
      include: {
        nutrients: { include: { nutrient: true } },
        recipeItems: { include: { ingredient: true } },
      },
    });
  });

  res.status(201).json({
    message: 'Recipe created successfully with auto-computed nutrients',
    recipe,
  });
}

export async function getSavedFoods(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  const whereClause: any = {
    ownerId: userId,
  };

  if (q) {
    whereClause.name = {
      contains: q,
      mode: 'insensitive',
    };
  }

  const foods = await prisma.food.findMany({
    where: whereClause,
    include: {
      nutrients: {
        include: {
          nutrient: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({
    total: foods.length,
    data: foods.map(food => ({
      id: food.id,
      name: food.name,
      type: food.type,
      servingSizeG: food.servingSizeG,
      servingLabel: food.servingLabel,
      source: food.source,
      isCustom: true,
      nutrients: food.nutrients.map(fn => ({
        code: fn.nutrient.code,
        name: fn.nutrient.name,
        amount: fn.amount,
        unit: fn.nutrient.unit,
        category: fn.nutrient.category,
      })),
    })),
  });
}

export async function saveCatalogFoodToUser(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const id = req.params.id as string;

  const sourceFood = await prisma.food.findUnique({
    where: { id },
    include: {
      nutrients: true,
    },
  });

  if (!sourceFood) {
    res.status(404).json({ error: 'Food not found' });
    return;
  }

  // Check if user already saved this food
  const existing = await prisma.food.findFirst({
    where: {
      ownerId: userId,
      name: sourceFood.name,
    },
    include: {
      nutrients: {
        include: { nutrient: true },
      },
    },
  });

  if (existing) {
    res.json({
      message: 'Food already in your saved meals',
      food: existing,
    });
    return;
  }

  const savedFood = await prisma.$transaction(async (tx) => {
    const newFood = await tx.food.create({
      data: {
        name: sourceFood.name,
        type: sourceFood.type,
        servingSizeG: sourceFood.servingSizeG,
        servingLabel: sourceFood.servingLabel,
        source: sourceFood.source ? `Saved (${sourceFood.source})` : 'Saved from Database',
        ownerId: userId,
      },
    });

    const rawSource = sourceFood as any;
    for (const fn of rawSource.nutrients || []) {
      await tx.foodNutrient.create({
        data: {
          foodId: newFood.id,
          nutrientId: fn.nutrientId,
          amount: fn.amount,
        },
      });
    }

    return tx.food.findUnique({
      where: { id: newFood.id },
      include: {
        nutrients: {
          include: { nutrient: true },
        },
      },
    });
  });

  res.status(201).json({
    message: 'Food saved to your meals successfully',
    food: savedFood,
  });
}

export async function deleteSavedFood(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const id = req.params.id as string;

  const food = await prisma.food.findFirst({
    where: { id, ownerId: userId },
  });

  if (!food) {
    res.status(404).json({ error: 'Saved food not found or not owned by user' });
    return;
  }

  await prisma.food.delete({
    where: { id },
  });

  res.json({ message: 'Saved food deleted successfully' });
}


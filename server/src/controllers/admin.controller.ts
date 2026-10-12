import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import { prisma } from '../config/prisma.js';
import { 
  bulkImportFoodsSchema, 
  updateNutrientReferenceSchema 
} from '../schemas/admin.schema.js';

export async function getSystemStats(req: AuthRequest, res: Response): Promise<void> {
  const [
    totalUsers,
    totalProfiles,
    totalFoods,
    totalExercises,
    totalTemplates,
    totalMealLogs,
    totalWorkoutSessions
  ] = await Promise.all([
    prisma.user.count(),
    prisma.profile.count(),
    prisma.food.count(),
    prisma.exercise.count(),
    prisma.workoutTemplate.count(),
    prisma.mealLog.count(),
    prisma.workoutSession.count(),
  ]);

  res.json({
    metrics: {
      totalUsers,
      totalProfiles,
      totalFoods,
      totalExercises,
      totalTemplates,
      totalMealLogs,
      totalWorkoutSessions,
    },
    databaseStatus: 'CONNECTED',
    serverTimestamp: new Date().toISOString(),
  });
}

export async function bulkImportFoods(req: AuthRequest, res: Response): Promise<void> {
  const data = bulkImportFoodsSchema.parse(req.body);

  const allNutrients = await prisma.nutrient.findMany();
  const nutrientMap = new Map(allNutrients.map(n => [n.code, n.id]));

  let importedCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const item of data.foods) {
      let food = await tx.food.findFirst({
        where: { name: item.name, ownerId: null },
      });

      if (!food) {
        food = await tx.food.create({
          data: {
            name: item.name,
            type: item.type,
            servingSizeG: item.servingSizeG,
            servingLabel: item.servingLabel || `${item.servingSizeG}g`,
            source: item.source,
            ownerId: null, // Global catalog item
          },
        });
      }

      for (const n of item.nutrients) {
        const nutrientId = nutrientMap.get(n.nutrientCode);
        if (nutrientId) {
          await tx.foodNutrient.upsert({
            where: {
              foodId_nutrientId: {
                foodId: food.id,
                nutrientId,
              },
            },
            update: { amount: n.amount },
            create: {
              foodId: food.id,
              nutrientId,
              amount: n.amount,
            },
          });
        }
      }
      importedCount++;
    }
  }, { maxWait: 15000, timeout: 35000 });

  res.status(201).json({
    message: `Successfully imported ${importedCount} verified food items with source citations.`,
    count: importedCount,
  });
}

export async function getNutrientReferences(req: AuthRequest, res: Response): Promise<void> {
  const references = await prisma.nutrientReference.findMany({
    include: {
      nutrient: true,
    },
    orderBy: [
      { nutrient: { name: 'asc' } },
      { ageMin: 'asc' },
    ],
  });

  res.json({
    references: references.map(r => ({
      id: r.id,
      nutrientId: r.nutrientId,
      nutrientName: r.nutrient.name,
      nutrientCode: r.nutrient.code,
      unit: r.nutrient.unit,
      sex: r.sex,
      ageMin: r.ageMin,
      ageMax: r.ageMax,
      value: r.value,
      source: r.source,
      sourceUrl: r.sourceUrl,
    })),
  });
}

export async function upsertNutrientReference(req: AuthRequest, res: Response): Promise<void> {
  const data = updateNutrientReferenceSchema.parse(req.body);

  const reference = await prisma.nutrientReference.create({
    data: {
      nutrientId: data.nutrientId,
      sex: data.sex,
      ageMin: data.ageMin,
      ageMax: data.ageMax,
      value: data.value,
      source: data.source,
      sourceUrl: data.sourceUrl || null,
    },
    include: { nutrient: true },
  });

  res.status(201).json({
    message: 'Nutrient reference standard saved successfully',
    reference,
  });
}

import { HelpDeskService, HelpDeskTicket } from '../services/helpdesk.service.js';

export async function deleteCatalogFood(req: AuthRequest, res: Response): Promise<void> {
  const id = req.params.id as string;

  const food = await prisma.food.findUnique({ where: { id } });
  if (!food) {
    res.status(404).json({ error: 'Food item not found' });
    return;
  }

  await prisma.food.delete({ where: { id } });

  res.json({ message: `Food "${food.name}" deleted from catalog.` });
}

export async function getUsersOverview(req: AuthRequest, res: Response): Promise<void> {
  try {
    const overview = await HelpDeskService.getUsersPrivacyOverview();
    res.status(200).json(overview);
  } catch (err: any) {
    console.warn('⚠️ [Admin:GetUsers] Error fetching user overview:', err?.message || err);
    res.status(500).json({ error: 'Failed to retrieve user overview' });
  }
}

export async function getHelpDeskTickets(req: AuthRequest, res: Response): Promise<void> {
  const status = req.query.status as string | undefined;
  const category = req.query.category as string | undefined;

  const tickets = HelpDeskService.getAllTickets({ status, category });
  res.status(200).json({
    total: tickets.length,
    tickets,
  });
}

export async function replyHelpDeskTicket(req: AuthRequest, res: Response): Promise<void> {
  const id = req.params.id as string;
  const { reply, status } = req.body;

  const updatedTicket = HelpDeskService.replyToTicket(
    id,
    reply,
    status as HelpDeskTicket['status'] | undefined
  );

  if (!updatedTicket) {
    res.status(404).json({ error: 'Ticket not found' });
    return;
  }

  res.status(200).json({
    message: 'Help Desk ticket updated successfully',
    ticket: updatedTicket,
  });
}

import { Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import { calculateNutritionTargets } from '../utils/bmrCalculator.js';

export async function getSuggestedTargets(req: AuthenticatedRequest, res: Response): Promise<void> {
  const profile = await prisma.profile.findUnique({ where: { userId: req.userId } });

  if (!profile) {
    res.status(400).json({
      code: 'PROFILE_REQUIRED',
      message: 'Please complete your profile to receive scientific targets.',
    });
    return;
  }

  const dobDate = new Date(profile.dob);
  const now = new Date();
  let ageYears = now.getFullYear() - dobDate.getFullYear();
  if (now.getMonth() < dobDate.getMonth() || (now.getMonth() === dobDate.getMonth() && now.getDate() < dobDate.getDate())) {
    ageYears--;
  }

  const targets = calculateNutritionTargets({
    sex: profile.sex,
    ageYears,
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    activityLevel: profile.activity,
    goal: profile.goal,
  });

  // Get matching micronutrient reference values from DRI & ICMR-NIN
  const micronutrientRefs = await prisma.nutrientReference.findMany({
    where: {
      AND: [
        { OR: [{ sex: profile.sex }, { sex: null }] },
        { ageMin: { lte: ageYears } },
        { ageMax: { gte: ageYears } },
      ],
    },
    include: {
      nutrient: true,
    },
  });

  res.status(200).json({
    suggested: targets,
    micronutrientStandards: micronutrientRefs.map((ref) => ({
      nutrientCode: ref.nutrient.code,
      name: ref.nutrient.name,
      unit: ref.nutrient.unit,
      category: ref.nutrient.category,
      targetValue: ref.value,
      source: ref.source,
      sourceUrl: ref.sourceUrl,
    })),
  });
}

export async function getUserTargets(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const targets = await prisma.nutritionTarget.findMany({
      where: { userId: req.userId },
      include: { nutrient: true },
    });
    res.status(200).json({ targets });
  } catch (err) {
    console.warn('⚠️ [UserTargets] Database unreachable, returning baseline targets.');
    res.status(200).json({ targets: [] });
  }
}

export async function overrideTarget(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { nutrientCode, value } = req.body;
  const userId = req.userId!;

  const nutrient = await prisma.nutrient.findUnique({ where: { code: nutrientCode } });
  if (!nutrient) {
    res.status(404).json({ code: 'NUTRIENT_NOT_FOUND', message: 'Invalid nutrient code.' });
    return;
  }

  const target = await prisma.nutritionTarget.upsert({
    where: { userId_nutrientId: { userId, nutrientId: nutrient.id } },
    update: { value, isManual: true },
    create: { userId, nutrientId: nutrient.id, value, isManual: true },
    include: { nutrient: true },
  });

  res.status(200).json({
    message: `Target for ${nutrient.name} updated with manual override.`,
    target,
  });
}

export async function resetTargets(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.userId!;
  const profile = await prisma.profile.findUnique({ where: { userId } });

  if (!profile) {
    res.status(400).json({ code: 'PROFILE_REQUIRED', message: 'User profile required.' });
    return;
  }

  const dobDate = new Date(profile.dob);
  const now = new Date();
  let ageYears = now.getFullYear() - dobDate.getFullYear();
  if (now.getMonth() < dobDate.getMonth() || (now.getMonth() === dobDate.getMonth() && now.getDate() < dobDate.getDate())) {
    ageYears--;
  }

  const targets = calculateNutritionTargets({
    sex: profile.sex,
    ageYears,
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    activityLevel: profile.activity,
    goal: profile.goal,
  });

  // Reset to calculated
  const calNutrient = await prisma.nutrient.findUnique({ where: { code: 'CALORIES' } });
  const pNutrient = await prisma.nutrient.findUnique({ where: { code: 'PROTEIN' } });
  const cNutrient = await prisma.nutrient.findUnique({ where: { code: 'CARBS' } });
  const fNutrient = await prisma.nutrient.findUnique({ where: { code: 'FAT' } });

  if (calNutrient) {
    await prisma.nutritionTarget.upsert({
      where: { userId_nutrientId: { userId, nutrientId: calNutrient.id } },
      update: { value: targets.targetCalories, isManual: false },
      create: { userId, nutrientId: calNutrient.id, value: targets.targetCalories, isManual: false },
    });
  }
  if (pNutrient) {
    await prisma.nutritionTarget.upsert({
      where: { userId_nutrientId: { userId, nutrientId: pNutrient.id } },
      update: { value: targets.macros.protein.grams, isManual: false },
      create: { userId, nutrientId: pNutrient.id, value: targets.macros.protein.grams, isManual: false },
    });
  }
  if (cNutrient) {
    await prisma.nutritionTarget.upsert({
      where: { userId_nutrientId: { userId, nutrientId: cNutrient.id } },
      update: { value: targets.macros.carbs.grams, isManual: false },
      create: { userId, nutrientId: cNutrient.id, value: targets.macros.carbs.grams, isManual: false },
    });
  }
  if (fNutrient) {
    await prisma.nutritionTarget.upsert({
      where: { userId_nutrientId: { userId, nutrientId: fNutrient.id } },
      update: { value: targets.macros.fat.grams, isManual: false },
      create: { userId, nutrientId: fNutrient.id, value: targets.macros.fat.grams, isManual: false },
    });
  }

  res.status(200).json({
    message: 'Targets have been reset to scientific recommendations.',
    targets,
  });
}

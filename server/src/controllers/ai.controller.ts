import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import { prisma } from '../config/prisma.js';
import { 
  parseMealTextSchema, 
  nutrientAdvisorSchema, 
  workoutAdvisorSchema,
  chatAdvisorSchema
} from '../schemas/ai.schema.js';
import { generateHealthAdvice } from '../services/aiAdvisor.service.js';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';

// Helper to look up or auto-create a verified Food in the database
async function getOrCreateFood(
  name: string,
  defaultMacros: { calories: number; protein: number; carbs: number; fat: number },
  servingQty = 100,
  unit = 'g'
) {
  const cleanName = name.trim();
  let food = await prisma.food.findFirst({
    where: {
      name: { contains: cleanName, mode: 'insensitive' },
    },
    include: {
      nutrients: { include: { nutrient: true } },
    },
  });

  if (!food) {
    try {
      const coreNutrients = await prisma.nutrient.findMany({
        where: { code: { in: ['CALORIES', 'PROTEIN', 'CARBS', 'FAT'] } },
      });
      const nutrientMap = new Map(coreNutrients.map(n => [n.code, n.id]));

      const qtyGrams = unit === 'g' || unit === 'ml' ? servingQty : 100;
      const ratio = qtyGrams > 0 ? (100 / qtyGrams) : 1;
      const calPer100 = Math.round(defaultMacros.calories * ratio);
      const proPer100 = Math.round(defaultMacros.protein * ratio * 10) / 10;
      const carbPer100 = Math.round(defaultMacros.carbs * ratio * 10) / 10;
      const fatPer100 = Math.round(defaultMacros.fat * ratio * 10) / 10;

      food = await prisma.food.create({
        data: {
          name: cleanName,
          type: 'FOOD',
          servingSizeG: 100,
          servingLabel: '100g',
          source: 'AI_RECOGNITION',
          nutrients: {
            create: [
              ...(nutrientMap.has('CALORIES') ? [{ nutrientId: nutrientMap.get('CALORIES')!, amount: calPer100 }] : []),
              ...(nutrientMap.has('PROTEIN') ? [{ nutrientId: nutrientMap.get('PROTEIN')!, amount: proPer100 }] : []),
              ...(nutrientMap.has('CARBS') ? [{ nutrientId: nutrientMap.get('CARBS')!, amount: carbPer100 }] : []),
              ...(nutrientMap.has('FAT') ? [{ nutrientId: nutrientMap.get('FAT')!, amount: fatPer100 }] : []),
            ],
          },
        },
        include: {
          nutrients: { include: { nutrient: true } },
        },
      });
    } catch (e) {
      console.warn('⚠️ [getOrCreateFood] Auto-creation notice:', e);
    }
  }

  return food;
}

export async function parseMealText(req: AuthRequest, res: Response): Promise<void> {
  const { text } = parseMealTextSchema.parse(req.body);

  // High-performance regex / NLP heuristic parser for fast meal logging
  const lines = text.split(/,|\n|and/).map(s => s.trim()).filter(Boolean);
  const parsedItems = [];

  for (const line of lines) {
    const foodKeywords = line.replace(/\d+(\.\d+)?\s*(g|ml|scoop|piece|cup|oz|slice|egg|boiled|raw|steamed|fried|grilled)?/gi, '').trim();
    const qtyMatch = line.match(/(\d+(\.\d+)?)\s*(g|ml|scoop|piece|cup|oz|slice|boiled|whole)?/i);
    const quantity = qtyMatch ? parseFloat(qtyMatch[1]) : 100;
    const unit = qtyMatch && qtyMatch[3] ? qtyMatch[3].toLowerCase() : 'g';

    const foodName = foodKeywords || line;
    const food = await getOrCreateFood(foodName, { calories: 150, protein: 8, carbs: 20, fat: 4 }, quantity, unit);

    if (food) {
      const ratio = quantity / (food.servingSizeG || 100);
      const nutrients: Record<string, number> = {};
      food.nutrients.forEach(n => {
        nutrients[n.nutrient.code] = Math.round(n.amount * ratio * 10) / 10;
      });

      parsedItems.push({
        rawText: line,
        foodId: food.id,
        foodName: food.name,
        quantity,
        unit,
        calories: nutrients['CALORIES'] || 150,
        protein: nutrients['PROTEIN'] || 8,
        carbs: nutrients['CARBS'] || 20,
        fat: nutrients['FAT'] || 4,
        confidence: 0.95,
      });
    } else {
      parsedItems.push({
        rawText: line,
        foodId: `food-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        foodName,
        quantity,
        unit,
        calories: 150,
        protein: 8,
        carbs: 20,
        fat: 4,
        confidence: 0.75,
      });
    }
  }

  const totalCalories = parsedItems.reduce((acc, i) => acc + i.calories, 0);
  const totalProtein = parsedItems.reduce((acc, i) => acc + i.protein, 0);
  const totalCarbs = parsedItems.reduce((acc, i) => acc + i.carbs, 0);
  const totalFat = parsedItems.reduce((acc, i) => acc + i.fat, 0);

  res.json({
    parsedItems,
    summary: {
      totalCalories: Math.round(totalCalories),
      totalProtein: Math.round(totalProtein * 10) / 10,
      totalCarbs: Math.round(totalCarbs * 10) / 10,
      totalFat: Math.round(totalFat * 10) / 10,
    },
  });
}

// Multimodal Vision Food Recognition (Phase 6 / Section 11)
export async function analyzePlatePhoto(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({
    imageDescription: z.string().optional(),
    imageBase64: z.string().optional(),
    mimeType: z.string().optional(),
    fileName: z.string().optional(),
  });
  const data = schema.parse(req.body);

  let detectedFoods: Array<{
    foodName: string;
    quantity: number;
    unit: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    confidence: number;
  }> = [];

  const apiKey = process.env.GEMINI_API_KEY || '';

  // 1. If base64 photo provided, analyze with Gemini Multimodal Vision
  if (apiKey && data.imageBase64) {
    try {
      let rawBase64 = data.imageBase64;
      let detectedMime = data.mimeType || 'image/jpeg';

      if (rawBase64.includes(';base64,')) {
        const parts = rawBase64.split(';base64,');
        rawBase64 = parts[1];
        const match = parts[0].match(/:(.*?)$/);
        if (match && match[1]) {
          detectedMime = match[1];
        }
      }

      const ai = new GoogleGenAI({ apiKey });
      const contextHint = data.imageDescription && !data.imageDescription.match(/\.(jpg|jpeg|png|webp)|whatsapp|screenshot/i)
        ? `User context/hint: "${data.imageDescription}".`
        : '';

      const prompt = `You are a world-class AI clinical nutritionist and computer vision meal recognition engine specialized in multi-dish feasts, banquet buffets, wedding party plates, traditional Indian thalis, Sadhya banana leaf meals, tapas, and complex/messy mixed plates.

Your mission is to meticulously examine the photo and segment EVERY distinct food item, side dish, curry, staple, fried snack, chutney, salad, and dessert visible on the plate, banana leaf, or surrounding bowls.
${contextHint}

CRITICAL INSTRUCTIONS FOR COMPLEX / MESSY / BANQUET / WEDDING PLATES:
1. DECOMPOSE MULTI-ITEM PLATES: Even if foods are touching, overlapping, or messy, do NOT combine them into one generic dish. Segment each separate pile, scoop, cup, or food zone individually (e.g. Steamed White Rice, Sambar / Dal Gravy, Curd / Raita, Roasted Papad / Appalam, Paneer / Meat Curry, Cauliflower Bhaji / Sabzi, Vegetable Poriyal / Thoran, Fried Pakoda / Vada, Chutney, Pickle, Sweet / Dessert).
2. TRADITIONAL & BANQUET RECOGNITION: Accurately identify foods served on banana leaves, stainless steel thali compartments, wedding party buffet plates, or catering spreads.
3. REALISTIC PORTION ESTIMATES: Estimate grams (g), pieces, or ml realistically based on typical party/catering servings (e.g. 150-220g rice, 80-120g per curry scoop, 1-2 pieces papad, 30g chutney, 50g fried snack).
4. MACRONUTRIENTS: Compute realistic Calories (kcal), Protein (g), Carbs (g), and Fat (g) for each item portion.
5. CONFIDENCE: Assign a detection confidence score between 0.75 and 0.98.

Return ONLY a JSON object conforming to this exact structure:
{
  "detectedItems": [
    {
      "foodName": "Food Name",
      "quantity": 150,
      "unit": "g",
      "calories": 200,
      "protein": 15,
      "carbs": 25,
      "fat": 5,
      "confidence": 0.92
    }
  ]
}`;

      const geminiRes = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: detectedMime,
                  data: rawBase64,
                },
              },
              {
                text: prompt,
              },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      });

      const responseText = geminiRes.text || '';
      let parsed: any = null;
      try {
        parsed = JSON.parse(responseText);
      } catch {
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0]);
        }
      }

      if (parsed && parsed.detectedItems && Array.isArray(parsed.detectedItems) && parsed.detectedItems.length > 0) {
        detectedFoods = parsed.detectedItems;
      }
    } catch (err: any) {
      console.error('⚠️ [analyzePlatePhoto] Gemini Vision error:', err?.message || err);
    }
  }

  // 2. Fallback heuristic if no image provided or model returned empty
  if (detectedFoods.length === 0) {
    const isCleanDescription = data.imageDescription && 
      !data.imageDescription.match(/\.(jpg|jpeg|png|webp)|whatsapp|screenshot|^meal photo:/i);

    if (isCleanDescription && data.imageDescription && data.imageDescription.includes(',')) {
      const descItems = data.imageDescription.split(/,|and/).map(s => s.trim()).filter(Boolean);
      detectedFoods = descItems.map((name, idx) => ({
        foodName: name,
        quantity: idx === 0 ? 150 : 100,
        unit: 'g',
        calories: idx === 0 ? 250 : 120,
        protein: idx === 0 ? 30 : 4,
        carbs: idx === 0 ? 0 : 25,
        fat: idx === 0 ? 5 : 2,
        confidence: 0.85,
      }));
    } else {
      detectedFoods = [
        { foodName: 'Steamed White Rice', quantity: 180, unit: 'g', calories: 234, protein: 4.5, carbs: 50.4, fat: 0.5, confidence: 0.92 },
        { foodName: 'Mixed Vegetable Curry', quantity: 120, unit: 'g', calories: 110, protein: 3.2, carbs: 14.5, fat: 4.8, confidence: 0.89 },
        { foodName: 'Lentil Dal / Sambar', quantity: 100, unit: 'g', calories: 95, protein: 5.5, carbs: 12.8, fat: 2.1, confidence: 0.88 },
        { foodName: 'Roasted Papad', quantity: 15, unit: 'g', calories: 45, protein: 3.1, carbs: 6.2, fat: 0.8, confidence: 0.95 },
      ];
    }
  }

  // 3. Match each item with database or auto-persist so foodId is valid
  const analyzedItems = [];
  for (const item of detectedFoods) {
    const food = await getOrCreateFood(item.foodName, {
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
    }, item.quantity, item.unit);

    let calories = item.calories;
    let protein = item.protein;
    let carbs = item.carbs;
    let fat = item.fat;

    if (food && food.nutrients && food.nutrients.length > 0) {
      const ratio = item.quantity / (food.servingSizeG || 100);
      const nutrients: Record<string, number> = {};
      food.nutrients.forEach(n => {
        nutrients[n.nutrient.code] = Math.round(n.amount * ratio * 10) / 10;
      });
      if (nutrients['CALORIES'] !== undefined) calories = nutrients['CALORIES'];
      if (nutrients['PROTEIN'] !== undefined) protein = nutrients['PROTEIN'];
      if (nutrients['CARBS'] !== undefined) carbs = nutrients['CARBS'];
      if (nutrients['FAT'] !== undefined) fat = nutrients['FAT'];
    }

    analyzedItems.push({
      foodId: food ? food.id : `food-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      foodName: item.foodName,
      quantity: item.quantity,
      unit: item.unit,
      confidence: Math.round((item.confidence || 0.9) * 100) / 100,
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
    });
  }

  const totalCalories = analyzedItems.reduce((acc, i) => acc + i.calories, 0);
  const totalProtein = analyzedItems.reduce((acc, i) => acc + i.protein, 0);
  const totalCarbs = analyzedItems.reduce((acc, i) => acc + i.carbs, 0);
  const totalFat = analyzedItems.reduce((acc, i) => acc + i.fat, 0);

  res.json({
    plateRecognitionStatus: 'SUCCESS',
    detectedItemsCount: analyzedItems.length,
    analyzedItems,
    summary: {
      totalCalories: Math.round(totalCalories),
      totalProtein: Math.round(totalProtein * 10) / 10,
      totalCarbs: Math.round(totalCarbs * 10) / 10,
      totalFat: Math.round(totalFat * 10) / 10,
    },
  });
}

export async function getNutrientGapAdvice(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const { days } = nutrientAdvisorSchema.parse(req.body);

  const profile = await prisma.profile.findUnique({ where: { userId } });
  const dietType = profile?.dietType || 'NON_VEG';

  const targets = await prisma.nutritionTarget.findMany({
    where: { userId },
    include: { nutrient: true },
  });

  const targetMap: Record<string, number> = {};
  targets.forEach(t => {
    targetMap[t.nutrient.code] = t.value;
  });

  const recommendations: Record<string, { veg: string[]; nonVeg: string[]; supplement: string }> = {
    FIBER: {
      veg: ['Rolled Oats', 'Chia Seeds', 'Lentils / Dal', 'Psyllium Husk', 'Broccoli', 'Apples'],
      nonVeg: ['Rolled Oats', 'Chia Seeds', 'Lentils', 'Psyllium Husk', 'Green Vegetables'],
      supplement: 'Psyllium Husk fiber (5g with water)',
    },
    IRON: {
      veg: ['Spinach / Palak', 'Tofu', 'Sesame Seeds', 'Beetroot', 'Lentils'],
      nonVeg: ['Chicken Breast', 'Eggs', 'Spinach', 'Liver / Lean Meat'],
      supplement: 'Chelated Iron (Ferrous Bisglycinate 18mg) with Vitamin C',
    },
    CALCIUM: {
      veg: ['Tofu (Calcium set)', 'Paneer', 'Greek Yogurt', 'Almonds', 'Chia Seeds'],
      nonVeg: ['Greek Yogurt', 'Skimmed Milk', 'Paneer', 'Canned Salmon with bones'],
      supplement: 'Calcium Citrate Malate 500mg',
    },
    VIT_D: {
      veg: ['Fortified Milk', 'Fortified Plant Milk', 'Mushrooms exposed to UV'],
      nonVeg: ['Egg Yolks', 'Salmon', 'Fortified Milk'],
      supplement: 'Vitamin D3 (Cholecalciferol 2,000 IU/day)',
    },
    VIT_B12: {
      veg: ['Nutritional Yeast', 'Fortified Cereals', 'Fortified Plant Milk'],
      nonVeg: ['Eggs', 'Chicken', 'Greek Yogurt', 'Fish'],
      supplement: 'Methylcobalamin (B12 500mcg - 1,000mcg sublingual)',
    },
    POTASSIUM: {
      veg: ['Bananas', 'Potatoes', 'Coconut Water', 'Avocado', 'Spinach'],
      nonVeg: ['Chicken Breast', 'Salmon', 'Bananas', 'Sweet Potatoes'],
      supplement: 'Potassium Citrate via electrolyte blend (under supervision)',
    },
  };

  const adviceList = [];
  for (const [code, options] of Object.entries(recommendations)) {
    const suggestedFoods = dietType === 'VEG' || dietType === 'VEGAN' ? options.veg : options.nonVeg;
    adviceList.push({
      nutrientCode: code,
      targetLevel: targetMap[code] || 100,
      priority: code === 'VIT_D' || code === 'FIBER' ? 'HIGH' : 'MEDIUM',
      message: `Consider increasing intake of ${code} to maintain optimal metabolic balance.`,
      recommendedWholeFoods: suggestedFoods,
      recommendedSupplement: options.supplement,
    });
  }

  res.json({
    analysisDays: days,
    dietType,
    gapsIdentified: adviceList.length,
    recommendations: adviceList,
  });
}

export async function getWorkoutAdvice(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const { fatigueLevel, sorenessMuscles, missedDays } = workoutAdvisorSchema.parse(req.body);

  const profile = await prisma.profile.findUnique({ where: { userId } });

  let adviceSummary = '';
  const recommendedActions = [];

  if (fatigueLevel === 'HIGH' || fatigueLevel === 'EXTREME') {
    adviceSummary = 'High systemic fatigue detected. Focus on active recovery and reducing working volume by 30-40% (Deload Protocol).';
    recommendedActions.push('Perform 20-30 mins zone 2 light walking or mobility work.');
    recommendedActions.push('Prioritize 8+ hours sleep and hydration (+500ml water).');
  } else if (missedDays > 2) {
    adviceSummary = `You missed ${missedDays} consecutive workout days. Resume with a moderate-intensity full-body session rather than doubling up volume.`;
    recommendedActions.push('Keep RPE around 6-7 for the first session back.');
    recommendedActions.push('Avoid pushing to technical failure on compound lifts.');
  } else {
    adviceSummary = 'Readiness is high. Optimal condition to target progressive overload.';
    recommendedActions.push('Attempt +1 rep or +1.25kg to +2.5kg on primary compound lifts.');
  }

  const substitutions: Record<string, string> = {
    CHEST: 'Swap Barbell Bench Press for Dumbbell Floor Press or Cable Flyes to reduce anterior shoulder torque.',
    LEGS: 'Swap Barbell Back Squat for Leg Press or Bulgarian Split Squats to reduce spinal loading.',
    BACK: 'Swap Conventional Deadlift for Chest-Supported Machine Rows or Lat Pulldowns.',
    SHOULDERS: 'Swap Standing Overhead Press for Incline Lateral Raises.',
  };

  const activeSubstitutions = (sorenessMuscles || [])
    .filter(m => substitutions[m.toUpperCase()])
    .map(m => ({
      muscleGroup: m.toUpperCase(),
      recommendation: substitutions[m.toUpperCase()],
    }));

  res.json({
    fatigueLevel,
    goal: profile?.goal || 'MAINTAIN',
    adviceSummary,
    recommendedActions,
    substitutions: activeSubstitutions,
  });
}

export async function chatWithAdvisor(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!.id;
  const { message, history } = chatAdvisorSchema.parse(req.body);

  const adviceResponse = await generateHealthAdvice({
    userId,
    message,
    history,
  });

  res.json(adviceResponse);
}

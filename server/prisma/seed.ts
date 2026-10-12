import 'dotenv/config';
import { PrismaClient, NutrientCategory, FoodType, Goal } from '@prisma/client';
import { seedWorkoutCatalog } from './seedWorkouts.js';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting NutriFit Database Seeding...');

  // 1. Seed Core Nutrients
  const nutrientsData = [
    { name: 'Calories', code: 'CALORIES', unit: 'kcal', category: NutrientCategory.MACRO },
    { name: 'Protein', code: 'PROTEIN', unit: 'g', category: NutrientCategory.MACRO },
    { name: 'Carbohydrates', code: 'CARBS', unit: 'g', category: NutrientCategory.MACRO },
    { name: 'Total Fat', code: 'FAT', unit: 'g', category: NutrientCategory.MACRO },
    { name: 'Dietary Fiber', code: 'FIBER', unit: 'g', category: NutrientCategory.MACRO },
    { name: 'Total Sugars', code: 'SUGAR', unit: 'g', category: NutrientCategory.MACRO },
    { name: 'Sodium', code: 'SODIUM', unit: 'mg', category: NutrientCategory.MINERAL },
    { name: 'Potassium', code: 'POTASSIUM', unit: 'mg', category: NutrientCategory.MINERAL },
    { name: 'Calcium', code: 'CALCIUM', unit: 'mg', category: NutrientCategory.MINERAL },
    { name: 'Iron', code: 'IRON', unit: 'mg', category: NutrientCategory.MINERAL },
    { name: 'Vitamin D', code: 'VIT_D', unit: 'IU', category: NutrientCategory.VITAMIN },
    { name: 'Vitamin B12', code: 'VIT_B12', unit: 'mcg', category: NutrientCategory.VITAMIN },
  ];

  for (const n of nutrientsData) {
    await prisma.nutrient.upsert({
      where: { code: n.code },
      update: {},
      create: n,
    });
  }
  console.log(`✅ Seeded ${nutrientsData.length} core nutrients.`);

  // 2. Seed Verified Nutrient References (DRI & ICMR-NIN 2020)
  const fiber = await prisma.nutrient.findUnique({ where: { code: 'FIBER' } });
  const sodium = await prisma.nutrient.findUnique({ where: { code: 'SODIUM' } });
  const potassium = await prisma.nutrient.findUnique({ where: { code: 'POTASSIUM' } });
  const iron = await prisma.nutrient.findUnique({ where: { code: 'IRON' } });
  const calcium = await prisma.nutrient.findUnique({ where: { code: 'CALCIUM' } });
  const vitD = await prisma.nutrient.findUnique({ where: { code: 'VIT_D' } });
  const vitB12 = await prisma.nutrient.findUnique({ where: { code: 'VIT_B12' } });

  if (fiber && sodium && potassium && iron && calcium && vitD && vitB12) {
    const references = [
      { nutrientId: fiber.id, sex: 'MALE' as const, ageMin: 19, ageMax: 50, value: 38, source: 'DRI RDA', sourceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK56068/' },
      { nutrientId: fiber.id, sex: 'FEMALE' as const, ageMin: 19, ageMax: 50, value: 25, source: 'DRI RDA', sourceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK56068/' },
      { nutrientId: sodium.id, sex: null, ageMin: 14, ageMax: 70, value: 2000, source: 'WHO Guidance', sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/salt-reduction' },
      { nutrientId: potassium.id, sex: null, ageMin: 19, ageMax: 50, value: 3500, source: 'ICMR-NIN 2020', sourceUrl: 'https://www.nin.res.in' },
      { nutrientId: iron.id, sex: 'MALE' as const, ageMin: 19, ageMax: 50, value: 19, source: 'ICMR-NIN 2020', sourceUrl: 'https://www.nin.res.in' },
      { nutrientId: iron.id, sex: 'FEMALE' as const, ageMin: 19, ageMax: 50, value: 29, source: 'ICMR-NIN 2020', sourceUrl: 'https://www.nin.res.in' },
      { nutrientId: calcium.id, sex: null, ageMin: 19, ageMax: 50, value: 1000, source: 'ICMR-NIN 2020 / DRI', sourceUrl: 'https://www.nin.res.in' },
      { nutrientId: vitD.id, sex: null, ageMin: 1, ageMax: 70, value: 600, source: 'DRI RDA', sourceUrl: 'https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/' },
      { nutrientId: vitB12.id, sex: null, ageMin: 14, ageMax: 70, value: 2.5, source: 'ICMR-NIN 2020', sourceUrl: 'https://www.nin.res.in' },
    ];

    for (const ref of references) {
      const existing = await prisma.nutrientReference.findFirst({
        where: { nutrientId: ref.nutrientId, sex: ref.sex, ageMin: ref.ageMin },
      });
      if (!existing) {
        await prisma.nutrientReference.create({ data: ref });
      }
    }
    console.log(`✅ Verified nutrient references with citations.`);
  }

  // 3. Seed Verified Global Foods
  const allNutrients = await prisma.nutrient.findMany();
  const nMap = new Map(allNutrients.map(n => [n.code, n.id]));

  const sampleFoods = [
    {
      name: 'Whole Eggs (Boiled)',
      type: FoodType.FOOD,
      servingSizeG: 100,
      servingLabel: '2 large eggs (100g)',
      source: 'USDA FDC',
      nutrients: [
        { code: 'CALORIES', amount: 143 },
        { code: 'PROTEIN', amount: 12.6 },
        { code: 'CARBS', amount: 0.7 },
        { code: 'FAT', amount: 9.5 },
        { code: 'SODIUM', amount: 124 },
        { code: 'POTASSIUM', amount: 126 },
        { code: 'CALCIUM', amount: 50 },
        { code: 'IRON', amount: 1.2 },
        { code: 'VIT_D', amount: 87 },
        { code: 'VIT_B12', amount: 1.1 },
      ],
    },
    {
      name: 'Grilled Chicken Breast',
      type: FoodType.FOOD,
      servingSizeG: 100,
      servingLabel: '100g cooked',
      source: 'USDA FDC',
      nutrients: [
        { code: 'CALORIES', amount: 165 },
        { code: 'PROTEIN', amount: 31.0 },
        { code: 'CARBS', amount: 0.0 },
        { code: 'FAT', amount: 3.6 },
        { code: 'SODIUM', amount: 74 },
        { code: 'POTASSIUM', amount: 256 },
        { code: 'CALCIUM', amount: 15 },
        { code: 'IRON', amount: 1.0 },
        { code: 'VIT_B12', amount: 0.3 },
      ],
    },
    {
      name: 'Rolled Oats',
      type: FoodType.FOOD,
      servingSizeG: 100,
      servingLabel: '1 cup dry (100g)',
      source: 'USDA FDC',
      nutrients: [
        { code: 'CALORIES', amount: 389 },
        { code: 'PROTEIN', amount: 16.9 },
        { code: 'CARBS', amount: 66.3 },
        { code: 'FAT', amount: 6.9 },
        { code: 'FIBER', amount: 10.6 },
        { code: 'POTASSIUM', amount: 429 },
        { code: 'CALCIUM', amount: 54 },
        { code: 'IRON', amount: 4.7 },
      ],
    },
    {
      name: 'Whey Protein Isolate',
      type: FoodType.SUPPLEMENT,
      servingSizeG: 32,
      servingLabel: '1 scoop (32g)',
      source: 'NutriFit Verified',
      nutrients: [
        { code: 'CALORIES', amount: 120 },
        { code: 'PROTEIN', amount: 27.0 },
        { code: 'CARBS', amount: 1.5 },
        { code: 'FAT', amount: 0.5 },
        { code: 'SODIUM', amount: 140 },
        { code: 'CALCIUM', amount: 130 },
      ],
    },
    {
      name: 'Steamed Brown Rice',
      type: FoodType.FOOD,
      servingSizeG: 100,
      servingLabel: '100g cooked',
      source: 'IFCT 2017',
      nutrients: [
        { code: 'CALORIES', amount: 111 },
        { code: 'PROTEIN', amount: 2.6 },
        { code: 'CARBS', amount: 23.0 },
        { code: 'FAT', amount: 0.9 },
        { code: 'FIBER', amount: 1.8 },
        { code: 'POTASSIUM', amount: 43 },
      ],
    },
    {
      name: 'Paneer (Cottage Cheese)',
      type: FoodType.FOOD,
      servingSizeG: 100,
      servingLabel: '100g',
      source: 'IFCT 2017',
      nutrients: [
        { code: 'CALORIES', amount: 265 },
        { code: 'PROTEIN', amount: 18.3 },
        { code: 'CARBS', amount: 3.4 },
        { code: 'FAT', amount: 20.8 },
        { code: 'CALCIUM', amount: 480 },
        { code: 'SODIUM', amount: 22 },
      ],
    },
    {
      name: 'Fresh Banana',
      type: FoodType.FOOD,
      servingSizeG: 118,
      servingLabel: '1 medium banana (118g)',
      source: 'USDA FDC',
      nutrients: [
        { code: 'CALORIES', amount: 105 },
        { code: 'PROTEIN', amount: 1.3 },
        { code: 'CARBS', amount: 27.0 },
        { code: 'FAT', amount: 0.3 },
        { code: 'FIBER', amount: 3.1 },
        { code: 'SUGAR', amount: 14.4 },
        { code: 'POTASSIUM', amount: 422 },
        { code: 'VIT_B12', amount: 0 },
      ],
    },
  ];

  for (const sf of sampleFoods) {
    let food = await prisma.food.findFirst({
      where: { name: sf.name, ownerId: null },
    });

    if (!food) {
      food = await prisma.food.create({
        data: {
          name: sf.name,
          type: sf.type,
          servingSizeG: sf.servingSizeG,
          servingLabel: sf.servingLabel,
          source: sf.source,
        },
      });

      for (const n of sf.nutrients) {
        const nutrientId = nMap.get(n.code);
        if (nutrientId) {
          await prisma.foodNutrient.create({
            data: {
              foodId: food.id,
              nutrientId,
              amount: n.amount,
            },
          });
        }
      }
    }
  }
  console.log(`✅ Seeded sample verified foods and supplements.`);

  // 4. Seed Standard Exercises
  const sampleExercises = [
    {
      name: 'Barbell Back Squat',
      muscleGroup: 'LEGS',
      equipment: 'BARBELL',
      category: 'STRENGTH',
      met: 6.0,
      instructions: [
        'Set barbell at upper-chest height on squat rack.',
        'Brace core, unrack, and take two controlled steps backward.',
        'Descend by breaking at hips and knees simultaneously until thighs reach parallel.',
        'Drive straight through mid-foot to return to full standing lockout.',
      ],
      mistakes: [
        'Allowing knees to cave inwards (valgus collapse).',
        'Rounding the lumbar spine under heavy loads.',
      ],
    },
    {
      name: 'Barbell Bench Press',
      muscleGroup: 'CHEST',
      equipment: 'BARBELL',
      category: 'STRENGTH',
      met: 5.5,
      instructions: [
        'Lie flat with eyes directly under racked bar.',
        'Retract scapulae and plant feet firmly on the floor.',
        'Unrack bar, lower with control to lower chest/sternum.',
        'Press explosively in a slight J-curve back above shoulders.',
      ],
      mistakes: [
        'Flaring elbows out at a 90 degree angle.',
        'Bouncing bar off ribcage.',
      ],
    },
    {
      name: 'Romanian Deadlift (RDL)',
      muscleGroup: 'LEGS',
      equipment: 'BARBELL',
      category: 'STRENGTH',
      met: 5.5,
      instructions: [
        'Stand holding barbell with overhand shoulder-width grip.',
        'Hinge hips backward with soft knees, keeping spine neutral.',
        'Lower bar along thighs until you feel a deep hamstring stretch.',
        'Drive hips forward and contract glutes to return upright.',
      ],
      mistakes: [
        'Rounding the upper or lower back.',
        'Bending knees excessively into a conventional squat.',
      ],
    },
    {
      name: 'Lat Pulldown',
      muscleGroup: 'BACK',
      equipment: 'CABLE',
      category: 'STRENGTH',
      met: 4.5,
      instructions: [
        'Grip wide bar with overhand grip and secure thighs under roller pads.',
        'Lean torso back 10-15 degrees and pull bar down to upper chest.',
        'Squeeze lats for 1 second at bottom before controlled 2-second eccentric return.',
      ],
      mistakes: [
        'Swinging torso excessively to generate momentum.',
        'Pulling bar behind the neck.',
      ],
    },
  ];

  for (const ex of sampleExercises) {
    const existing = await prisma.exercise.findFirst({ where: { name: ex.name } });
    if (!existing) {
      await prisma.exercise.create({ data: ex });
    }
  }
  console.log(`✅ Seeded verified exercises.`);

  // 5. Seed Workout Catalog and Taxonomy
  await seedWorkoutCatalog(prisma);

  console.log('🎉 NutriFit database seeding finished successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

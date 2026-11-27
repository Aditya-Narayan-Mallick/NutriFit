import 'dotenv/config';
import { prisma } from '../src/config/prisma.js';

interface CleanupOptions {
  dryRun: boolean;
  allUsers: boolean;
}

function parseArgs(): CleanupOptions {
  const args = process.argv.slice(2);
  return {
    dryRun: args.includes('--dry-run'),
    allUsers: args.includes('--all-users'),
  };
}

// Protected accounts that should never be deleted under test-only mode
const PROTECTED_EMAILS = [
  'beherasaraswati992@gmail.com',
  'demo1@gmail.com',
  'demo2@gmail.com',
];

async function safeCount(queryFn: () => Promise<number>): Promise<number> {
  try {
    return await queryFn();
  } catch {
    return 0;
  }
}

async function main() {
  const { dryRun, allUsers } = parseArgs();

  console.log('\n==================================================');
  console.log('🧹 NutriFit Database Test Data Cleanup Tool');
  console.log('==================================================');
  if (dryRun) {
    console.log('🔍 RUNNING IN DRY-RUN MODE: No records will be deleted.\n');
  } else {
    console.log('⚡ RUNNING IN LIVE MODE: Test records will be permanently removed.\n');
  }

  // 1. Determine User Filter
  const userWhereClause = allUsers
    ? {}
    : {
        OR: [
          { email: { endsWith: '@nutrifit.io' } },
          { email: { startsWith: 'test_' } },
          { email: { startsWith: 'user_' } },
          { email: { startsWith: 'admin_' } },
          { email: { startsWith: 'normal_' } },
          { email: { startsWith: 'journey_' } },
        ],
        NOT: PROTECTED_EMAILS.map((email) => ({ email })),
      };

  // 2. Identify Target Users
  const targetUsers = await prisma.user.findMany({
    where: userWhereClause,
    select: { id: true, email: true, role: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  const targetUserIds = targetUsers.map((u) => u.id);

  // 3. Identify Test Foods (Bulk test foods created during automated test runs)
  const testFoods = await prisma.food.findMany({
    where: {
      OR: [
        { name: { startsWith: 'Verified Bulk Food' } },
        ...(targetUserIds.length > 0 ? [{ ownerId: { in: targetUserIds } }] : []),
      ],
    },
    select: { id: true, name: true, ownerId: true },
  });
  const testFoodIds = testFoods.map((f) => f.id);

  // 4. Collect Stats on Child Entities before removal
  const [
    profileCount,
    targetsCount,
    mealsCount,
    mealLogsCount,
    mealLogItemsCount,
    weightLogsCount,
    foodNutrientsCount,
  ] = await Promise.all([
    safeCount(() => prisma.profile.count({ where: { userId: { in: targetUserIds } } })),
    safeCount(() => prisma.nutritionTarget.count({ where: { userId: { in: targetUserIds } } })),
    safeCount(() => prisma.meal.count({ where: { userId: { in: targetUserIds } } })),
    safeCount(() => prisma.mealLog.count({ where: { userId: { in: targetUserIds } } })),
    safeCount(() => prisma.mealLogItem.count({ where: { mealLog: { userId: { in: targetUserIds } } } })),
    safeCount(() => prisma.weightLog.count({ where: { userId: { in: targetUserIds } } })),
    safeCount(() =>
      testFoodIds.length > 0
        ? prisma.foodNutrient.count({ where: { foodId: { in: testFoodIds } } })
        : Promise.resolve(0)
    ),
  ]);

  // 5. Display Breakdown
  console.log('📊 Summary of Records Identified for Cleanup:');
  console.log('──────────────────────────────────────────────────');
  console.log(`• Test Users:             ${targetUsers.length}`);
  console.log(`• User Profiles:          ${profileCount}`);
  console.log(`• Nutrition Targets:      ${targetsCount}`);
  console.log(`• Custom Meals:           ${mealsCount}`);
  console.log(`• Meal Logs:              ${mealLogsCount}`);
  console.log(`• Meal Log Items:         ${mealLogItemsCount}`);
  console.log(`• Weight Logs:            ${weightLogsCount}`);
  console.log(`• Test & Custom Foods:    ${testFoods.length}`);
  console.log(`• Food Nutrient Links:    ${foodNutrientsCount}`);
  console.log('──────────────────────────────────────────────────\n');

  if (targetUsers.length === 0 && testFoods.length === 0) {
    console.log('✨ The database is already clean! No test data found.');
    return;
  }

  // Sample preview
  if (targetUsers.length > 0) {
    console.log(`Sample test users to be removed (${Math.min(targetUsers.length, 5)} of ${targetUsers.length}):`);
    targetUsers.slice(0, 5).forEach((u) => {
      console.log(`  - [${u.role}] ${u.email} (ID: ${u.id})`);
    });
    if (targetUsers.length > 5) {
      console.log(`  ... and ${targetUsers.length - 5} more users.`);
    }
    console.log('');
  }

  if (dryRun) {
    console.log('🔎 Dry-run completed. No changes were made to the database.');
    console.log('💡 To perform the actual deletion, run:');
    console.log('   npm run db:clean\n');
    return;
  }

  // 6. Execute Deletion
  console.log('🚀 Deleting test records from database...');

  // Step A: Delete test foods (which cascades foodNutrient)
  if (testFoodIds.length > 0) {
    const deletedFoods = await prisma.food.deleteMany({
      where: { id: { in: testFoodIds } },
    });
    console.log(`✅ Deleted ${deletedFoods.count} test / bulk food items.`);
  }

  // Step B: Delete test users (cascades all user-related records)
  if (targetUserIds.length > 0) {
    const deletedUsers = await prisma.user.deleteMany({
      where: { id: { in: targetUserIds } },
    });
    console.log(`✅ Deleted ${deletedUsers.count} test users (and all associated cascaded data).`);
  }

  console.log('\n🎉 Database test data cleanup completed successfully!\n');
}

main()
  .catch((err) => {
    console.error('❌ Error during database cleanup:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

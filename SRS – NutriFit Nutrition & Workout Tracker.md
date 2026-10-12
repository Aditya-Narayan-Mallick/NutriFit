# Software Requirements Specification (SRS)

## NutriFit — Nutrition & Workout Tracking Web Application

Version 1.0 | Prepared per IEEE 830 / ISO 29148 structure

---

## 1. Introduction

### 1.1 Purpose

This document specifies the functional and non-functional requirements of **NutriFit**, a web application that lets users track daily calories and nutrients, receive science-based nutrition targets, log meals, and follow goal-based workout plans.

### 1.2 Scope

NutriFit has two main modules:

1. **Nutrition Tracker** – dashboard with calorie bar, macro ring, micronutrient row, weekly timeline, and meal logging.
2. **Workout Planner** – goal-based weekly plans for gym and non-gym activities, with exercise form guidance.

### 1.3 Definitions

| Term | Meaning |
| --- | --- |
| BMR | Basal Metabolic Rate |
| TDEE | Total Daily Energy Expenditure |
| Macros | Carbohydrate, protein, fat |
| RDA / AI | Recommended Dietary Allowance / Adequate Intake |
| AMDR | Acceptable Macronutrient Distribution Range |

### 1.4 Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React JS + TypeScript, Vite, React Router, TanStack Query, Zustand (or Context), Recharts/SVG for charts, Tailwind CSS, React Hook Form + Zod |
| Backend | Node.js + Express (or Fastify) in TypeScript, Zod validation |
| ORM | Prisma |
| Database | PostgreSQL on Neon (serverless, pooled connection) |
| Auth | JWT (access + refresh in httpOnly cookies), bcrypt/argon2 |
| Hosting | Vercel/Netlify (frontend), Render/Railway (API), Neon (DB) |
| Testing | Vitest, React Testing Library, Supertest, Playwright |

### 1.5 References

- WHO / FAO energy and protein requirement reports
- NIH / National Academies Dietary Reference Intakes (DRIs)
- ICMR-NIN Nutrient Requirements for Indians (for Indian users)
- USDA FoodData Central; IFCT (Indian Food Composition Tables)
- ACSM Guidelines for Exercise Testing and Prescription; WHO Physical Activity Guidelines

---

## 2. Overall Description

### 2.1 Product Perspective

A standalone responsive SPA (single-page application) communicating with a REST API backed by Neon PostgreSQL.

### 2.2 User Classes

- **Guest** – can view landing page and calculators only.
- **Registered User** – full tracking and planning features.
- **Admin** – manages food/supplement/exercise catalog and verified-source data.

### 2.3 Operating Environment

Modern browsers (Chrome, Edge, Firefox, Safari — last 2 versions); mobile-first responsive design from 360 px width.

### 2.4 Assumptions & Constraints

- Nutrient reference data is imported from verified sources and stored with a `source` field.
- Neon free tier cold starts must be handled (connection pooling, retry).
- The app gives general guidance, not medical advice (disclaimer shown at onboarding).

---

## 3. System Features (Functional Requirements)

### 3.1 Authentication & Profile

| ID | Requirement |
| --- | --- |
| FR-1.1 | Users register/login with email + password; optional Google OAuth. |
| FR-1.2 | Profile stores: name, DOB/age, sex, height, weight, activity level, diet preference (veg/non-veg/vegan), goal, units (metric/imperial). |
| FR-1.3 | Weight history is logged with date to track progress. |
| FR-1.4 | Users can edit or delete their account and data. |

### 3.2 Target Calculation & Suggestion

| ID | Requirement |
| --- | --- |
| FR-2.1 | System computes BMR using **Mifflin–St Jeor**: Men: 10W + 6.25H − 5A + 5; Women: 10W + 6.25H − 5A − 161 (W kg, H cm, A years). |
| FR-2.2 | TDEE = BMR × activity factor (Sedentary 1.2, Light 1.375, Moderate 1.55, Very active 1.725, Athlete 1.9). |
| FR-2.3 | Goal adjustment: Fat loss −15 to −25% (default −20%); Maintain 0%; Lean muscle +5 to +10%; Muscle growth/bulk +10 to +15%. Enforce a floor (e.g., ≥1200 kcal women, ≥1500 kcal men) with a warning. |
| FR-2.4 | Macro split from goal: protein 1.6–2.2 g/kg for muscle/fat-loss goals (0.8–1.2 g/kg otherwise), fat 20–35% of calories, carbs = remainder; all within AMDR. |
| FR-2.5 | Micronutrient targets (vitamins, minerals, fiber, water, sodium limit, etc.) are looked up from a `NutrientReference` table keyed by age bracket and sex, sourced from DRI/ICMR-NIN/WHO. |
| FR-2.6 | Each suggested value displays its source name and a link/citation. |
| FR-2.7 | Users can **manually override** calorie, macro, and any nutrient target; the UI marks overridden values and offers "Reset to suggested". |
| FR-2.8 | Targets recalculate (with confirmation) when weight, goal, or activity changes. |

### 3.3 Nutrition Dashboard (Single Section)

Layout from top to bottom:

**A. Calorie Source Bar (top)**

| ID | Requirement |
| --- | --- |
| FR-3.1 | A horizontal segmented bar shows total calories consumed vs. target. |
| FR-3.2 | Segments show where calories came from, with % — by **meal** (Breakfast/Lunch/Snacks/Dinner/custom) and togglable by **macro** (carb/protein/fat) or **food group**. |
| FR-3.3 | Hovering/tapping a segment shows kcal and percentage. |

**B. Target Circle (center)**

| ID | Requirement |
| --- | --- |
| FR-3.4 | A circular progress ring shows calories consumed / target, remaining, and over-limit state (color change). |
| FR-3.5 | Carbohydrate, protein, and fat are displayed **in a single horizontal line** with the ring: each shows grams consumed / target and a mini progress bar. |

**C. Selected Nutrients Row (below circle)**

| ID | Requirement |
| --- | --- |
| FR-3.6 | User picks any nutrients from the full nutrient list (fiber, sugar, sodium, iron, calcium, vitamin D, B12, potassium, etc.) via a searchable multi-select. |
| FR-3.7 | Selected nutrients render in a horizontally scrollable line, each with value/target and progress indicator. |
| FR-3.8 | Selection and order persist per user and can be reordered via drag-and-drop. |

**D. Weekly Timeline**

| ID | Requirement |
| --- | --- |
| FR-3.9 | A 7-day timeline (Mon–Sun, week navigation prev/next) shows per-day calories vs. target, macro completion, and logged-meal count. |
| FR-3.10 | Selecting a day loads that day's dashboard and meals. |
| FR-3.11 | Weekly summary: average calories, average macros, adherence %, weight trend. |

### 3.4 Meal Logging

| ID | Requirement |
| --- | --- |
| FR-4.1 | Default sections: **Breakfast, Lunch, Snacks, Dinner**. |
| FR-4.2 | Users can **add** new meal sections (e.g., "Pre-workout", "Late-night") and **delete** or rename any meal, including defaults. |
| FR-4.3 | Each meal section offers a **Commonly Used Foods** list (user's frequent/recent items first, then popular catalog items) and a **Supplements** list (whey protein, creatine, multivitamin, omega-3, vitamin D, etc.). |
| FR-4.4 | Users search the food database (verified sources: USDA FDC, IFCT) and add items with quantity and unit (g, ml, piece, cup, serving). |
| FR-4.5 | **Custom meal builder**: combine multiple foods/ingredients into a named recipe with auto-calculated nutrients per serving; save and reuse. |
| FR-4.6 | Users can create custom foods (name, serving size, nutrients), visible only to them. |
| FR-4.7 | Edit quantity, move item between meals, copy a meal to another day, or delete an item. |
| FR-4.8 | Every change instantly updates the dashboard (optimistic UI via TanStack Query). |
| FR-4.9 | Favorites and "log again" shortcuts. |

### 3.5 Workout Section (Separate)

| ID | Requirement |
| --- | --- |
| FR-5.1 | User selects a **goal**: Bulking, Fat loss, Muscle growth, Lean muscle growth, Maintain weight (and may add: Strength, Endurance). |
| FR-5.2 | User selects **activity type**: Gym/weight training, Running, Walking, Cycling, Swimming, Yoga/Home workouts. |
| FR-5.3 | Inputs: experience level (beginner/intermediate/advanced), days per week available, equipment access, session duration, injuries/limitations (free text/checklist). |
| FR-5.4 | System generates a **weekly plan** from templates in the DB, e.g.: Beginner → Full-body 3×/week; Intermediate → Upper/Lower 4×/week or PPL 5–6×; Fat loss → resistance training + steps + cardio/LISS/HIIT; Running → walk-run progression, easy runs, intervals, long run (≈10% weekly volume increase cap); Walking → daily step target progression. |
| FR-5.5 | Plan follows evidence-based guidelines (ACSM / WHO: ≥150 min moderate activity per week, 2+ strength days). |
| FR-5.6 | Each exercise lists sets, reps, rest, target muscles, and equipment. |
| FR-5.7 | **Exercise guide**: step-by-step instructions, common mistakes, breathing, safety tips, and an embedded demo (image/GIF/video link) for each exercise. |
| FR-5.8 | Users mark workouts complete, log actual sets/reps/weight, and duration. |
| FR-5.9 | Estimated calories burned (MET-based: kcal = MET × weight kg × hours) can optionally adjust that day's calorie target. |
| FR-5.10 | Users can swap an exercise for an alternative targeting the same muscle group. |
| FR-5.11 | Progress view: weekly volume, personal records, streak. |

### 3.6 Admin / Content Management

| ID | Requirement |
| --- | --- |
| FR-6.1 | Admin CRUD for foods, supplements, nutrients, exercises, workout templates. |
| FR-6.2 | Bulk import (CSV/JSON) of food and nutrient reference data with mandatory `source` and `sourceUrl`. |
| FR-6.3 | Audit log of changes to reference data. |

---

## 4. Data Model (Prisma / PostgreSQL)

```prisma
enum Sex { MALE FEMALE OTHER }
enum Goal { FAT_LOSS MAINTAIN LEAN_MUSCLE MUSCLE_GROWTH BULK }
enum ActivityLevel { SEDENTARY LIGHT MODERATE VERY_ACTIVE ATHLETE }

model User {
  id            String   @id @default(uuid())
  email         String   @unique
  passwordHash  String
  role          Role     @default(USER)
  profile       Profile?
  targets       NutritionTarget[]
  meals         MealLog[]
  workoutPlans  WorkoutPlan[]
  weightLogs    WeightLog[]
  customFoods   Food[]
  createdAt     DateTime @default(now())
}

model Profile {
  id            String @id @default(uuid())
  userId        String @unique
  user          User   @relation(fields: [userId], references: [id])
  dob           DateTime
  sex           Sex
  heightCm      Float
  weightKg      Float
  activity      ActivityLevel
  goal          Goal
  dietType      String?
}

model NutritionTarget {
  id         String  @id @default(uuid())
  userId     String
  user       User    @relation(fields: [userId], references: [id])
  nutrientId String
  nutrient   Nutrient @relation(fields: [nutrientId], references: [id])
  value      Float
  isManual   Boolean @default(false)
  @@unique([userId, nutrientId])
}

model Nutrient {
  id         String @id @default(uuid())
  name       String @unique
  unit       String
  category   String            // MACRO, VITAMIN, MINERAL, OTHER
  references NutrientReference[]
}

model NutrientReference {   // verified RDA/AI by age & sex
  id         String @id @default(uuid())
  nutrientId String
  nutrient   Nutrient @relation(fields: [nutrientId], references: [id])
  sex        Sex?
  ageMin     Int
  ageMax     Int
  value      Float
  source     String
  sourceUrl  String?
}

model UserNutrientSelection {   // nutrients shown in dashboard row
  userId     String
  nutrientId String
  position   Int
  @@id([userId, nutrientId])
}

model Food {
  id        String @id @default(uuid())
  name      String
  type      FoodType            // FOOD | SUPPLEMENT | RECIPE
  servingSizeG Float
  servingLabel String?
  source    String?
  ownerId   String?             // null = global catalog
  nutrients FoodNutrient[]
  @@index([name])
}

model FoodNutrient {
  foodId     String
  nutrientId String
  amount     Float              // per serving
  @@id([foodId, nutrientId])
}

model Meal {                    // user-defined meal sections
  id       String @id @default(uuid())
  userId   String
  name     String
  position Int
  isDefault Boolean @default(false)
}

model MealLog {
  id        String   @id @default(uuid())
  userId    String
  mealId    String
  date      DateTime @db.Date
  items     MealLogItem[]
  @@index([userId, date])
}

model MealLogItem {
  id        String @id @default(uuid())
  mealLogId String
  foodId    String
  quantity  Float
  unit      String
}

model RecipeIngredient {        // custom meal builder
  recipeId String
  foodId   String
  quantity Float
  @@id([recipeId, foodId])
}

model WeightLog { id String @id @default(uuid()) userId String date DateTime weightKg Float }

model Exercise {
  id          String @id @default(uuid())
  name        String
  muscleGroup String
  equipment   String?
  category    String            // STRENGTH, CARDIO, MOBILITY
  met         Float?
  instructions String[]         // step-by-step
  mistakes    String[]
  mediaUrl    String?
}

model WorkoutTemplate {
  id         String @id @default(uuid())
  goal       Goal
  activity   String
  level      String
  daysPerWeek Int
  schedule   Json              // day -> exercises, sets, reps
}

model WorkoutPlan {
  id         String @id @default(uuid())
  userId     String
  goal       Goal
  activity   String
  weekStart  DateTime
  sessions   WorkoutSession[]
}

model WorkoutSession {
  id        String @id @default(uuid())
  planId    String
  date      DateTime
  completed Boolean @default(false)
  sets      SetLog[]
}

model SetLog { id String @id @default(uuid()) sessionId String exerciseId String reps Int weightKg Float? }
```

---

## 5. API Overview (REST, JSON)

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` |
| Profile | `GET/PUT /profile`, `POST /weight-logs` |
| Targets | `GET /targets/suggested`, `GET/PUT /targets`, `POST /targets/reset` |
| Nutrients | `GET /nutrients`, `GET/PUT /dashboard/nutrient-selection` |
| Foods | `GET /foods?q=&type=`, `GET /foods/common`, `POST /foods` (custom), `POST /recipes` |
| Meals | `GET/POST/PATCH/DELETE /meals`, `POST /meal-logs/:date/items`, `PATCH/DELETE /meal-log-items/:id` |
| Dashboard | `GET /dashboard/:date`, `GET /dashboard/week?start=` |
| Workouts | `POST /workout-plans/generate`, `GET /workout-plans/current`, `PATCH /workout-sessions/:id`, `GET /exercises/:id` |
| Admin | `/admin/foods`, `/admin/nutrients`, `/admin/exercises`, `/admin/templates` |

All inputs validated with Zod; errors follow `{ code, message, details }`.

---

## 6. External Interface Requirements

### 6.1 User Interface

- **Nutrition page:** Calorie source bar → target circle with macro line → selected-nutrient row → weekly timeline → meal sections (Breakfast, Lunch, Snacks, Dinner, + Add meal).
- **Workout page:** goal selector → activity selector → weekly plan calendar → exercise detail drawer with form guide.
- Light/dark theme, accessible (WCAG 2.1 AA), keyboard navigable, charts with text alternatives.

### 6.2 Software Interfaces

Neon PostgreSQL via Prisma Client (pooled `DATABASE_URL`, direct `DIRECT_URL` for migrations); optional USDA FoodData Central API for food import; optional Google OAuth.

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
| --- | --- | --- |
| NFR-1 | Performance | Dashboard loads \< 2 s (P95) on 4G; API responses \< 300 ms (P95) excluding cold start; food search \< 500 ms with indexed/trigram search. |
| NFR-2 | Scalability | Stateless API; Neon autoscaling; connection pooling (PgBouncer). |
| NFR-3 | Security | HTTPS only, hashed passwords (argon2/bcrypt), httpOnly+SameSite cookies, CSRF protection, rate limiting, input validation, parameterized queries (Prisma), OWASP Top 10 compliance, role-based access. |
| NFR-4 | Privacy | Health data is private per user; export and delete on request; GDPR-style consent; no data sold. |
| NFR-5 | Reliability | 99.5% uptime target; Neon automatic backups / point-in-time restore. |
| NFR-6 | Usability | Meal logged in ≤ 3 taps/clicks for a common food; mobile-first. |
| NFR-7 | Accuracy | Nutrient values trace to a cited source; calculations unit-tested against reference examples. |
| NFR-8 | Maintainability | Strict TypeScript, ESLint/Prettier, shared Zod/types package, >70% unit coverage on calculation logic. |
| NFR-9 | Compatibility | Latest two versions of major browsers; responsive 360 px–1920 px. |
| NFR-10 | Disclaimer | Visible notice that suggestions are informational; users with medical conditions, pregnancy, or under 18 are advised to consult a professional. |

---

## 8. Architecture

```
React + TS (Vite SPA)
   │  REST/JSON (HTTPS)
Node + Express/Fastify (TS) ── Zod validation ── Auth middleware
   │  Prisma Client
Neon PostgreSQL (pooled)
```

Suggested monorepo: `/apps/web`, `/apps/api`, `/packages/shared` (types, Zod schemas, calculators), `/prisma`.

Key frontend components: `CalorieSourceBar`, `TargetRing`, `MacroLine`, `NutrientRow`, `WeekTimeline`, `MealSection`, `FoodPicker`, `CustomMealBuilder`, `WorkoutPlanner`, `ExerciseGuide`.

---

## 9. Acceptance Criteria (Samples)

1. Given a 25-year-old male, 175 cm, 70 kg, moderate activity, maintain goal → BMR ≈ 1674 kcal, TDEE ≈ 2595 kcal shown with source.
2. Adding 100 g of a food updates ring, macro line, and source bar without page reload.
3. Deleting the "Snacks" meal removes it from the day view and from the source bar, preserving history for past dates.
4. Manual calorie target persists after reload and is flagged "Custom".
5. Selecting "Fat loss + Running + 4 days/week" generates a plan with progressive walk-run sessions and at least one rest day.
6. Every exercise opens a guide with steps and common mistakes.

---

## 10. Milestones (Suggested)

| Phase | Deliverable | Duration |
| --- | --- | --- |
| 1 | Setup, auth, profile, Prisma schema, Neon | 1 week |
| 2 | Target calculator + reference data import | 1–2 weeks |
| 3 | Food DB, meal logging, custom meals | 2 weeks |
| 4 | Dashboard (bar, ring, nutrient row, timeline) | 2 weeks |
| 5 | Workout planner + exercise guides | 2–3 weeks |
| 6 | Admin panel, testing, security review, deployment | 1–2 weeks |

---

## 11. Future Enhancements

Barcode scanning, photo-based food logging, wearable sync (Google Fit/Apple Health), PWA/offline mode, regional food packs, coach/dietitian accounts, AI meal suggestions.
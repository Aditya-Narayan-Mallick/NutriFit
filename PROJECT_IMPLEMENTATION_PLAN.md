# NutriFit — System Architecture & Phased Implementation Plan

**Version:** 1.1  
**Project:** NutriFit — Nutrition & Workout Tracking Web Application  
**Reference SRS (Master):** [SRS – NutriFit Nutrition & Workout Tracker.md](file:///d:/Projects/Nutrifit/SRS%20%E2%80%93%20NutriFit%20Nutrition%20&%20Workout%20Tracker.md)  
**Reference SRS (Workout Module):** [SRS_WORKOUT_PLANNER.md](file:///d:/Projects/Nutrifit/SRS_WORKOUT_PLANNER.md)  
**UI/UX Design Specification:** [UI_UX_DESIGN_SPEC.md](file:///d:/Projects/Nutrifit/UI_UX_DESIGN_SPEC.md)  
**Document Purpose:** Master technical reference and phase-wise execution blueprint for full-stack and AI development.

---

## 1. System Architecture & Tech Stack

```
                          ┌──────────────────────────────────────────────┐
                          │         NutriFit Client (React + TS)         │
                          │  Vite · Tailwind · TanStack Query · Zustand  │
                          └──────────────────────┬───────────────────────┘
                                                 │ HTTPS / REST (JSON)
                                                 │ httpOnly Cookies (JWT)
                                                 ▼
                          ┌──────────────────────────────────────────────┐
                          │         NutriFit Server (Express + TS)       │
                          │   Zod Middleware · Rate Limiter · Argon2     │
                          └──────┬───────────────────────────────┬───────┘
                                 │                               │
                Prisma ORM (Pooled)                              │ AI Agent Services
                                 ▼                               ▼
     ┌─────────────────────────────────────────┐   ┌───────────────────────────────┐
     │         Neon PostgreSQL Database        │   │    LLM & Multimodal AI Core   │
     │  - Users & Profiles                     │   │  - NL Fast Meal Parsing       │
     │  - Food & Nutrient Catalog (IFCT/USDA)  │   │  - Vision Plate Recognition   │
     │  - Workouts & Exercises                 │   │  - Evidence-Based Coach       │
     │  - Reference Targets (DRI/ICMR-NIN)     │   └───────────────────────────────┘
     └─────────────────────────────────────────┘
```

### Core Technologies

| Layer | Technologies & Libraries | Key Responsibilities |
|---|---|---|
| **Client** | React 19 / Vite, TypeScript, Tailwind CSS, Lucide Icons, TanStack Query v5, Zustand, React Hook Form + Zod, Recharts / Custom SVG | Sub-2s dashboard, optimistic updates, drag-and-drop nutrient reordering, mobile-first responsive UI (360px–1920px). |
| **Server** | Node.js, Express.js (or Fastify), TypeScript, Zod, Argon2, jsonwebtoken, CORS, Helmet, express-rate-limit | Strict input validation, session management, Mifflin-St Jeor engine, MET calorie calculations, REST APIs. |
| **Database & ORM**| Neon Serverless PostgreSQL, Prisma ORM, PgBouncer pooling | Cold-start handling, relations, full-text / trigram food search, data integrity. |
| **AI Layer** | Google Gemini 2.5 Flash / OpenAI SDK, Zod Structured Outputs | Natural language meal parsing, vision plate recognition, personalized workout adjustments. |
| **Testing & CI/CD**| Vitest, Supertest, React Testing Library, Playwright, GitHub Actions | >70% coverage on scientific formulas, end-to-end user journeys, automated deployments. |

---

## 2. Directory Structure (`client/` & `server/`)

```
d:/Projects/Nutrifit/
├── client/                              # Frontend Application (Vite + React + TS)
│   ├── public/                          # Static assets (favicons, exercise SVGs, demo media)
│   ├── src/
│   │   ├── assets/                      # Icons, illustration graphics, sound effects
│   │   ├── components/
│   │   │   ├── common/                  # Reusable UI primitives
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Input.tsx
│   │   │   │   ├── Modal.tsx
│   │   │   │   ├── Toast.tsx
│   │   │   │   ├── Tabs.tsx
│   │   │   │   └── Skeleton.tsx
│   │   │   ├── layout/                  # Navigation & Shell
│   │   │   │   ├── AppHeader.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── MobileNav.tsx
│   │   │   │   └── AppLayout.tsx
│   │   │   ├── nutrition/               # Nutrition Module Components
│   │   │   │   ├── CalorieSourceBar.tsx # FR-3.1–FR-3.3: Segmented meal/macro bar
│   │   │   │   ├── TargetRing.tsx       # FR-3.4: SVG circular progress ring
│   │   │   │   ├── MacroLine.tsx        # FR-3.5: Horizontal carb/protein/fat indicators
│   │   │   │   ├── NutrientRow.tsx      # FR-3.6–FR-3.8: Drag-and-drop selected nutrients
│   │   │   │   ├── NutrientSelectorModal.tsx # Multi-select search for vitamins/minerals
│   │   │   │   ├── WeekTimeline.tsx     # FR-3.9–FR-3.11: 7-day navigation & summary
│   │   │   │   ├── MealSection.tsx      # FR-4.1–FR-4.3: Breakfast/Lunch/Dinner/Custom
│   │   │   │   ├── FoodPickerModal.tsx  # FR-4.4: Search USDA/IFCT + Supplements
│   │   │   │   ├── CustomMealBuilder.tsx# FR-4.5: Recipe creation with auto-nutrients
│   │   │   │   └── QuickLogShortcuts.tsx# FR-4.9: Frequent foods & "Log Again"
│   │   │   ├── workout/                 # Workout Module Components
│   │   │   │   ├── WorkoutPlanView.tsx  # FR-5.4: Weekly split schedule
│   │   │   │   ├── SessionLogger.tsx    # FR-5.8: Sets, reps, weight & duration
│   │   │   │   ├── ExerciseGuideDrawer.tsx # FR-5.7: Step-by-step, common mistakes & demo
│   │   │   │   ├── ExerciseSwapModal.tsx# FR-5.10: Alternative exercises
│   │   │   │   └── VolumeChart.tsx      # FR-5.11: Volume and PR progression
│   │   │   └── ai/                      # AI Assistant Components
│   │   │       ├── VoiceTextMealInput.tsx # NL food prompt input
│   │   │       ├── PlatePhotoUpload.tsx   # Multimodal image capture & analysis
│   │   │       └── AICoachDrawer.tsx      # AI recommendations & form feedback
│   │   ├── hooks/                       # Custom React Hooks
│   │   │   ├── useAuth.ts
│   │   │   ├── useDashboard.ts
│   │   │   ├── useMealLogs.ts
│   │   │   ├── useWorkout.ts
│   │   │   └── useDebounce.ts
│   │   ├── store/                       # Zustand Client State
│   │   │   ├── authStore.ts
│   │   │   ├── dashboardUIStore.ts      # Selected date, active view mode
│   │   │   └── themeStore.ts
│   │   ├── services/                    # API Client (Axios / Fetch + TanStack Query)
│   │   │   ├── api.ts                   # Base client with interceptors
│   │   │   ├── authService.ts
│   │   │   ├── nutritionService.ts
│   │   │   ├── workoutService.ts
│   │   │   └── aiService.ts
│   │   ├── types/                       # Client TypeScript definitions
│   │   │   ├── nutrition.ts
│   │   │   ├── workout.ts
│   │   │   └── user.ts
│   │   ├── utils/                       # Frontend helpers
│   │   │   ├── calculations.ts          # Client-side preview calculators
│   │   │   ├── formatters.ts            # Date & unit conversions (metric/imperial)
│   │   │   └── validators.ts
│   │   ├── App.tsx                      # Route definitions
│   │   ├── main.tsx                     # Entry point
│   │   └── index.css                    # Tailwind directives & CSS design tokens
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.ts
│
├── server/                              # Backend Application (Node.js + Express + TS)
│   ├── prisma/                          # Database Schema & Migrations
│   │   ├── schema.prisma                # Full Prisma schema (PostgreSQL)
│   │   ├── seed.ts                      # Seeds nutrients, DRI references & starter foods
│   │   └── data/                        # Static datasets (IFCT/USDA samples, RDA tables)
│   │       ├── rda_references.json
│   │       ├── food_catalog_seed.json
│   │       └── workout_templates.json
│   ├── src/
│   │   ├── config/                      # Environment variables & DB connection
│   │   │   ├── env.ts                   # Zod validated environment variables
│   │   │   └── prisma.ts                # PrismaClient instance with retry & pooling
│   │   ├── controllers/                 # HTTP Request Handlers
│   │   │   ├── auth.controller.ts
│   │   │   ├── profile.controller.ts
│   │   │   ├── target.controller.ts     # Mifflin-St Jeor & RDA computation
│   │   │   ├── food.controller.ts       # Search, custom foods, recipes
│   │   │   ├── meal.controller.ts       # Meal sections & logging
│   │   │   ├── dashboard.controller.ts  # Daily & weekly aggregated payloads
│   │   │   ├── workout.controller.ts    # Template matching & session logs
│   │   │   ├── admin.controller.ts      # Bulk imports & catalog CRUD
│   │   │   └── ai.controller.ts         # Natural language parsing & smart insights
│   │   ├── services/                    # Business Logic Layer
│   │   │   ├── auth.service.ts
│   │   │   ├── targetCalculation.service.ts # BMR/TDEE/AMDR formulas
│   │   │   ├── food.service.ts
│   │   │   ├── meal.service.ts
│   │   │   ├── workout.service.ts       # ACSM-based generator
│   │   │   └── ai/                      # AI Engine Services
│   │   │       ├── mealParser.ai.ts     # Unstructured text -> structured ingredients
│   │   │       ├── visionNutrition.ai.ts# Plate image recognition
│   │   │       └── workoutAdvisor.ai.ts # Smart substitution & recovery advice
│   │   ├── routes/                      # Route Definitions
│   │   │   ├── auth.routes.ts
│   │   │   ├── profile.routes.ts
│   │   │   ├── target.routes.ts
│   │   │   ├── food.routes.ts
│   │   │   ├── meal.routes.ts
│   │   │   ├── dashboard.routes.ts
│   │   │   ├── workout.routes.ts
│   │   │   ├── admin.routes.ts
│   │   │   ├── ai.routes.ts
│   │   │   └── index.ts
│   │   ├── middlewares/                 # Security & Lifecycle Middlewares
│   │   │   ├── auth.middleware.ts       # JWT verify from httpOnly cookie
│   │   │   ├── role.middleware.ts       # Admin RBAC
│   │   │   ├── validate.middleware.ts   # Zod request body/query validator
│   │   │   ├── errorHandler.middleware.ts
│   │   │   └── rateLimiter.middleware.ts
│   │   ├── schemas/                     # Zod Validation Schemas
│   │   │   ├── auth.schema.ts
│   │   │   ├── profile.schema.ts
│   │   │   ├── food.schema.ts
│   │   │   ├── meal.schema.ts
│   │   │   └── workout.schema.ts
│   │   ├── utils/                       # Mathematical & helper utilities
│   │   │   ├── metCalculator.ts         # Exercise calorie burn formula
│   │   │   ├── bmrCalculator.ts         # Mifflin-St Jeor formula
│   │   │   └── logger.ts
│   │   └── server.ts                    # Express app initialization
│   ├── tests/                           # Unit & Integration Tests
│   │   ├── unit/
│   │   │   ├── bmrCalculator.test.ts
│   │   │   └── targetCalculation.test.ts
│   │   └── integration/
│   │       ├── auth.test.ts
│   │       └── mealLogging.test.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── package.json                         # Root package.json (monorepo dev scripts)
└── .gitignore
```

---

## 3. Phase-Wise Implementation Roadmap

### Phase 0: Workspace Scaffolding & Environment Setup
- **Deliverables:**
  - Verify and enable Node.js LTS environment.
  - Initialize root `package.json` with scripts to run client and server concurrently.
  - Scaffold `client/` using Vite + React + TypeScript + Tailwind CSS.
  - Scaffold `server/` using Express + TypeScript + Zod + Prisma.
  - Setup environment variables (`.env.example` in both folders).
  - Configure Neon PostgreSQL project and obtain connection strings (`DATABASE_URL` pooled, `DIRECT_URL` direct).

### Phase 1: Database Modeling, Prisma Schema & Verified Data Seeding
- **Deliverables:**
  - Implement full Prisma schema in `server/prisma/schema.prisma` covering:
    - User, Profile (`Sex`, `Goal`, `ActivityLevel`).
    - Nutrient, NutrientReference (DRI & ICMR-NIN verified RDA/AI by sex and age).
    - Food, FoodNutrient, Meal, MealLog, MealLogItem, RecipeIngredient.
    - Exercise, WorkoutTemplate, WorkoutPlan, WorkoutSession, SetLog, WeightLog.
  - Run initial Prisma migration against Neon DB.
  - Create `server/prisma/seed.ts` to populate:
    - Core nutrients (Calories, Protein, Carbs, Fat, Fiber, Sugar, Sodium, Potassium, Calcium, Iron, Vitamin D, Vitamin B12).
    - RDA/AI reference benchmarks with source attribution.
    - Essential foods & supplements (whey, creatine, oats, eggs, rice, tofu, etc.).
    - Standard workout templates (Full-body 3x, PPL 6x, Upper/Lower 4x, Running).

### Phase 2: Authentication, Mobile Readiness & Security Engine (COMPLETED)
- **Deliverables:**
  - **Cross-Platform Dual Client Support:**
    - Web client: In-memory access token + `httpOnly` secure refresh cookie (zero `localStorage` storage to eliminate XSS token theft).
    - Mobile client (`X-Client: mobile`): Bearer access token + response-body refresh token for secure device keychain / Keystore storage.
  - **Prisma Schema & Neon PostgreSQL Models:**
    - `Session` model with family tracking (`familyId`), device tagging (`WEB` | `MOBILE`), device labels, IP anonymization, and rotation generation counters.
    - `OAuthAccount`, `EmailVerificationToken`, `PasswordResetToken`, and `AuditLog` models.
  - **Backend Security & Token Rotation Engine:**
    - Argon2id password hashing with anti-enumeration responses on register/login/recovery.
    - 256-bit opaque refresh tokens hashed with SHA-256 in database.
    - Family-based token reuse detection: replaying a revoked/rotated token immediately revokes the entire token family.
    - IP hashing with static salt for GDPR/privacy compliance.
  - **Password Recovery & Verification (AR-4, AR-5):**
    - Single-use hashed reset tokens delivered via URL fragment (`#token=...`) to avoid Referer header leakage.
    - Password reset immediately invalidates all active user sessions across all devices (AR-5.4).
    - Email verification service with Resend / Brevo support and dev console fallback.
  - **Sandbox / Demo Session Mode (AR-6):**
    - Instant 24-hour isolated demo session (`POST /api/auth/demo`) for friction-free product exploration without account creation.
  - **Google OAuth Integration (AR-3):**
    - Unified `POST /api/auth/oauth/google` endpoint verifying Google ID tokens with client ID whitelisting.
    - Verified-email-only auto-linking rule (AR-3.3) to prevent account hijacking.
    - Unlinking safety guard (AR-3.5) preventing removal of the only login method.
    - Frontend `GoogleSignInButton` with Google Identity Services and graceful unconfigured fallback.
  - **Active Devices & Session Management (AR-2.8):**
    - `GET /api/auth/sessions`, `DELETE /api/auth/sessions/:id`, and `POST /api/auth/logout-all`.
    - Modern `ActiveSessionsModal` UI displaying device type, browser/OS label, last active time, and revoke controls.
  - **Unit & Integration Test Coverage:**
    - 39 automated tests covering crypto utils, session rotation, reuse detection, password recovery, anti-enumeration, and OAuth flows.

### Phase 3: Food Database, Custom Meals & Meal Logging Engine
- **Deliverables:**
  - High-performance food search with PostgreSQL trigram index ($<500\text{ ms}$).
  - Dynamic meal sections (Breakfast, Lunch, Snacks, Dinner + custom sections).
  - Meal logging APIs (`POST /meal-logs/:date/items`, `PATCH`, `DELETE`).
  - Custom meal/recipe builder (`POST /recipes`) with automated per-serving nutrient calculation.
  - Optimistic UI updates on client using TanStack Query.

### Phase 4: Modern Nutrition Dashboard (Frontend Focus)
- **Deliverables:**
  - **Calorie Source Bar:** Segmented bar togglable by meal or macro with hover tooltips.
  - **Target Circle:** SVG circular progress ring displaying consumed vs. target, remaining kcal, and over-limit warning state.
  - **Macro Line:** Horizontal indicators showing carbs, protein, and fat with micro progress bars.
  - **Selected Nutrients Row:** Horizontally scrollable row with drag-and-drop reordering and multi-select modal.
  - **Weekly Timeline:** 7-day calendar navigation, daily completion summary, and week-over-week trends.

### Phase 5: Workout Planner & Exercise Form Guidance (Per SRS_WORKOUT_PLANNER.md)
- **Deliverables:**
  - **Hierarchical Exercise Library:** Two-tier model (`BodyPart` $\rightarrow$ `SubPart` $\rightarrow$ `Exercise`) across `GYM`, `CALISTHENICS`, `YOGA`, `CARDIO`, `MOBILITY`.
  - **Deterministic ACSM Generator:** Pure server-side engine matching goal, frequency ($2-6\text{ days}$), level, and equipment; strict contraindication filtering.
  - **Exercise Guide & Anatomy Drawer:** Numbered steps, breathing, common mistakes, looping media, and interactive SVG Muscle Anatomy Map (primary agonist in emerald, synergists in cyan).
  - **Active Session Logger & Tools:** Real-time set tracker, Web Audio rest timer synthesizer chime, and Barbell Plate Calculator drawer.
  - **Scientific Overload & Energy Engine:**
    - **NSCA Double-Progression Protocol:** Auto-suggests $+2.5\%-5\%$ load ($+1-2.5\text{ kg}$) when target rep ceiling is achieved across all working sets at $\text{RPE} \le 8$.
    - **Ainsworth 2024 Net MET Calorie Calculation:**
      $$\text{Net Calories (kcal)} = (\text{MET} - 1.0) \times \text{Weight (kg)} \times \left(\frac{\text{Duration (min)}}{60}\right)$$
  - **Progress Analytics:** Epley estimated 1RM curves, Calisthenics Skill Tree, weekly adherence ring, and Weekly Muscle Balance volume heatmap.

### Phase 6: AI-Powered Features (AI Developer Specialization)
- **Deliverables:**
  - **Natural Language Fast-Log:** Parse freeform text ("2 boiled eggs and 1 slice toast") into structured catalog food items via LLM structured outputs.
  - **Computer Vision Food Recognition:** Multimodal image analysis to detect plate items, portion sizes, and macro breakdowns.
  - **Nutrient Gap Advisor:** Analyzes trailing 7-day intake against RDA standards and recommends specific foods/supplements based on user diet preferences.
  - **Adaptive AI Coach:** Adjusts workout volume or suggests active recovery/swaps based on fatigue and performance history.

### Phase 7: Admin Panel, Reference Data Verification & Audit Logs
- **Deliverables:**
  - Admin management for foods, supplements, exercises, and workout templates.
  - Bulk import pipeline for CSV/JSON reference data with mandatory citations (`source`, `sourceUrl`).
  - Audit logging of reference data modifications.

### Phase 8: Quality Assurance, Security Hardening & Deployment
- **Deliverables:**
  - Security hardening: Helmet headers, CORS policies, rate limiting, and onboarding medical disclaimer (NFR-10).
  - Comprehensive unit test coverage ($>70\%$) on BMR, TDEE, macro split, and MET calculations.
  - End-to-end integration and user journey tests.
  - Production deployment: Vercel (Frontend), Render/Railway (Backend), Neon (Database).

---

## 4. Setup & Operational Commands Quick Reference

### Prerequisites
- Node.js LTS (v20+ or v22+)
- Neon PostgreSQL Account & Connection URL

### Key Project Commands
```bash
# Install dependencies across all workspaces
npm run install:all

# Run both client and server in development mode
npm run dev

# Run only client
npm run dev:client

# Run only server
npm run dev:server

# Prisma migrations and seeding
npm run prisma:migrate
npm run prisma:seed

# Run automated tests
npm run test
```

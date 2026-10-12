# NutriFit — Nutrition & Workout Tracking Platform

**NutriFit** is a full-stack, science-grounded nutrition and athletic workout web application designed to track daily caloric budgets, macronutrients, and micronutrient targets (DRI / ICMR-NIN standards), and provide evidence-based workout routines with biomechanical guidance.

---

## 📑 Core Documentation References

- **[Master Implementation Plan](file:///d:/Projects/Nutrifit/PROJECT_IMPLEMENTATION_PLAN.md)**: Full 9-phase development blueprint and technical architecture.
- **[UI/UX Design Specification](file:///d:/Projects/Nutrifit/UI_UX_DESIGN_SPEC.md)**: Design system tokens, anti-AI design rules, and mobile/desktop ergonomics.
- **[Software Requirements Specification (SRS)](file:///d:/Projects/Nutrifit/SRS%20%E2%80%93%20NutriFit%20Nutrition%20&%20Workout%20Tracker.md)**: IEEE 830 / ISO 29148 functional and non-functional specifications.

---

## 🛠️ Tech Stack

- **Frontend (`client/`)**: React 19, TypeScript, Vite, Tailwind CSS, TanStack Query v5, Zustand, Lucide Icons.
- **Backend (`server/`)**: Node.js, Express, TypeScript, Prisma ORM, Zod, Argon2, Helmet, Rate Limiter.
- **Database**: PostgreSQL (Neon Serverless with PgBouncer connection pooling).
- **Testing**: Vitest, React Testing Library, Supertest.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js**: v20+ or v22+ LTS installed.  
  *(Note: Node.js v22.14.0 is installed in `%LOCALAPPDATA%\Programs\nodejs`).*
- Ensure Node.js and npm are in your PATH. If you opened a new terminal, you can verify via:
  ```powershell
  node -v
  npm -v
  ```

---

### 2. Running the Client (Frontend)

To run the interactive React dashboard:

```powershell
# Navigate to the client directory
cd d:\Projects\Nutrifit\client

# (Optional: only needed if installing newly added dependencies)
npm install

# Start Vite development server
npm run dev
```

Once started, open your browser and navigate to:
👉 **`http://localhost:5173`**

To test a production build of the frontend:
```powershell
npm run build
npm run preview
```

---

### 3. Running the Server (Backend REST API)

To run the Express API server:

```powershell
# Open a new terminal and navigate to server directory
cd d:\Projects\Nutrifit\server

# (Optional: only needed if installing newly added dependencies)
npm install

# Start development server with live reload (tsx)
npm run dev
```

Once running, the backend will be available at:
👉 **`http://localhost:5000`**

Health check endpoint:
👉 **`http://localhost:5000/api/health`**

---

### 4. Running the Complete Monorepo from Root

You can orchestrate client and server concurrently from the workspace root:

```powershell
cd d:\Projects\Nutrifit

# Run frontend only
npm run dev:client

# Run backend only
npm run dev:server

# Build both applications
npm run build
```

---

### 5. Running Automated Unit Tests

NutriFit includes automated unit tests validating scientific formulas (Mifflin–St Jeor BMR, TDEE, AMDR macro distributions, and caloric safety floors):

```powershell
cd d:\Projects\Nutrifit\server
npm test
```

---

### 6. Database Configuration (Prisma & Neon PostgreSQL)

1. Copy the environment template:
   ```powershell
   cd d:\Projects\Nutrifit\server
   cp .env.example .env
   ```
2. Open `.env` and configure your Neon connection strings:
   - `DATABASE_URL`: Pooled connection with PgBouncer (for API queries).
   - `DIRECT_URL`: Direct PostgreSQL connection (for Prisma migrations).
3. Generate Prisma client & run database migrations:
   ```powershell
   npm run prisma:generate
   npm run prisma:migrate
   ```
4. Seed verified RDA reference benchmarks and starter foods:
   ```powershell
   npm run prisma:seed
   ```
5. Inspect the database in a visual UI:
   ```powershell
   npm run prisma:studio
   ```

---

## 📂 Project Architecture

```
d:/Projects/Nutrifit/
├── client/                     # Frontend Application (React 19 + Vite + Tailwind)
│   ├── src/
│   │   ├── components/         # Ring, Calorie Bar, Meal Diary, Exercise Guides
│   │   ├── hooks/              # Custom hooks & React Query mutations
│   │   ├── store/              # Zustand state stores
│   │   ├── services/           # REST API client
│   │   ├── App.tsx             # Master Dashboard Layout
│   │   └── index.css           # Design tokens & theme variables
│   ├── package.json
│   └── vite.config.ts
│
├── server/                     # Backend Application (Node.js + Express + Prisma)
│   ├── prisma/
│   │   ├── schema.prisma       # Full PostgreSQL database models
│   │   └── seed.ts             # Authoritative RDA benchmarks & food seed
│   ├── src/
│   │   ├── config/             # Environment & Prisma client with Neon retry
│   │   ├── utils/
│   │   │   ├── bmrCalculator.ts # Mifflin-St Jeor & TDEE engine
│   │   │   └── metCalculator.ts # MET exercise burn formula
│   │   └── server.ts           # Express entry point
│   ├── tests/                  # Vitest unit & integration tests
│   ├── package.json
│   └── .env.example
│
├── README.md                   # You are here
├── PROJECT_IMPLEMENTATION_PLAN.md # Master Phase-by-Phase Roadmap
└── UI_UX_DESIGN_SPEC.md        # UI/UX Design System Specification
```

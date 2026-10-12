# Software Requirements Specification (SRS) — Workout Planner Module

## NutriFit | Version 1.2 | IEEE 830 / ISO 29148 Standard
**Companion to:** [SRS – NutriFit Nutrition & Workout Tracker.md](file:///d:/Projects/Nutrifit/SRS%20%E2%80%93%20NutriFit%20Nutrition%20&%20Workout%20Tracker.md) (v1.1)  
**Shared Stack:** React 19 + TypeScript, Vite, Node.js/Express (TS), Prisma ORM, PostgreSQL on Neon  
**Scientific Standards:** ACSM 11th Ed., NSCA 4th Ed., Ainsworth 2024 Compendium of Physical Activities, WHO 2020 Guidelines, Gabbett ACWR (2016), Foster sRPE, ExRx Kinesiology Taxonomy, B.K.S. Iyengar *Light on Yoga*.

---

## 1. Introduction

### 1.1 Purpose
Specifies the complete, evidence-based requirements for the **NutriFit Workout Planner Module**: an exercise library with multi-tiered kinesiology taxonomy, deterministic goal-based weekly plan generation, exercise form guides with rich media, interactive muscle anatomy mapping, live session logging with progressive overload and autoregulation algorithms, barbell plate mechanics, warm-up ramp calculations, and bidirectional integration with the nutrition energy expenditure budget.

### 1.2 Scope
- **In-Scope:**
  - Three-tier hierarchical muscle taxonomy with **CORE (23)**, **VIEW (18)**, and **SUPPORT (23)** sub-groups and typed relations (`PART_OF`, `TRAINED_WITH`, `STABILIZES`).
  - Disciplines: `GYM`, `CALISTHENICS`, `YOGA`, `CARDIO`, `MOBILITY`.
  - Calisthenics progression chains (easy $\rightarrow$ hard) and Yoga sequences (timed flows, breath cues).
  - Deterministic ACSM-based workout generator with contraindication exclusions, equipment filtering, and adaptive deload triggers.
  - Interactive exercise guide pages with verified kinesiology cues, regional emphasis rules, common mistakes, regressions, and media.
  - Interactive SVG Human Anatomy Map (anterior & posterior) displaying primary targets, synergists, and weekly volume heatmaps.
  - Live session tracker with Web Audio rest timer, Haptic vibration, Barbell Plate Calculator, 4-tier NSCA Warm-up Ramp Engine, and Double-Progression overload suggestions.
  - Workload Autoregulation via Session RPE ($s\text{RPE}$) and Acute:Chronic Workload Ratio (ACWR) safety alerts.
  - Dynamic Muscle Recovery Readiness Decay Model tracking hours since last trained.
  - Net MET energy expenditure calculations linked directly to the nutrition module without double counting.
  - Superset, Tri-set, and AMRAP circuit grouping with interleaved rest timers.
  - Admin and content review workflow (`DRAFT` $\rightarrow$ `IN_REVIEW` $\rightarrow$ `REVIEWED` $\rightarrow$ `PUBLISHED`).
- **Out-of-Scope (v1):**
  - Camera-based AI computer-vision live form tracking.
  - Real-time peer-to-peer live coaching / social feed.
  - Wearable direct Bluetooth / ANT+ protocol sync (planned for v1.3).

### 1.3 Definitions & Mathematical Formulations

| Term / Variable | Definition & Verified Scientific Formulation |
|---|---|
| **Discipline** | `GYM`, `CALISTHENICS`, `YOGA`, `CARDIO`, `MOBILITY` |
| **SubPartStatus** | • **CORE (23):** Major muscle or distinct anatomical head (e.g., Clavicular Chest, Latissimus Dorsi).<br>• **VIEW (18):** Regional emphasis filter (`PART_OF` Core parent; e.g. Upper Abs $\rightarrow$ Rectus Abdominis).<br>• **SUPPORT (23):** Synergist/stabilizer trained indirectly (e.g. Serratus Anterior, Brachialis). |
| **Progression Group** | Ordered chain of bodyweight exercises (e.g., Wall Push-up $\rightarrow$ Incline $\rightarrow$ Push-up $\rightarrow$ Diamond $\rightarrow$ Archer $\rightarrow$ One-Arm). |
| **Sequence** | Ordered list of poses/drills with hold seconds or breath counts (e.g., 15-min Morning Vinyasa Flow). |
| **Net MET Energy (kcal)** | **Net Calorie Expenditure Formula (Ainsworth 2024 Compendium):**<br>$$\text{Net Calories (kcal)} = (\text{MET} - 1.0) \times \text{Weight (kg)} \times \left(\frac{\text{Duration (min)}}{60}\right)$$<br>*(Subtracting 1.0 MET baseline prevents double-counting BMR already budgeted in nutrition targets).* |
| **Estimated 1RM** | **Epley Formula (NSCA validated for $\text{reps} \le 10$):**<br>$$\text{1RM} = \text{Weight} \times \left(1 + \frac{\text{Reps}}{30}\right)$$ |
| **Double-Progression** | Hypertrophy overload rule: achieve top of rep bracket across all target sets at $\text{RPE} \le 8 \rightarrow$ increase load by $2.5\%-5\%$ (or $+1-2.5\text{ kg}$) next session and reset to bracket floor. |
| **Session RPE ($s\text{RPE}$)** | **Foster's Internal Training Load:**<br>$$s\text{RPE} = \text{Session RPE (1-10)} \times \text{Duration (minutes)}$$ |
| **ACWR (Workload Ratio)** | **Gabbett's Acute:Chronic Workload Ratio:**<br>$$\text{ACWR} = \frac{\text{Acute Load (Last 7 Days } s\text{RPE)}}{\text{Chronic Load (28-Day Rolling Average Weekly } s\text{RPE)}}$$<br>• Sweet Spot: $0.8 \le \text{ACWR} \le 1.3$<br>• Injury Risk Zone: $\text{ACWR} > 1.5 \rightarrow$ triggers proactive deload recommendations. |
| **RPE** | Rate of Perceived Exertion ($1.0 - 10.0$ scale, Borg/RIR equivalent). |
| **Contraindication Tag** | Medical or anatomical condition tag (e.g., `SHOULDER_IMPINGEMENT`, `LOWER_BACK_HERNIATION`, `PREGNANCY`, `HYPERTENSION`) triggering automatic exercise exclusion or replacement. |

### 1.4 Verified References
1. **ACSM (American College of Sports Medicine):** *Guidelines for Exercise Testing and Prescription* (11th Edition, 2021) — Weekly set volume per muscle group, frequency, and 48-hour recovery rules.
2. **NSCA (National Strength and Conditioning Association):** *Essentials of Strength Training and Conditioning* (4th Edition) — Goal-specific rep, load, and rest interval standards.
3. **Ainsworth BE et al.:** *2024 Compendium of Physical Activities* — Standardized MET coefficients for resistance, bodyweight, cardio, and yoga disciplines.
4. **Gabbett TJ (2016):** *The training-injury prevention paradox: should athletes be training smarter and harder?* — Acute:Chronic Workload Ratio (ACWR) safety boundaries.
5. **Foster C et al. (2001):** *A new approach to monitoring exercise training* — Session RPE internal workload quantification.
6. **B.K.S. Iyengar:** *Light on Yoga* (HarperCollins) — Sanskrit nomenclature, alignment cues, anatomical focus, and breath cycles.
7. **WHO (World Health Organization):** *2020 Guidelines on Physical Activity and Sedentary Behaviour* — $\ge 150-300\text{ min}$ moderate or $\ge 75-150\text{ min}$ vigorous aerobic activity/week $+ \ge 2$ days muscle-strengthening.
8. **The 10% Rule (Cardiovascular Progression):** Carlsson et al., *Journal of Science and Medicine in Sport* — Limiting weekly distance/time increases to $\le 10\%$ to minimize musculoskeletal injury risk.

---

## 2. Overall Description

### 2.1 User Personas & Roles
- **Registered User:** Customizes preferences, receives ACSM-compliant plans, logs active sessions with rest timers, views strength trends, muscle volume heatmaps, and recovery readiness.
- **Reviewer / Trainer:** Reviews draft exercise entries, verifies form instructions, regional emphasis claims, and contraindication safety tags, signs off on publication.
- **Admin:** Manages master exercise library, progression groups, sequences, templates, and bulk imports.

### 2.2 Constraints & Scientific Assumptions
- Informational guidance only; medical disclaimer presented at onboarding.
- All media hosted on CDN (Cloudinary / Supabase Storage / S3); only URLs and metadata stored in DB.
- Third-party media must carry verified licensing (`CC-BY-4.0`, `Public Domain`, or proprietary) with required author attribution.
- Energy expenditure must follow the **Net MET** standard to preserve exact caloric deficits and surpluses calculated in the nutrition module.
- Regional claims must use "emphasizes", never "isolates" (e.g. Upper Chest, Lower Abs, Teardrop Quad), adhering to EMG evidence.

---

## 3. Functional Requirements

### 3.1 Exercise Library & Taxonomy
| ID | Requirement |
|---|---|
| **WR-1.1** | Exercise taxonomy is strictly organized hierarchically: **Body Part $\rightarrow$ Sub-Group $\rightarrow$ Exercise** (e.g., Shoulders $\rightarrow$ Lateral Deltoid $\rightarrow$ Dumbbell Lateral Raise). |
| **WR-1.2** | The taxonomy has **13 body parts and 64 sub-groups** (Appendix A): Chest, Shoulders, Triceps, Back, Biceps, Forearms, Core, Quadriceps, Hamstrings, Glutes, Hips, Calves/Lower Leg, Neck (Opt-in Module). Full-body, cardio, mobility/yoga, and calisthenics skills are movement patterns or disciplines, not body parts. |
| **WR-1.2a** | Every sub-group has a **status**: **CORE** (major muscle/head; 23 total), **VIEW** (regional fiber emphasis; 18 total), or **SUPPORT** (synergist/stabilizer; 23 total). |
| **WR-1.2b** | Default UI shows CORE only. A "Detailed View" toggle adds VIEW sub-groups; an "Advanced / Rehab" toggle adds SUPPORT sub-groups. The Neck section is an opt-in module (all SUPPORT). |
| **WR-1.2c** | Sub-groups are linked by typed relations: `PART_OF` (VIEW $\rightarrow$ CORE parent), `TRAINED_WITH` (shared synergists, e.g., Upper Chest $\leftrightarrow$ Front Delt), `STABILIZES` (SUPPORT $\rightarrow$ primary mover, e.g. Serratus Anterior $\rightarrow$ Scapular Pressing). |
| **WR-1.3** | Each exercise stores: `name`, `aliases` (array), `discipline`, `pattern`, `mechanic` (Compound/Isolation), `equipment` (array), `level`, `met`, `contraindications` (array), media links, and form guide. Muscles are linked many-to-many with a role of `PRIMARY`, `SECONDARY`, or `STABILIZER`. |
| **WR-1.3a** | Tagging rule: `PRIMARY` must be a CORE sub-group. A VIEW tag is applied only when the movement shifts emphasis (e.g., Incline Press $\rightarrow$ Upper Chest). SUPPORT sub-groups are tagged as `SECONDARY` or `STABILIZER` unless targeted by a direct corrective drill (e.g. Push-up Plus $\rightarrow$ Serratus Anterior). |
| **WR-1.4** | **Calisthenics:** Linked to `ProgressionGroup` with integer `progressionLevel`. The system dynamically steps users up or down the progression chain based on performance. |
| **WR-1.5** | **Yoga Poses:** Stores English name, Sanskrit name, category (Standing, Forward Fold, Backbend, Twist, Hip Opener, Balance, Inversion, Restorative), hold seconds, and breathing cue. |
| **WR-1.6** | **Sequences:** Structured flows (Warm-up, Yoga Vinyasa, Mobility, Cool-down) consisting of ordered `SequenceItem` records with target reps, hold seconds, or breath counts. |
| **WR-1.7** | High-performance search and filtering by body part, sub-part, discipline, equipment (including bodyweight/no-equipment), difficulty, and full-text alias search (e.g., "cable pulldown" matches "lat pulldown"). |
| **WR-1.8** | Every muscle sub-part must have at least one bodyweight or minimal-equipment exercise option available in the library. |
| **WR-1.9** | Initial seed catalog: $\approx 100$ high-priority reviewed exercises for launch ($\approx 65$ gym/cardio/mobility, $\approx 20$ calisthenics progressions, $\approx 15$ yoga poses & sequences). |
| **WR-1.10** | Filtering by a CORE sub-group automatically includes exercises tagged to its child VIEW regions. |

### 3.2 Exercise Guide Page & Interactive Anatomy
| ID | Requirement |
|---|---|
| **WR-2.1** | Each exercise guide displays: primary & secondary targets highlighted on an **Interactive SVG Muscle Map**, setup position, numbered execution steps, breathing pattern, common mistakes, safety tips, regressions (easier) and progressions (harder), and goal-based set/rep/rest recommendations. |
| **WR-2.2** | Media includes start/end position WebP images ($\sim 800\text{px}$) and $5-10\text{s}$ silent looping MP4/WebM ($720\text{p}, <2\text{MB}$ with poster), with optional YouTube tutorial embed fallback. |
| **WR-2.3** | Accessibility: all media has descriptive `altText`; written execution steps enable full workout execution without requiring video. |
| **WR-2.4** | Safety & Contraindications: Displays medical warnings (e.g., "Avoid with shoulder impingement; substitute with landmine press") and displays required prerequisite regressions for advanced calisthenics skills. |
| **WR-2.5** | Unreviewed guides (`DRAFT`, `IN_REVIEW`) are restricted to admin/reviewer roles; only `REVIEWED` / `PUBLISHED` guides are visible to standard users. |
| **WR-2.6** | Users can favorite exercises and save private personal notes (e.g., "Seat height notch 4 on cable machine"). |
| **WR-2.7** | Regional claims strictly state "emphasizes", never "isolates", acknowledging EMG scientific consensus. |

### 3.3 Goals, Preferences & Eligibility Gating
| ID | Requirement |
|---|---|
| **WR-3.1** | Goal selection aligns with nutrition module: `FAT_LOSS`, `MUSCLE_GROWTH`, `LEAN_MUSCLE`, `BULK`, `MAINTAIN`, plus optional fitness priorities (`STRENGTH`, `ENDURANCE`, `FLEXIBILITY`). |
| **WR-3.2** | User preferences capture: selected disciplines, experience level, days per week ($2-6$), available session duration ($15-90\text{ min}$), available equipment checklist, and injuries/limitations. |
| **WR-3.3** | **Health & Medical Eligibility Gating:** Flags for under-18, pregnancy, hypertension, cardiovascular conditions, or joint injuries automatically enforce conservative programming (prohibits maximal lifts, heavy overhead loads, and advanced inversions) and present an onboarding medical disclaimer. |
| **WR-3.4** | Contraindication engine matches user injury flags against exercise `contraindications` tags and automatically excludes or substitutes affected exercises. |

### 3.4 Plan Generation Engine (ACSM & NSCA Compliant)
| ID | Requirement |
|---|---|
| **WR-4.1** | Deterministic rule engine selects an optimal template based on goal, discipline, level, and frequency, then populates slots matching sub-parts, equipment availability, and injury filters. |
| **WR-4.2** | **Split Rules (ACSM):**<br>• $2-3\text{ Days/wk} \rightarrow$ Full-Body (A/B alternating)<br>• $4\text{ Days/wk} \rightarrow$ Upper / Lower Split<br>• $5-6\text{ Days/wk} \rightarrow$ Push / Pull / Legs (PPL) or Body-Part Split.<br>Each major muscle group is targeted $\ge 2\times/\text{week}$ with $\ge 48\text{ hours}$ recovery between identical muscle sessions. |
| **WR-4.3** | **Weekly Set Volume Defaults (Schoenfeld / ACSM):**<br>• Beginner: $8-10$ hard sets / muscle / week.<br>• Intermediate: $10-14$ hard sets / muscle / week.<br>• Advanced: $12-18$ hard sets / muscle / week.<br>• Rest: $2-3\text{ min}$ on compound lifts, $60-90\text{ s}$ on isolation.<br>**Volume Accounting:** Sets are credited to CORE parents. SUPPORT muscles receive fractional indirect volume credit from multi-joint compound movements. |
| **WR-4.4** | **Goal-Specific Parameters (NSCA):**<br>• Strength: $1-6$ reps, $\ge 85\%$ 1RM, $2-3\text{ min}$ rest.<br>• Muscle Growth / Hypertrophy: $6-12$ reps, $67-85\%$ 1RM, $60-90\text{ s}$ rest.<br>• Fat Loss / Endurance: $12-20$ reps, $30-60\text{ s}$ rest $+$ daily step targets & optional LISS/HIIT. |
| **WR-4.5** | **Cardiovascular Progression (The 10% Rule):** Running plans (Walk-to-Run, 5k, 10k) restrict weekly volume/distance increases to $\le 10\%$. Walking plans set progressive daily step targets. |
| **WR-4.6** | **Calisthenics Assessment & Progression:** Starting level determined via initial baseline assessment (Push-ups, Bodyweight Rows, Squats, Plank Hold). Advance to next progression stage when user hits target rep ceiling for 2 consecutive sessions. |
| **WR-4.7** | **Yoga & Mobility Plans:** Assigns targeted sequences ($10-60\text{ min}$, $2-7\text{ days/wk}$) as primary sessions or integrated warm-up / cool-down / active-recovery modules. |
| **WR-4.8** | Mandatory inclusion of at least 1 full rest or active-recovery day per week. |
| **WR-4.9** | Displays total weekly training commitment (hours) and weekly estimated Net MET calories burned. |
| **WR-4.10** | Deterministic server-side generation: seeded with user ID + week seed for consistency; $100\%$ covered by automated unit tests. |
| **WR-4.11** | **Adaptive Deloading:** Automatically suggests a lower-volume deload week ($-40-50\%$ set volume) every $4-6\text{ weeks}$ of progressive training. |
| **WR-4.12** | **ACWR Workload Safety & Injury Prevention (Gabbett 2016):** Monitors the rolling 7-day acute workload against 28-day chronic workload using Session RPE ($s\text{RPE}$). If $\text{ACWR} > 1.5$, automatically displays an overtraining alert and recommends an active deload/recovery session. |

### 3.5 Plan Management & Customization
| ID | Requirement |
|---|---|
| **WR-5.1** | 7-day weekly interactive calendar view; clicking a session opens the exercise list with prescribed sets, reps, rest periods, and quick guide links. |
| **WR-5.2** | **Exercise Swap:** Modal allows one-click replacement of any exercise with alternative options hitting the exact same muscle sub-part while respecting equipment and contraindication constraints. |
| **WR-5.3** | Full customization: add, delete, and reorder exercises; modify sets/reps/rest; add custom training days (e.g. Arms & Shoulders, Sunday Yoga); drag-and-drop sessions across days of the week. |
| **WR-5.4** | Custom exercise creation (private to user) and saving customized plans as personal reusable templates. |
| **WR-5.5** | Plan regeneration with user confirmation when goals, equipment, or availability change; prior plans archived in history. |
| **WR-5.6** | Manual Plan Builder mode: allows users to build a custom schedule from scratch using library items. |
| **WR-5.7** | **Superset & Conditioning Circuit Grouping:** Allows pairing exercises into Antagonist Supersets, Tri-sets, Drop-sets, or AMRAP circuits with shared identifiers (`groupId`) and alternating rest timers. |

### 3.6 Workout Session & Active Logging
| ID | Requirement |
|---|---|
| **WR-6.1** | **Active Session Mode:** Step-by-step exercise cards, real-time set logger, rest countdown timer, plate calculator, and inline form guide. |
| **WR-6.2** | Log data fields per set: completed reps, weight (kg/lbs), optional RPE ($1-10$), and notes. Cardio fields: duration, distance (km/mi), pace, optional heart rate. Yoga: duration and sequence completion check. |
| **WR-6.3** | Previous session performance displayed beside each exercise as target guidance (e.g., "Previous: 60 kg × 10 reps @ RPE 8"). |
| **WR-6.4** | **Double-Progression Overload Suggestions:** When user reaches target rep ceiling across all working sets with $\text{RPE} \le 8$, the system suggests $+2.5-5\%$ ($+1-2.5\text{ kg}$) weight increase next session. |
| **WR-6.5** | **Session Summary Modal:** Total workout duration, total volume load ($\sum \text{weight} \times \text{reps}$), personal records achieved, and Net MET calories burned. |
| **WR-6.6** | Flexible logging: mark sessions Completed, Skipped, or Partial; log spontaneous unplanned workouts. |
| **WR-6.7** | **Offline-First Resilience & Storage:** Active session state persists in local storage and IndexedDB with automatic queue reconciliation to prevent data loss in gym basements with poor connectivity. |
| **WR-6.8** | **Interactive Barbell Plate & Warm-up Calculator:** Computes exact plate breakdown for Olympic (20 kg / 45 lb), Women's (15 kg / 35 lb), and EZ-Curl bars. Generates optional 4-tier NSCA warm-up ramps (0%, 50%, 70%, 85% of working load) tagged as non-volume warm-up sets. |
| **WR-6.9** | **Web Audio Synth & Haptic Alerts:** Plays non-blocking synth audio tones (3-2-1 pings and completion chime) and triggers device vibration (`navigator.vibrate`) when rest timers expire. |

### 3.7 Progress Analytics & Visualizations
| ID | Requirement |
|---|---|
| **WR-7.1** | Adherence ring widget showing planned vs. completed workouts across weekly and monthly timeframes. |
| **WR-7.2** | Personal Records (PR) tracker: Heaviest Weight, Best Reps at Weight, Longest Timed Hold, Fastest Cardio Pace. |
| **WR-7.3** | 1RM strength progression trend charts (Recharts) using the Epley formula for compound lifts. |
| **WR-7.4** | Calisthenics Skill Tree visualizing current unlocked level within each progression group. |
| **WR-7.5** | Consistency streak counters and weekly workout completion badges. |
| **WR-7.6** | **Weekly Muscle Balance Heatmap:** Highlights under-trained ($<8\text{ sets}$), optimal ($10-18\text{ sets}$), and over-reached ($>20\text{ sets}$) muscle sub-parts. |
| **WR-7.7** | **Muscle Recovery Freshness Decay Model:** Computes recovery readiness (0–100%) based on hours elapsed since last stimulus (36–48h small muscles, 72h large compounds) and displays synergist recovery warnings on split planners. |

### 3.8 Integration with Nutrition Module
| ID | Requirement |
|---|---|
| **WR-8.1** | Planned weekly workout schedule provides baseline activity energy to the Master TDEE calculator. |
| **WR-8.2** | When daily workout logging is enabled, completed session Net MET calories dynamically update that day's active calorie target, overriding scheduled estimates to prevent double counting. |
| **WR-8.3** | Plan updates with significant volume changes prompt the user to review their daily nutrition and macro targets. |
| **WR-8.4** | Daily nutrition dashboard timeline displays completed workout markers and calorie burn badges. |

### 3.9 Admin & Content Review Workflow
| ID | Requirement |
|---|---|
| **WR-9.1** | Role-protected admin CRUD for exercises, progression groups, sequences, templates, and contraindication tags. |
| **WR-9.2** | Media asset upload with required metadata: `source`, `license` (CC-BY, Public Domain), `attribution`, and `altText`. |
| **WR-9.3** | Review Workflow: `DRAFT` $\rightarrow$ `IN_REVIEW` $\rightarrow$ `REVIEWED` (certified trainer sign-off) $\rightarrow$ `PUBLISHED`. Modifications return guides to `IN_REVIEW`. |
| **WR-9.4** | Bulk JSON/CSV import with automated duplicate detection by primary name and alias strings. |
| **WR-9.5** | Immutable audit log of all reference and guide modifications. |

---

## 4. Data Model (Prisma Schema Specification)

```prisma
enum Discipline { 
  GYM 
  CALISTHENICS 
  YOGA 
  CARDIO 
  MOBILITY 
}

enum Level { 
  BEGINNER 
  INTERMEDIATE 
  ADVANCED 
}

enum ReviewStatus { 
  DRAFT 
  IN_REVIEW 
  REVIEWED 
  PUBLISHED 
}

enum SubPartStatus { 
  CORE 
  VIEW 
  SUPPORT 
}

enum RelationType { 
  PART_OF 
  TRAINED_WITH 
  STABILIZES 
}

enum MuscleRole { 
  PRIMARY 
  SECONDARY 
  STABILIZER 
}

model BodyPart {
  id        String    @id @default(uuid())
  name      String    @unique
  region    String?   // upper_push, upper_pull, core, lower, neck
  isModule  Boolean   @default(false) // e.g. neck = opt-in module
  subParts  SubPart[]
}

model SubPart {
  id             String            @id @default(uuid())
  bodyPartId     String
  bodyPart       BodyPart          @relation(fields: [bodyPartId], references: [id], onDelete: Cascade)
  name           String
  anatomicalName String
  aliases        String[]
  status         SubPartStatus     @default(CORE)
  parentId       String?
  parent         SubPart?          @relation("ViewOf", fields: [parentId], references: [id])
  views          SubPart[]         @relation("ViewOf")
  exercises      ExerciseMuscle[]
  relationsFrom  SubPartRelation[] @relation("RelFrom")
  relationsTo    SubPartRelation[] @relation("RelTo")

  @@unique([bodyPartId, name])
}

model SubPartRelation {
  fromId String
  toId   String
  type   RelationType
  from   SubPart      @relation("RelFrom", fields: [fromId], references: [id], onDelete: Cascade)
  to     SubPart      @relation("RelTo", fields: [toId], references: [id], onDelete: Cascade)

  @@id([fromId, toId, type])
}

model ExerciseMuscle {
  exerciseId String
  subPartId  String
  role       MuscleRole
  exercise   Exercise   @relation(fields: [exerciseId], references: [id], onDelete: Cascade)
  subPart    SubPart    @relation(fields: [subPartId], references: [id], onDelete: Cascade)

  @@id([exerciseId, subPartId])
  @@index([subPartId, role])
}

model Exercise {
  id                 String           @id @default(uuid())
  name               String
  aliases            String[]
  discipline         Discipline
  muscles            ExerciseMuscle[]
  pattern            String           // PUSH, PULL, SQUAT, HINGE, LUNGE, CARRY, CORE, CARDIO, MOBILITY
  mechanic           String?          // COMPOUND | ISOLATION
  equipment          String[]
  level              Level
  met                Float            @default(4.0)
  progressionGroupId String?
  progressionGroup   ProgressionGroup? @relation(fields: [progressionGroupId], references: [id])
  progressionLevel   Int?
  sanskritName       String?
  holdSeconds        Int?
  breathCue          String?
  setup              String?
  steps              String[]
  breathing          String?
  mistakes           String[]
  safetyTips         String[]
  regressionId       String?
  progressionId      String?
  contraindications  String[]
  status             ReviewStatus     @default(DRAFT)
  ownerId            String?          // null = global, else custom user exercise
  media              ExerciseMedia[]
  sessionItems       SessionItem[]

  @@index([name])
  @@index([discipline, level])
}

model ExerciseMedia {
  id          String   @id @default(uuid())
  exerciseId  String
  exercise    Exercise @relation(fields: [exerciseId], references: [id], onDelete: Cascade)
  type        String   // IMAGE | VIDEO | EMBED
  url         String
  posterUrl   String?
  altText     String
  source      String
  license     String
  attribution String?
}

model ProgressionGroup {
  id        String     @id @default(uuid())
  name      String     @unique
  exercises Exercise[]
}

model Sequence {
  id          String         @id @default(uuid())
  name        String
  goal        String
  level       Level
  durationMin Int
  items       SequenceItem[]
}

model SequenceItem {
  id          String   @id @default(uuid())
  sequenceId  String
  sequence    Sequence @relation(fields: [sequenceId], references: [id], onDelete: Cascade)
  exerciseId  String
  position    Int
  reps        Int?
  holdSeconds Int?
  breaths     Int?
}

model WorkoutPlan {
  id        String           @id @default(uuid())
  userId    String
  goal      String
  weekStart DateTime
  isManual  Boolean          @default(false)
  sessions  WorkoutSession[]

  @@index([userId, weekStart])
}

model WorkoutSession {
  id          String        @id @default(uuid())
  planId      String?
  plan        WorkoutPlan?  @relation(fields: [planId], references: [id], onDelete: Cascade)
  userId      String
  name        String
  date        DateTime      @db.Date
  status      String        // PLANNED | COMPLETED | PARTIAL | SKIPPED
  durationMin Int?
  caloriesEst Float?
  items       SessionItem[]

  @@index([userId, date])
}

model SessionItem {
  id         String         @id @default(uuid())
  sessionId  String
  session    WorkoutSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  exerciseId String
  exercise   Exercise       @relation(fields: [exerciseId], references: [id])
  position   Int
  groupId    String?        // Identifier for supersets & circuits
  groupType  String?        // STRAIGHT_SET | SUPERSET | TRISET | CIRCUIT | DROP_SET
  targetSets Int
  targetReps String         // "8-12", "5", "AMRAP"
  restSec    Int?
  logs       SetLog[]
}

model SetLog {
  id          String      @id @default(uuid())
  itemId      String
  sessionItem SessionItem @relation(fields: [itemId], references: [id], onDelete: Cascade)
  setNo       Int
  reps        Int?
  weightKg    Float?
  rpe         Float?
  isWarmup    Boolean     @default(false)
  durationSec Int?
  distanceM   Float?
  completed   Boolean     @default(true)
}

model PersonalRecord {
  id         String   @id @default(uuid())
  userId     String
  exerciseId String
  exercise   Exercise @relation(fields: [exerciseId], references: [id])
  type       String   // ESTIMATED_1RM, MAX_WEIGHT, MAX_REPS, LONGEST_HOLD
  value      Float
  date       DateTime

  @@index([userId, exerciseId])
}
```

---

## 5. Non-Functional Requirements

| ID | Category | Metric / Specification |
|---|---|---|
| **WNFR-1** | **Performance** | Exercise library search $<300\text{ ms}$ (P95) via indexed trigram search; plan generation $<800\text{ ms}$; guide page initial load $<1.5\text{ s}$ on 4G. |
| **WNFR-2** | **Media Optimization** | Responsive WebP images and looping WebM/MP4 videos ($<2\text{ MB}$) loaded with poster image first; total initial page payload $<3\text{ MB}$. |
| **WNFR-3** | **Accessibility** | WCAG 2.1 AA compliance, descriptive ARIA labels, alt text on all anatomy diagrams and media, full keyboard navigation support in active session mode. |
| **WNFR-4** | **Audio & Haptics** | Web Audio API synthesizer for rest timer chime and native `navigator.vibrate` haptic pulses upon timer expiration. |
| **WNFR-5** | **Security & Privacy** | JWT auth on all routes, RBAC for admin/trainer review endpoints, tenant data isolation (users access only their own plans and private logs). |
| **WNFR-6** | **Scientific Reliability** | Unit test suite covering $100\%$ of Epley 1RM, Net MET, volume allocation, split generation, and contraindication filtering algorithms. |
| **WNFR-7** | **Responsiveness** | Fluid UI across all screen viewports ($360\text{ px}$ mobile to $1920\text{ px}$ desktop). |

---

## 6. Appendix A — Muscle Taxonomy (Seed Catalog Architecture)

**Status Key:**
- **Core (C):** Major muscle or distinct anatomical head (23 total).
- **View (V):** Regional emphasis filter (`PART_OF` its core parent; 18 total).
- **Support (S):** Synergist or stabilizer trained indirectly (23 total).

| Body Part | Core (C) | Optional Views (V) | Optional Support (S) |
|---|---|---|---|
| **Chest** | • Upper Chest (Clavicular Head)<br>• Mid/Lower Chest (Sternal Head) | • Mid Chest<br>• Lower Chest | • Serratus Anterior<br>• Pectoralis Minor |
| **Shoulders** | • Anterior Deltoid (Front)<br>• Lateral Deltoid (Side)<br>• Posterior Deltoid (Rear) | — | • Rotator Cuff (Supraspinatus, Infraspinatus, Teres Minor, Subscapularis) |
| **Triceps** | • Long Head | • Lateral Head<br>• Medial Head | — |
| **Back** | • Latissimus Dorsi (Lats)<br>• Upper Trapezius<br>• Mid Back (Rhomboids & Mid Traps)<br>• Lower Back (Erector Spinae) | • Mid Traps<br>• Rhomboids<br>• Lower Traps | • Teres Major<br>• Levator Scapulae |
| **Biceps** | • Biceps Brachii | • Long Head<br>• Short Head | • Brachialis |
| **Forearms** | • Forearm Flexors<br>• Forearm Extensors | — | • Brachioradialis<br>• Pronators & Supinators |
| **Core** | • Rectus Abdominis<br>• Obliques (Internal/External) | • Upper Abs<br>• Lower Abs<br>• External Obliques<br>• Internal Obliques | • Transverse Abdominis (Deep Core)<br>• Quadratus Lumborum<br>• Multifidus |
| **Quadriceps** | • Rectus Femoris<br>• Vasti Group | • Vastus Lateralis<br>• Vastus Medialis (Teardrop)<br>• Vastus Intermedius | — |
| **Hamstrings** | • Hamstrings (Whole Group) | • Biceps Femoris<br>• Semitendinosus & Semimembranosus | — |
| **Glutes** | • Gluteus Maximus<br>• Gluteus Medius | — | • Gluteus Minimus |
| **Hips** | • Hip Adductors (Inner Thigh) | — | • Tensor Fasciae Latae (TFL)<br>• Iliopsoas<br>• Sartorius<br>• Deep Hip Rotators |
| **Calves / Lower Leg** | • Gastrocnemius<br>• Soleus | — | • Tibialis Anterior<br>• Peroneals<br>• Tibialis Posterior |
| **Neck (Opt-in Module)** | — | — | • Sternocleidomastoid<br>• Scalenes<br>• Neck Extensors<br>• Deep Neck Flexors |
| **Totals** | **23 Core** | **18 Views** | **23 Support** (64 Sub-groups total) |

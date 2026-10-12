# NutriFit — UI/UX Design System Specification

**Version:** 1.0  
**Design Philosophy:** *Athletic Editorial & Clinical Precision*  
**Audience:** Universal appeal (gender-neutral, empowering for both women and men, beginners to elite athletes).  
**Core Goal:** A bespoke, human-crafted aesthetic that feels like a precision instrument (inspired by Linear, MacroFactor, Apple Health, and WHOOP), completely free of generic AI-generated clichés.

---

## 1. What Makes Fitness Apps Feel "AI-Generated" (And How We Avoid It)

| AI-Generated / Generic Clichés to AVOID | NutriFit Human-Crafted Solution |
|---|---|
| **Excessive Purple/Neon-Cyan Glows & Blobs**: Muddy dark themes drenched in gratuitous neon gradients. | **Crisp Slate & Titanium Architecture**: Deep charcoal/slate surfaces (`#0D1117`, `#161B22`) with controlled, high-contrast semantic accents. |
| **Aggressive "Gym-Bro" or "Pastel Diet" Stereotypes**: Pitch black with aggressive blood-red, or washed-out pink florals. | **Universal Athletic Editorial**: Modern vitality palette — Emerald/Sage (recovery/protein), Warm Amber (energy/carbs), Violet/Amethyst (balance/fats), Cobalt (primary). Clean and empowering for everyone. |
| **Bloated Padding & Low Data Density**: Giant cards with 3 words taking up the whole screen. | **High Information Density with Breathing Room**: Compact, glanceable metrics inspired by sports science telemetry and high-end instruments. |
| **Generic Sparkle Icons Everywhere**: Slapping ✨ on every card to denote "smart" features. | **Subtle Contextual Intelligence**: Functional badges like *"14g to fiber goal"* or *"Optimal post-workout window"*, with clean icon glyphs (Lucide). |
| **Identical Floating Pill Cards**: Cookie-cutter rounded rectangles with blurred drop-shadows. | **Structured Grid Hierarchy**: Subtle 1px borders (`border-white/10`), structured section dividers, tactile inset segments. |
| **Jumping Numbers & Clunky Layout Shifts**: Layout twitching when values update. | **Monospaced Tabular Numerals**: Strict `font-variant-numeric: tabular-nums` and fixed-width metric boxes so counters animate smoothly without shifting layouts. |

---

## 2. Color System & Theme Tokens

The palette is engineered to be **gender-neutral**, energetic without being abrasive, and crystal-clear in daylight or low light.

### 2.1 Base Surfaces (Dark & Light)

```css
/* Dark Mode (Default) - "Obsidian & Slate" */
--bg-app:          #0A0E17;   /* Deep space background */
--bg-surface:      #111827;   /* Primary card and panel surface */
--bg-surface-elev: #1F2937;   /* Elevated hover states & modals */
--border-subtle:   #1E293B;   /* Crisp 1px structural borders */
--border-active:   #334155;   /* Active selection border */
--text-primary:    #F8FAFC;   /* Crisp white, high contrast (14:1) */
--text-secondary:  #94A3B8;   /* Muted slate for secondary labels */
--text-tertiary:   #64748B;   /* Subtle timestamp and unit text */

/* Light Mode - "Nordic Chalk & Titanium" */
--bg-app:          #F8FAFC;   /* Soft chalk background, no harsh glare */
--bg-surface:      #FFFFFF;   /* Pure white card surface */
--bg-surface-elev: #F1F5F9;   /* Hover & active states */
--border-subtle:   #E2E8F0;   /* Light gray borders */
--border-active:   #CBD5E1;
--text-primary:    #0F172A;   /* Deep obsidian text */
--text-secondary:  #475569;   /* Slate secondary */
--text-tertiary:   #94A3B8;
```

### 2.2 Semantic Nutrition & Athletic Accents

Each nutrient has a distinct, memorable color identity grounded in nature and sports biology:

| Metric | Color Name | Hex Code | Purpose & Symbolism |
|---|---|---|---|
| **Calories / Primary** | Electric Cobalt | `#3B82F6` | Master energy budget and brand actions |
| **Protein** | Forest Emerald | `#10B981` | Cellular repair, muscle synthesis, strength |
| **Carbohydrates** | Solar Amber | `#F59E0B` | Glycogen energy, performance fuel |
| **Fats** | Radiant Amethyst | `#8B5CF6` | Hormone health, sustained endurance |
| **Micronutrients / Water** | Arctic Cyan | `#06B6D4` | Hydration, vitamins, cellular immunity |
| **Warning / Calorie Floor** | Persimmon Rose | `#F43F5E` | Caloric safety floor alerts, over-limit indicators |
| **Success / Streak** | Mint Lime | `#22C55E` | Goals achieved, workouts logged |

---

## 3. Typography: Precision & Legibility

To eliminate the "cheap template" feeling, NutriFit pairs an athletic geometric sans-serif for UI labels with tabular monospace fonts for all numerical metrics:

1. **Primary Interface Font**: `Plus Jakarta Sans` or `Inter`
   - Weight spectrum: 400 (Body), 500 (Labels), 600 (Headings), 700 (Hero metrics).
   - Letter-spacing: `-0.02em` on headings for a tight, editorial look; `+0.01em` on small caps labels.
2. **Numbers & Telemetry**: `JetBrains Mono` or `Plus Jakarta Sans` with `tabular-nums`
   - Prevents number twitching during live counter animations.
   - Example: `1,840 / 2,250 kcal` aligns to a consistent baseline.

---

## 4. Responsive Ergonomics: Mobile vs. Desktop

NutriFit treats mobile and desktop as two distinct ergonomic experiences, not just a scaled-down grid.

```
MOBILE (< 768px): Thumb-Driven Performance       DESKTOP (≥ 1024px): Multi-Column Telemetry
┌─────────────────────────────────┐               ┌────────┬────────────────────┬──────────────┐
│ [Profile]     Oct 6     [Notif] │               │ Side-  │ Nutrition Center   │ Quick Stats  │
├─────────────────────────────────┤               │ bar    │ ┌────────────────┐ │ ┌──────────┐ │
│   Calorie Source Bar (compact)  │               │        │ │ Calorie Bar    │ │ │7-Day Trend│ │
├─────────────────────────────────┤               │ [Dash] │ ├────────────────┤ │ └──────────┘ │
│        Target Circle Ring       │               │ [Logs] │ │ Target Ring +  │ │ ┌──────────┐ │
│   Carbs | Protein | Fat Line    │               │ [Plans]│ │ Macro Line     │ │ │Micronut- │ │
├─────────────────────────────────┤               │ [Guide]│ ├────────────────┤ │ │rient Row │ │
│    Selected Micronutrients      │               │        │ │ Meals (Brk, Ln,│ │ └──────────┘ │
├─────────────────────────────────┤               │ [Gear] │ │ Din, Snk)      │ │ ┌──────────┐ │
│ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ │               │        │ │ + Fast Add     │ │ │AI Coach  │ │
│ │Brk  │ │Lunch│ │Din  │ │Snack│ │               │        │ └────────────────┘ │ └──────────┘ │
│ └─────┘ └─────┘ └─────┘ └─────┘ │               │        │                    │              │
├─────────────────────────────────┤               └────────┴────────────────────┴──────────────┘
│ [Home] [Log +] [Workouts] [Me]  │
└─────────────────────────────────┘
```

### 4.1 Mobile Ergonomics (Touch & Speed)
- **Bottom Navigation Bar**: Fixed bottom navigation with 4 primary destinations: `Today`, `Diary`, `+ Quick Log` (highlighted center action button), and `Workouts`.
- **Thumb-Zone Fast Action**: The center `+` button opens a smooth **Bottom Sheet** allowing instant access to:
  - Natural Language Voice/Text Log
  - Quick Food Search
  - Barcode / Photo Scan
- **Horizontal Swipe Timelines**: The 7-day weekly timeline supports fluid touch-swiping between days with tactile haptic feedback.
- **Collapsible Meal Cards**: Tapping meal sections expands/collapses logged foods to prevent endless vertical scrolling.

### 4.2 Desktop Ergonomics (Clarity & Productivity)
- **Collapsible Rail / Sidebar**: Left navigation (64px collapsed, 240px expanded) for effortless switching between Dashboard, Workout Planner, Recipe Builder, Analytics, and Settings.
- **3-Column Command Layout**:
  - **Left / Hero Column (35%)**: Large high-resolution SVG Target Ring, horizontal segmented calorie bar, and animated macro gauges.
  - **Center Column (45%)**: Complete chronological meal log, fast search bar, expandable food entries with grams/serving editors.
  - **Right Column (20%)**: Drag-and-drop micronutrient telemetry, weekly adherence trends, and AI context tips.
- **Keyboard Shortcuts**:
  - `Cmd/Ctrl + K`: Universal search (foods, exercises, recipes).
  - `N`: Quick log new food item.
  - `T`: Jump to Today's date.

---

## 5. Component-by-Component UX Blueprints

### 5.1 Calorie Source Bar (`CalorieSourceBar.tsx`)
- **Visual Design**: Sleek 14px segmented progress bar with rounded ends (`rounded-full`).
- **Interactive Modes**:
  - *By Meal*: Color-coded segments for Breakfast (Sunrise Gold), Lunch (Cobalt Blue), Dinner (Amethyst Purple), Snacks (Teal).
  - *By Macro*: Segmented by Protein (Emerald), Carbs (Amber), Fat (Rose).
- **Hover Micro-interaction**: Hovering over any segment highlights it, dims neighboring segments to 40% opacity, and displays a crisp floating pill: `Lunch: 680 kcal (32% of daily total)`.

### 5.2 Target Circle & Macro Line (`TargetRing.tsx` + `MacroLine.tsx`)
- **SVG Arc Ring**: 220px circular gauge with dynamic stroke-dashoffset animation.
- **Over-Limit Handling**: When calories exceed target, the ring transitions smoothly from Vibrant Cobalt to a warning highlight (Rose) with a subtle pulse, clearly stating `+140 kcal over target` without shaming the user.
- **Horizontal Macro Line**: Positioned directly below or beside the ring. Three horizontal capsules:
  - `Carbs: 180g / 240g` [mini 4px progress bar in amber]
  - `Protein: 142g / 160g` [mini 4px progress bar in emerald]
  - `Fat: 52g / 65g` [mini 4px progress bar in violet]

### 5.3 Selected Nutrients Row (`NutrientRow.tsx`)
- **Horizontal Pill Rail**: Compact cards (`h-14`, `min-w-[140px]`) displaying:
  - Nutrient name & daily target (e.g., `Fiber • 38g`)
  - Current intake & percentage progress ring (e.g., `26g • 68%`)
  - Source verification tooltip on hover (e.g., `Source: ICMR-NIN 2020 RDA`).
- **Drag-and-Drop**: Users can grab and reorder the pills horizontally. The custom order persists automatically in `UserNutrientSelection`.
- **Add Nutrient Pill**: A clean `+ Customize` button triggers a searchable multi-select modal with categorized chips (Vitamins, Minerals, Electrolytes).

### 5.4 Meal Logging Section (`MealSection.tsx`)
- **Header**: Meal title, total calories consumed in this meal, and percentage of target.
- **Item Row**:
  - Food name and brand/source badge (`USDA`, `IFCT`, `Custom`).
  - Serving selector (interactive quantity stepper + unit dropdown: `g`, `oz`, `cup`, `serving`).
  - Macro breakdown mini-chips (`P: 32g`, `C: 4g`, `F: 8g`).
  - Quick action swipe (on mobile: swipe left to delete or copy).
- **Add Meal Section**: A subtle dashed button `+ Add Custom Meal Window` (e.g., "Post-Workout", "Late Snack") lets users personalize their eating schedule.

### 5.5 Workout Planner & Exercise Guide (`ExerciseGuideDrawer.tsx`)
- **Anatomical Muscle Highlighting**: Clean vector silhouette showing primary and secondary target muscles in emerald/amber highlights.
- **Three-Tab Guide Layout**:
  1. **Execution**: 3-step numbered cues with crisp bold keywords (e.g., **1. Unrack & Brace**, **2. Controlled Descent**, **3. Drive Through Midfoot**).
  2. **Form Checks & Common Errors**: Dual-column checkmark/cross card:
     - ❌ *Flaring elbows past 75 degrees*
     - ✅ *Tuck elbows at 45 degrees to protect anterior deltoid*
  3. **Breathing & Tempo**: Inhale on eccentric (2s), pause (1s), exhale on concentric (1s).
- **Alternative Movement Swaps**: One-click "Swap Exercise" menu with biomechanically equivalent exercises (e.g., Barbell Bench Press $\rightarrow$ Dumbbell Flat Press / Weighted Dips).

---

## 6. Micro-Interactions & Animation Guidelines

To feel premium, responsive, and alive, animations follow strict physical curves:

1. **Spring Transitions**: All modals, drawers, and bottom sheets use subtle spring physics (`damping: 24`, `stiffness: 280`) via Framer Motion. No sluggish linear transitions.
2. **Number Counters**: Progress percentages and calorie totals use smooth odometer easing when food is logged.
3. **Optimistic Feedback**: When a user logs a meal or checks off an exercise set:
   - Checkbox triggers an immediate micro-scale tick (`scale(0.95) -> scale(1.05) -> scale(1)`).
   - Calorie bar immediately animates before network response confirms.
   - If an error occurs, the item gently rolls back with a clear toast notification.

---

## 7. Accessibility & Ethical Standards (WCAG 2.1 AA)

- **Color Contrast**: All text elements meet a minimum 4.5:1 contrast ratio; primary headings exceed 7:1.
- **Non-Color Dependent Indicators**: Every status (over-target, on-track, deficient) includes an accompanying text label or icon so colorblind users are never excluded.
- **No Body-Shaming UI Patterns**: No aggressive red flashing alarms for calories. Target adjustments are framed positively as "Energy Balances" and "Metabolic Fuel".
- **Medical & Science Transparency**: Every target shows its scientific citation link (e.g., *Mifflin-St Jeor 1990*, *DRI 2023*, *ICMR-NIN 2020*).

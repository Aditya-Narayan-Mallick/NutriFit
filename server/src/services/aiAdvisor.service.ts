import { GoogleGenAI } from '@google/genai';
import { prisma } from '../config/prisma.js';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY || '';
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

interface ChatAdvisorParams {
  userId: string;
  message: string;
  history?: Array<{
    role: 'user' | 'assistant' | 'model';
    content: string;
  }>;
}

interface ChatAdvisorResponse {
  reply: string;
  userContextSnapshot: {
    caloriesTarget: number;
    caloriesConsumed: number;
    proteinTarget: number;
    proteinConsumed: number;
    carbsTarget: number;
    carbsConsumed: number;
    fatTarget: number;
    fatConsumed: number;
    dietType: string;
    goal: string;
  };
  suggestedFollowUps: string[];
}

export async function generateHealthAdvice({
  userId,
  message,
  history = [],
}: ChatAdvisorParams): Promise<ChatAdvisorResponse> {
  // 1. Gather User Profile
  const profile = await prisma.profile.findUnique({
    where: { userId },
  });

  // Calculate age if DOB exists
  let age = 25;
  if (profile?.dob) {
    const diffMs = Date.now() - new Date(profile.dob).getTime();
    age = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
  }

  const dietType = profile?.dietType || 'NON_VEG';
  const goal = profile?.goal || 'MAINTAIN';
  const weightKg = profile?.weightKg || 70;
  const heightCm = profile?.heightCm || 175;
  const activity = profile?.activity || 'MODERATE';
  const sex = profile?.sex || 'MALE';

  // 2. Fetch User Nutrition Targets
  const targets = await prisma.nutritionTarget.findMany({
    where: { userId },
    include: { nutrient: true },
  });

  const targetMap: Record<string, number> = {};
  targets.forEach((t) => {
    targetMap[t.nutrient.code] = t.value;
  });

  const caloriesTarget = targetMap['CALORIES'] || 2200;
  const proteinTarget = targetMap['PROTEIN'] || 140;
  const carbsTarget = targetMap['CARBS'] || 250;
  const fatTarget = targetMap['FAT'] || 65;

  // 3. Fetch Today's Logged Meals
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const mealLogs = await prisma.mealLog.findMany({
    where: {
      userId,
      date: { gte: startOfDay, lte: endOfDay },
    },
    include: {
      meal: true,
      items: {
        include: {
          food: {
            include: {
              nutrients: {
                include: { nutrient: true },
              },
            },
          },
        },
      },
    },
  });

  let caloriesConsumed = 0;
  let proteinConsumed = 0;
  let carbsConsumed = 0;
  let fatConsumed = 0;
  const loggedMealsSummary: string[] = [];

  for (const log of mealLogs) {
    const mealItems: string[] = [];
    for (const item of log.items) {
      const food = item.food;
      const ratio = item.quantity / (food.servingSizeG || 100);
      let cals = 0, p = 0, c = 0, f = 0;
      food.nutrients.forEach((fn) => {
        const val = fn.amount * ratio;
        if (fn.nutrient.code === 'CALORIES') cals += val;
        if (fn.nutrient.code === 'PROTEIN') p += val;
        if (fn.nutrient.code === 'CARBS') c += val;
        if (fn.nutrient.code === 'FAT') f += val;
      });
      caloriesConsumed += cals;
      proteinConsumed += p;
      carbsConsumed += c;
      fatConsumed += f;
      mealItems.push(`${food.name} (${item.quantity}${item.unit}, ~${Math.round(cals)}kcal, ${Math.round(p * 10) / 10}g protein)`);
    }
    if (mealItems.length > 0) {
      loggedMealsSummary.push(`${log.meal.name}: ${mealItems.join(', ')}`);
    }
  }

  // 4. Fetch Recent Workout Plan / Split
  let workoutContext = 'No recent workout logged.';
  try {
    const latestPlan = await prisma.workoutPlan.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        sessions: {
          take: 3,
        },
      },
    });

    if (latestPlan && latestPlan.sessions?.length > 0) {
      const sNames = latestPlan.sessions.map((s) => s.name).join(', ');
      workoutContext = `Active weekly split goal: ${latestPlan.goal}. Scheduled sessions: ${sNames}.`;
    }
  } catch {
    workoutContext = 'Workout history: Active user engaging in weekly progressive training.';
  }

  // 5. Construct Context Snapshot
  const caloriesRemaining = Math.max(0, Math.round(caloriesTarget - caloriesConsumed));
  const proteinRemaining = Math.max(0, Math.round((proteinTarget - proteinConsumed) * 10) / 10);
  const carbsRemaining = Math.max(0, Math.round((carbsTarget - carbsConsumed) * 10) / 10);
  const fatRemaining = Math.max(0, Math.round((fatTarget - fatConsumed) * 10) / 10);

  const contextSnapshot = {
    caloriesTarget: Math.round(caloriesTarget),
    caloriesConsumed: Math.round(caloriesConsumed),
    proteinTarget: Math.round(proteinTarget),
    proteinConsumed: Math.round(proteinConsumed),
    carbsTarget: Math.round(carbsTarget),
    carbsConsumed: Math.round(carbsConsumed),
    fatTarget: Math.round(fatTarget),
    fatConsumed: Math.round(fatConsumed),
    dietType,
    goal,
  };

  // 6. Build High-Precision Clinical System Prompt
  const systemInstruction = `
You are the "NutriFit Evidence-Based Health & Nutrition Advisor", an expert clinical sports nutritionist, exercise physiologist, and metabolic health specialist.

You are communicating directly with a user in the NutriFit app. You have complete, real-time access to their live telemetry:

### USER LIVE TELEMETRY:
- Demographics: Age ${age}, Sex: ${sex}, Weight: ${weightKg} kg, Height: ${heightCm} cm
- Activity Level: ${activity}
- Primary Fitness Goal: ${goal.replace('_', ' ')}
- Diet Preference: ${dietType} (${dietType === 'VEG' ? 'Strict Vegetarian / Plant-friendly' : dietType === 'VEGAN' ? 'Vegan' : 'Non-Vegetarian / Omnivore'})
- Daily Targets: ${Math.round(caloriesTarget)} kcal | ${Math.round(proteinTarget)}g Protein | ${Math.round(carbsTarget)}g Carbs | ${Math.round(fatTarget)}g Fat
- Consumed Today: ${Math.round(caloriesConsumed)} kcal (${caloriesRemaining} kcal remaining)
  - Protein: ${Math.round(proteinConsumed)}g (${proteinRemaining}g remaining)
  - Carbs: ${Math.round(carbsConsumed)}g (${carbsRemaining}g remaining)
  - Fat: ${Math.round(fatConsumed)}g (${fatRemaining}g remaining)
- Meals Logged Today:
  ${loggedMealsSummary.length > 0 ? loggedMealsSummary.join('\n  ') : 'No meals logged yet today.'}
- Workout History:
  ${workoutContext}

### STRICT ADVISORY RULES (CRITICAL):
1. **NO GENERIC FILLER:** Never say "eat a balanced diet", "drink plenty of water", or "exercise regularly". The user hates boilerplate answers.
2. **CITE THEIR NUMBERS:** Always reference their current numbers when relevant. (e.g., "You still have ${proteinRemaining}g of protein and ${caloriesRemaining} kcal remaining today...").
3. **RESPECT DIET PREFERENCE:** 
   - If dietType is VEG or VEGAN, NEVER recommend chicken, fish, beef, or eggs. Recommend high-protein vegetarian/vegan alternatives: Paneer, Tofu, Greek yogurt, Tempeh, Soya chunks, Lentils/Dal, Edamame, or Whey/Plant protein powder.
   - If dietType is NON_VEG, feel free to recommend chicken breast, eggs, salmon, lean meat alongside whole grains and greens.
4. **PORTION-ACCURATE RECOMMENDATIONS:** Give specific portion sizes and approximate macros (e.g., "150g cooked chicken breast + 1 cup steamed broccoli gives ~46g protein and only 220 kcal").
5. **ACTIVE DIAGNOSTIC INQUIRY:** If the user asks about physical symptoms (e.g., "feeling sluggish after lunch", "bloated", "cramping"), ask 1-2 sharp diagnostic questions (e.g., carbohydrate glycemic load, hydration, sodium/potassium balance, sleep) instead of making vague assumptions.
6. **FORMATTING:** Use clean Markdown with bold bullet points, clear spacing, and concise actionable steps. Keep responses focused and readable on mobile screens.
7. **SAFETY BOUNDARY:** If a user mentions severe acute clinical red flags (crushing chest pain, severe palpitations, fainting, signs of eating disorder or severe medical trauma), advise immediate in-person medical emergency care.
`;

  // 7. Format History for Gemini Multi-Turn Conversation
  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const h of history.slice(-6)) {
    contents.push({
      role: h.role === 'assistant' || h.role === 'model' ? 'model' : 'user',
      parts: [{ text: h.content }],
    });
  }

  // Add the latest user message
  contents.push({
    role: 'user',
    parts: [{ text: message }],
  });

  // 8. Generate Response (with 20s timeout protection & Groq Llama 3 secondary fallback)
  let reply = '';
  if (ai) {
    try {
      const geminiCall = ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents,
        config: {
          systemInstruction,
          temperature: 0.65,
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini API request timed out after 20000ms')), 20000)
      );

      const result = await Promise.race([geminiCall, timeoutPromise]) as any;
      reply = result?.text || '';
    } catch (err: any) {
      console.warn('⚠️ [AI Advisor] Gemini generation failed or timed out:', err?.message || err);

      // Attempt Secondary Fallback AI: Groq (Llama 3.3 70B)
      const groqReply = await callGroqFallback(systemInstruction, history, message);
      if (groqReply) {
        reply = groqReply;
      } else {
        const isQuotaErr = Boolean(err?.message && (err.message.includes('429') || err.message.includes('quota') || err.message.includes('RESOURCE_EXHAUSTED')));
        reply = generateHeuristicAdvice(message, contextSnapshot, loggedMealsSummary, isQuotaErr);
      }
    }
  } else {
    // Attempt Groq if Gemini is not configured
    const groqReply = await callGroqFallback(systemInstruction, history, message);
    if (groqReply) {
      reply = groqReply;
    } else {
      reply = generateHeuristicAdvice(message, contextSnapshot, loggedMealsSummary);
    }
  }

  // 9. Generate Context-Aware Quick Follow-Up Chips
  const followUps = generateFollowUps(contextSnapshot, message);

  return {
    reply,
    userContextSnapshot: contextSnapshot,
    suggestedFollowUps: followUps,
  };
}

/**
 * Secondary Fallback AI Engine: Calls Groq Cloud (Llama 3.3 70B / Llama 3.1 8B)
 * Provides ultra-fast (~500ms) LLM inference when Gemini hits daily quota caps.
 */
async function callGroqFallback(
  systemInstruction: string,
  history: Array<{ role: string; content: string }>,
  message: string
): Promise<string | null> {
  dotenv.config({ path: 'd:/Projects/Nutrifit/server/.env', override: true });
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (!groqKey) {
    console.warn('⚠️ [AI Advisor] No GROQ_API_KEY found in environment');
    return null;
  }

  try {
    const messages = [
      { role: 'system', content: systemInstruction },
      ...history.slice(-6).map((h) => ({
        role: h.role === 'model' || h.role === 'assistant' ? 'assistant' : 'user',
        content: h.content,
      })),
      { role: 'user', content: message },
    ];

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages,
        temperature: 0.65,
        max_tokens: 1024,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      const errText = await res.text();
      console.warn('⚠️ [AI Advisor] Groq API returned non-200:', res.status, errText);
      return null;
    }

    const data = (await res.json()) as any;
    const text = data?.choices?.[0]?.message?.content;
    return text || null;
  } catch (err: any) {
    console.warn('⚠️ [AI Advisor] Groq fallback failed:', err?.message || err);
    return null;
  }
}

function generateHeuristicAdvice(
  message: string,
  ctx: ChatAdvisorResponse['userContextSnapshot'],
  loggedMeals: string[],
  isQuotaExhausted: boolean = false
): string {
  const pRemaining = Math.max(0, ctx.proteinTarget - ctx.proteinConsumed);
  const cRemaining = Math.max(0, ctx.caloriesTarget - ctx.caloriesConsumed);
  const isVeg = ctx.dietType === 'VEG' || ctx.dietType === 'VEGAN';
  const lower = message.toLowerCase();

  // 1. Exercise / Stretch Execution Technique (e.g. "how to do seated towel", "towel stretch")
  if (
    lower.includes('towel') ||
    lower.includes('how to do') ||
    lower.includes('how do i do') ||
    lower.includes('stretch') ||
    lower.includes('technique') ||
    lower.includes('exercise form')
  ) {
    if (lower.includes('towel') || lower.includes('seated') || lower.includes('scrunches') || lower.includes('arch') || lower.includes('foot') || lower.includes('calf')) {
      return `Here is the step-by-step clinical protocol for the **Seated Towel Stretch & Scrunches**:

### 1. Seated Towel Stretch (Relieves Arch & Calf Tension):
* **Starting Position:** Sit on a yoga mat or firm chair with your affected leg stretched straight out in front of you.
* **Placement:** Loop a folded towel or strap around the ball of your foot (just below the toes), holding one end in each hand.
* **The Movement:** Keeping your knee straight, gently pull the towel toward your chest. You will feel a deep, controlled stretch along the plantar fascia (bottom of the foot) and Achilles/calf.
* **Dosage:** Hold for **20–30 seconds**, breathe steadily, and repeat **3–4 times**. Do not bounce.

### 2. Seated Towel Scrunches (Strengthens Arch Muscles):
* Sit bare-footed on a chair with a hand towel spread flat on a smooth tile or wood floor.
* Use your toes to grip and "scrunch" the towel, pulling it in toward your heel.
* Smooth the towel out and repeat for 2–3 minutes to build intrinsic foot stability.

Would you like more low-impact recovery exercises or adjustments to your training split?`;
    }
  }

  // 2. Leg, Arch, Foot, Knee, Ankle, or Acute Musculoskeletal Pain
  if (
    lower.includes('arc') ||
    lower.includes('arch') ||
    lower.includes('pain') ||
    lower.includes('paining') ||
    lower.includes('hurt') ||
    lower.includes('shin') ||
    lower.includes('plantar') ||
    lower.includes('heel') ||
    lower.includes('ankle') ||
    lower.includes('knee') ||
    lower.includes('sprain') ||
    lower.includes('tendon')
  ) {
    const isArchOrFoot = lower.includes('arc') || lower.includes('arch') || lower.includes('foot') || lower.includes('heel') || lower.includes('plantar');

    if (isArchOrFoot) {
      return `Pain along the **arch of your foot or lower leg** is most frequently caused by **Plantar Fascia strain**, **Posterior Tibial Tendon irritation**, or a sudden spike in high-impact workout volume (running, jumping rope, or heavy lunges/squats).

### Recommended Sports Medicine Recovery Protocol:
* **1. Active Deloading:** Immediately pause running, skipping, or plyometrics for the next 48–72 hours. Switch your cardio to zero-impact alternatives like the stationary bike or swimming.
* **2. R.I.C.E. Therapy:**
  - **Cold Bottle Rolling:** Roll the arch of your foot over a frozen water bottle for 10–12 minutes, 2–3 times a day to reduce local fascial inflammation.
  - **Avoid Barefoot Walking:** Do not walk barefoot on hard tile or hardwood floors; wear supportive indoor slides or shoes with arch support.
* **3. Targeted Calf & Arch Mobilization:**
  - **Wall Calf Stretch:** Keep your back heel planted and gently stretch your gastrocnemius (30s x 3 sets per side). Tight calves pull directly on the plantar fascia!
  - **Seated Towel/Toe Scrunches:** Strengthen the intrinsic foot muscles without heavy axial load.
* **4. Footwear Check:** Inspect your training shoes. Flat soles or shoes with over 500km of mileage lose cushioning and often trigger arch collapse.

> **Clinical Safety Note:** If you experience severe swelling, bruising, numbness, or inability to put weight on the foot, please seek an in-person evaluation from an orthopedic specialist or sports physiotherapist.`;
    }

    return `Dealing with pain or joint discomfort during your fitness journey requires a cautious, structured approach to prevent acute strain from becoming chronic.

### Clinical Recovery & Pain Management Protocol:
* **1. Rule of Thumb (Pain vs. DOMS):**
  - **DOMS (Normal):** Dull, bilateral muscle belly soreness 24–48h after lifting that improves with a warm-up.
  - **Injury/Strain (Take Action):** Sharp, localized joint/tendon pain, clicking with pain, or discomfort that worsens during movement.
* **2. R.I.C.E. Protocol:**
  - **Rest & Deload:** Avoid exercises that directly aggravate the painful region.
  - **Ice / Compression:** Apply cold therapy for 15–20 minutes if there is acute swelling or warmth.
* **3. Active Recovery & Blood Flow:** Engage in light mobility, foam rolling around (not directly on) the affected joint, and low-impact movement to promote tissue repair.
* **4. Nutrition for Tissue Healing:** With **${pRemaining}g protein left** in your target today, prioritize adequate protein and collagen-supporting foods (Vitamin C, hydration) to rebuild connective tissue.

> **Clinical Warning:** If the pain is sharp, accompanied by swelling, or restricts your normal range of motion for $>48$ hours, please consult a sports physician or licensed physical therapist.`;
  }

  // 3. Pre/Post-Workout Nutrition & Timing (must be before general meals)
  if (
    lower.includes('pre-workout') ||
    lower.includes('post-workout') ||
    lower.includes('preworkout') ||
    lower.includes('postworkout') ||
    lower.includes('before workout') ||
    lower.includes('after workout') ||
    (lower.includes('workout') && /\b(eat|eating|fuel|nutrition|meal|meals)\b/i.test(message))
  ) {
    return `Optimizing peri-workout nutrition maximizes muscle glycogen availability, workout endurance, and post-session protein synthesis.

### Evidence-Based Peri-Workout Strategy:
* **Pre-Workout (60–90 min before):**
  - Moderate complex carbs + light protein (e.g., oatmeal with whey/protein powder, or a banana with peanut butter).
  - Low fat and low fiber to prevent gastrointestinal discomfort.
* **Post-Workout (Within 2 hours):**
  - **Protein:** 25–35g high-biological-value protein to maximize muscle protein synthesis.
  - **Carbs:** 0.5–0.7g/kg of fast-digesting carbs to replenish depleted liver and muscle glycogen.
  - You currently have **${pRemaining}g protein** and **${cRemaining} kcal** remaining in your daily budget!`;
  }

  // 4. Muscle Soreness & DOMS (Delayed Onset Muscle Soreness)
  if (lower.includes('sore') || lower.includes('doms') || lower.includes('stiff') || lower.includes('muscle ache')) {
    return `Post-workout muscle soreness is **Delayed Onset Muscle Soreness (DOMS)**, caused by microscopic myofibrillar tears and local inflammatory signaling that triggers muscle hypertrophy and adaptation.

### Accelerating Muscle Recovery:
* **1. Protein Timing:** You have **${pRemaining}g of protein remaining** today. Aim for 25–40g of high-leucine protein in your next meal to stimulate muscle protein synthesis (MPS).
* **2. Active Recovery:** 15–20 minutes of gentle walking or light cycling increases capillary blood flow, flushing metabolic byproducts without taxing fatigued muscles.
* **3. Hydration & Electrolytes:** Dehydrated muscle tissue is significantly more prone to cramping and stiffness. Aim for 2.5–3L of water daily.
* **4. Sleep Optimization:** Human growth hormone (HGH) secretion peaks during slow-wave sleep. Target 7.5–9 hours of sleep tonight for optimal tissue remodeling.`;
  }

  // 5. Protein & Meal Inquiries (Strict whole-word matching to avoid false triggers like "seated", "sweat", etc.)
  if (
    /\b(protein|eat|eating|eats|food|foods|snack|snacks|dinner|lunch|breakfast|meal|meals|diet|recipes)\b/i.test(message)
  ) {
    const proteinFoods = isVeg
      ? '150g grilled Paneer (~27g protein), 200g Greek yogurt (~20g protein), or 40g roasted Soya chunks (~21g protein)'
      : '180g grilled chicken breast (~55g protein), 3 whole boiled eggs + 2 whites (~24g protein), or 150g canned tuna in water (~38g protein)';

    return `Based on your live telemetry today, you have consumed **${ctx.proteinConsumed}g** of your **${ctx.proteinTarget}g** protein target (**${pRemaining}g remaining**), with **${cRemaining} kcal** left in your daily budget.

### Recommended Evidence-Based Options (${ctx.dietType}):
* **Option 1 (High Density Protein):** ${proteinFoods}.
* **Option 2 (Balanced Whole Meal):** Pair your protein with 1.5 cups of steamed vegetables (broccoli, spinach) and a complex carb (quinoa, sweet potato, or brown rice) to easily stay within your **${cRemaining} kcal** limit.
* **Micronutrient Focus:** Adequate protein intake combined with high-fiber greens optimizes satiety and supports lean tissue preservation.

Would you like a tailored recipe or snack idea with exact gram weights?`;
  }

  // 6. Fatigue, Energy Crashes, or Sluggishness
  if (lower.includes('tired') || lower.includes('sluggish') || lower.includes('fatigue') || lower.includes('exhausted') || lower.includes('energy')) {
    return `Looking at your day: you have logged **${ctx.caloriesConsumed} kcal** so far out of your **${ctx.caloriesTarget} kcal** target (**${cRemaining} kcal deficit**).

Mid-day or post-workout fatigue is typically driven by one of three metabolic mechanisms:
1. **Carbohydrate Glycemic Load:** High glycemic index (refined) carbs can cause reactive hypoglycemia (an insulin spike followed by a blood glucose drop).
2. **Hydration & Electrolytes:** Even a 1.5% drop in body water volume significantly impairs neuromuscular performance and perceived energy.
3. **Caloric Deficit Pacing:** You have **${cRemaining} kcal left**. If your last meal was over 4 hours ago, a light balanced snack with ~15–20g protein and complex carbs will stabilize your energy.

*When was your last meal, and what did it consist of?*`;
  }

  // 6. Default Contextual Status & Coaching Greeting
  return `Here is your synchronized NutriFit live status:
- **Calories:** ${ctx.caloriesConsumed} / ${ctx.caloriesTarget} kcal (**${cRemaining} kcal remaining**)
- **Protein:** ${ctx.proteinConsumed}g / ${ctx.proteinTarget}g (**${pRemaining}g remaining**)
- **Carbs:** ${ctx.carbsConsumed}g / ${ctx.carbsTarget}g
- **Fat:** ${ctx.fatConsumed}g / ${ctx.fatTarget}g
- **Goal:** ${ctx.goal.replace(/_/g, ' ')} (${ctx.dietType})

How can I help you optimize your health or recovery today? You can ask me about:
* **Managing muscle soreness, joint discomfort, or foot/arch pain**
* **Tailored high-protein meal ideas** to hit your remaining **${pRemaining}g protein**
* **Pre/post-workout fueling** and energy timing${isQuotaExhausted ? `\n\n> 💡 **Notice:** Your primary Gemini daily quota is currently exhausted. Once you add your free \`GROQ_API_KEY\` in \`server/.env\`, this advisor will answer questions like yoga, recipes, and any custom fitness topics instantly without limits!` : ''}`;
}

function generateFollowUps(
  ctx: ChatAdvisorResponse['userContextSnapshot'],
  lastMessage: string
): string[] {
  const pRemaining = ctx.proteinTarget - ctx.proteinConsumed;
  const lower = lastMessage.toLowerCase();
  const chips: string[] = [];

  // Follow-ups tailored to the conversation context
  if (lower.includes('pain') || lower.includes('arc') || lower.includes('arch') || lower.includes('sore') || lower.includes('hurt') || lower.includes('injury')) {
    chips.push('What low-impact exercises can I do while recovering?');
    chips.push('Stretches for foot arch and calf tightness');
    chips.push('How much protein should I eat for tissue repair?');
    return chips;
  }

  if (pRemaining > 20) {
    chips.push(`How do I get my remaining ${Math.round(pRemaining)}g protein?`);
  }
  if (ctx.caloriesConsumed < ctx.caloriesTarget * 0.6) {
    chips.push('Suggest a balanced dinner within my calorie budget');
  }
  chips.push('What should I eat post-workout for recovery?');
  chips.push('Why do I get afternoon energy crashes?');

  return chips.slice(0, 3);
}


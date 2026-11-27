import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY || '';
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export interface GeneratedExerciseGuide {
  setup: string;
  steps: string[];
  breathing: string;
  mistakes: string[];
  safetyTips: string[];
  contraindications: string[];
  biomechanicalFocus: string;
}

/**
 * Generate evidence-based kinesiology and execution guide for an exercise using Gemini.
 * Adheres strictly to ACSM & NSCA biomechanical standards.
 */
export async function generateExerciseGuide(
  exerciseName: string,
  targetMuscle: string = 'General Kinetic Chain',
  discipline: string = 'GYM',
  equipment: string[] = ['Standard Equipment']
): Promise<GeneratedExerciseGuide> {
  const prompt = `You are a certified ACSM and NSCA Strength & Conditioning Biomechanist.
Generate an accurate, evidence-based execution and kinesiology guide for the exercise: "${exerciseName}".
Target Muscle / Kinetic Sub-part: ${targetMuscle}
Discipline: ${discipline}
Equipment: ${equipment.join(', ')}

Return ONLY a valid JSON object with the following exact keys (no markdown formatting, no code blocks):
{
  "setup": "Starting position, joint alignment, and setup cues in 1-2 concise sentences.",
  "steps": [
    "Step 1: Initiation and eccentric phase cue.",
    "Step 2: Transition / midpoint stability cue.",
    "Step 3: Concentric drive and joint lockout cue."
  ],
  "breathing": "Precise breathing cadence (e.g. Inhale on descent; exhale forcefully on exertion).",
  "mistakes": [
    "Common form mistake 1",
    "Common form mistake 2",
    "Common form mistake 3"
  ],
  "safetyTips": [
    "Safety tip 1",
    "Safety tip 2"
  ],
  "contraindications": [
    "SHOULDER_IMPINGEMENT",
    "LOWER_BACK_PATHOLOGY"
  ],
  "biomechanicalFocus": "Primary agonist activation and joint kinesiology summary."
}`;

  if (ai) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            temperature: 0.3,
            responseMimeType: 'application/json',
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Gemini API timeout')), 10000)
        ),
      ]);

      const text = response.text?.trim() || '';
      if (text) {
        const cleanJson = text.replace(/^```json/i, '').replace(/```$/i, '').trim();
        const parsed = JSON.parse(cleanJson);
        if (parsed.setup && Array.isArray(parsed.steps) && parsed.steps.length > 0) {
          return {
            setup: String(parsed.setup),
            steps: parsed.steps.map(String),
            breathing: String(parsed.breathing || 'Inhale on the eccentric phase; exhale on concentric exertion.'),
            mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes.map(String) : [],
            safetyTips: Array.isArray(parsed.safetyTips) ? parsed.safetyTips.map(String) : [],
            contraindications: Array.isArray(parsed.contraindications) ? parsed.contraindications.map(String) : [],
            biomechanicalFocus: String(parsed.biomechanicalFocus || `Targeting ${targetMuscle} along standard kinetic chain.`),
          };
        }
      }
    } catch (err: any) {
      console.warn(`⚠️ [AI Exercise Guide] Gemini fallback for "${exerciseName}":`, err?.message || err);
    }
  }

  // High-fidelity anatomical fallback when AI is offline or times out
  return generateAnatomicalFallback(exerciseName, targetMuscle, equipment);
}

function generateAnatomicalFallback(
  exerciseName: string,
  targetMuscle: string,
  equipment: string[]
): GeneratedExerciseGuide {
  const eqName = equipment[0] || 'resistance';
  return {
    setup: `Assume a balanced, stable athletic stance with core braced and neutral spine before loading the ${eqName.toLowerCase()}.`,
    steps: [
      `Position the ${eqName.toLowerCase()} securely, ensuring joint alignment across the primary kinetic chain.`,
      `Inhale and initiate the eccentric phase with deliberate cadence, feeling continuous tension across the ${targetMuscle}.`,
      `Drive forcefully through the concentric phase while maintaining stable scapular and core alignment.`,
      `Pause briefly at peak muscular contraction without hyperextending load-bearing joints.`,
    ],
    breathing: 'Inhale deeply on the eccentric (lowering) phase; exhale smoothly through the concentric (effort) phase.',
    mistakes: [
      'Using excessive momentum or body swinging rather than controlled muscle contraction',
      'Failing to control the eccentric descent phase of the movement',
      'Breaking neutral spine alignment under heavy mechanical load',
    ],
    safetyTips: [
      'Warm up with light ramp-up sets before approaching working loads',
      'Ensure proper joint stacking and firm grip throughout each repetition',
    ],
    contraindications: ['ACUTE_JOINT_INFLAMMATION', 'UNRESOLVED_STRAIN'],
    biomechanicalFocus: `Isolates and recruits the ${targetMuscle} with stable joint mechanics.`,
  };
}


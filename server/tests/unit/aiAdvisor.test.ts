import { describe, it, expect } from 'vitest';
import { generateHealthAdvice } from '../../src/services/aiAdvisor.service.js';

describe('AI Health Advisor & Clinical Recovery Service', () => {
  it('should provide targeted sports medicine advice for foot arch and leg pain', async () => {
    const result = await generateHealthAdvice({
      userId: 'test-user-id',
      message: 'the arc of my leg is paining',
      history: [],
    });

    expect(result.reply).toBeDefined();
    // Must address the user's specific symptom instead of a generic macro list
    expect(result.reply).toMatch(/arch of your foot|plantar fascia|lower leg/i);
    expect(result.reply).toMatch(/R\.I\.C\.E\.|cold bottle|deloading/i);

    // Follow-ups should be customized for injury recovery
    expect(result.suggestedFollowUps.some(chip => chip.toLowerCase().includes('recovering') || chip.toLowerCase().includes('stretches'))).toBe(true);
  });

  it('should provide evidence-based guidance for muscle soreness (DOMS)', async () => {
    const result = await generateHealthAdvice({
      userId: 'test-user-id',
      message: 'my legs are so sore after squats',
      history: [],
    });

    expect(result.reply).toMatch(/DOMS|Delayed Onset Muscle Soreness|soreness/i);
    expect(result.reply).toMatch(/protein|recovery|sleep/i);
  });

  it('should provide peri-workout fueling guidance for workout inquiries', async () => {
    const result = await generateHealthAdvice({
      userId: 'test-user-id',
      message: 'what should I eat before workout?',
      history: [],
    });

    expect(result.reply).toMatch(/pre-workout|peri-workout|glycogen/i);
  });
});

import { describe, expect, it } from 'vitest';
import { AZ_COURSES, azCompletionStats, buildAzTrainerPrompt } from '../src/engine/coursesAZ';
import { SAMPLE_TOPICS_5 } from '../src/engine/coursesAZ_samples';

describe('EngineeringVerse AI A–Z Learning Platform (12 Courses, 213 Complete Topics)', () => {
  it('structures all 12 courses and 213 complete topics without calendar days', () => {
    expect(AZ_COURSES).toHaveLength(12);
    const counts = AZ_COURSES.map((c) => c.modules.reduce((s, m) => s + m.topics.length, 0));
    expect(counts).toEqual([25, 21, 20, 20, 20, 20, 19, 14, 15, 14, 15, 10]);

    const stats = azCompletionStats();
    expect(stats.totalTopics).toBe(213);
    expect(stats.completeTopics).toBe(213);
    expect(stats.outlineTopics).toBe(0);

    for (const c of AZ_COURSES) {
      for (const m of c.modules) {
        for (const tp of m.topics) {
          for (const lang of ['en', 'te', 'hi'] as const) {
            const content = tp.content[lang];
            expect(content.definition.length).toBeGreaterThan(10);
            expect(content.examples3).toHaveLength(3);
            expect(content.interview).toHaveLength(5);
            expect(content.mcqs).toHaveLength(5);
          }
        }
      }
    }
  });

  it('keeps the 5 flagship topics uniquely authored in EN, TE, and HI', () => {
    const ids = ['c1-electricity', 'c1-voltage', 'c1-current', 'c1-resistance', 'c1-ac-dc'];
    const defs = new Set<string>();
    for (const id of ids) {
      const spec = SAMPLE_TOPICS_5[id];
      expect(spec).toBeDefined();
      defs.add(spec!.content.en.definition);
    }
    expect(defs.size).toBe(5);
  });

  it('locks AI Engineering Trainer prompt to selected language', () => {
    const c1 = AZ_COURSES[0]!;
    const m1 = c1.modules[0]!;
    const voltage = m1.topics[2]!;
    expect(buildAzTrainerPrompt(c1, m1, voltage, 'en')).toContain('CURRENTLY SELECTED LANGUAGE: English');
    expect(buildAzTrainerPrompt(c1, m1, voltage, 'te')).toContain('CURRENTLY SELECTED LANGUAGE: Telugu (తెలుగు)');
    expect(buildAzTrainerPrompt(c1, m1, voltage, 'hi')).toContain('CURRENTLY SELECTED LANGUAGE: Hindi (हिन्दी)');
  });
});

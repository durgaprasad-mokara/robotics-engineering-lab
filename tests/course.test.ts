import { describe, expect, it } from 'vitest';
import { buildTrainerPrompt, COURSE_DAYS, DAILY_SCHEDULE, SAFETY_RULES } from '../src/engine/course';
import { PART_NAMES_I18N, tr, UI_STRINGS } from '../src/engine/i18n';
import { PART } from '../src/engine/parts';
import { TEMPLATES } from '../src/engine/templates';

describe('30-Day Complete Industrial Engineering Course', () => {
  it('has 30 consecutive days across 4 weeks', () => {
    expect(COURSE_DAYS).toHaveLength(30);
    COURSE_DAYS.forEach((d, idx) => {
      expect(d.day).toBe(idx + 1);
      expect(d.topics.length).toBeGreaterThan(0);
      expect(d.practical.length).toBeGreaterThan(0);
      expect(d.assignment.length).toBeGreaterThan(0);
      if (d.partIds) for (const pid of d.partIds) expect(PART[pid]).toBeDefined();
      if (d.projectId) expect(TEMPLATES.some((t) => t.id === d.projectId)).toBe(true);
    });
  });

  it('has a 180-minute 4-session daily schedule and 9 safety rules', () => {
    const totalMinutes = DAILY_SCHEDULE.reduce((sum, s) => sum + s.minutes, 0);
    expect(totalMinutes).toBe(180);
    expect(DAILY_SCHEDULE).toHaveLength(4);
    expect(SAFETY_RULES).toHaveLength(9);
  });

  it('builds trainer prompts strictly matching English, Telugu, or Hindi without defaulting to Telugu', () => {
    const day4 = COURSE_DAYS[3]!;
    const en = buildTrainerPrompt(day4, 'en', []);
    expect(en).toContain('Do not default to Telugu');
    expect(en).toContain('CURRENTLY SELECTED LANGUAGE: English');
    expect(en).toContain('Respond ENTIRELY in English');

    const te = buildTrainerPrompt(day4, 'te', []);
    expect(te).toContain('CURRENTLY SELECTED LANGUAGE: Telugu (తెలుగు)');
    expect(te).toContain('Respond ENTIRELY in Telugu (తెలుగు)');

    const hi = buildTrainerPrompt(day4, 'hi', []);
    expect(hi).toContain('CURRENTLY SELECTED LANGUAGE: Hindi (हिन्दी)');
    expect(hi).toContain('Respond ENTIRELY in Hindi (हिन्दी)');
  });

  it('provides complete UI & component translations in English, Telugu, and Hindi', () => {
    for (const lang of ['en', 'te', 'hi'] as const) {
      const s = tr(lang);
      expect(s.courseHideTrainer.length).toBeGreaterThan(0);
      expect(s.courseStartTrainer.length).toBeGreaterThan(0);
      expect(s.coursePinout3D.length).toBeGreaterThan(0);
      expect(s.errNoAnswer.length).toBeGreaterThan(0);
      expect(s.speaking.length).toBeGreaterThan(0);
      expect(UI_STRINGS[lang]).toBeDefined();
    }
    expect(PART_NAMES_I18N.te.lm2596).toContain('LM2596');
    expect(PART_NAMES_I18N.hi['liion-18650']).toContain('18650');
  });
});

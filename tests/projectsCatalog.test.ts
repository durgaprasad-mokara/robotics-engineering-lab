import { describe, expect, it } from 'vitest';
import { PROJECT_CATEGORIES, PROJECT_LIBRARY } from '../src/engine/projectsCatalog';

describe('Engineering Lab 3D Project Library', () => {
  it('organizes projects across all 10 categories (A–J)', () => {
    expect(PROJECT_CATEGORIES).toHaveLength(10);
    expect(PROJECT_LIBRARY.length).toBe(177);
    for (const cat of PROJECT_CATEGORIES) {
      expect(PROJECT_LIBRARY.some((p) => p.category === cat.id)).toBe(true);
    }
  });

  it('includes the flagship ESP32 Automatic Water Pump Controller with 10 lessons', () => {
    const wp = PROJECT_LIBRARY.find((p) => p.id === 'esp32-water-pump');
    expect(wp).toBeDefined();
    expect(wp!.lessons).toHaveLength(10);
    expect(wp!.components.length).toBeGreaterThanOrEqual(5);
    expect(wp!.code).toContain('TRIG_PIN = 18');
  });
});

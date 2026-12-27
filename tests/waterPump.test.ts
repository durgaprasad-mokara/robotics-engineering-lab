import { describe, expect, it } from 'vitest';
import {
  distanceToLevelPct,
  echoUsToDistanceCm,
  generateWaterPumpIno,
  PUMP_LESSONS,
  runPumpTestSuite,
} from '../src/engine/deltav/waterPump';

describe('ESP32 Automatic Water Pump Controller', () => {
  it('calculates distance and water level percentage accurately', () => {
    expect(echoUsToDistanceCm(5800)).toBe(100);
    expect(echoUsToDistanceCm(0)).toBeNull();
    expect(echoUsToDistanceCm(30000)).toBeNull();

    expect(distanceToLevelPct(150, 150, 30)).toBe(0);
    expect(distanceToLevelPct(90, 150, 30)).toBe(50);
    expect(distanceToLevelPct(30, 150, 30)).toBe(100);
    expect(distanceToLevelPct(10, 150, 30)).toBe(100);
  });

  it('passes all 12 validation test cases', () => {
    const results = runPumpTestSuite();
    expect(results).toHaveLength(12);
    for (const r of results) {
      expect(r.passed, `${r.name}: expected "${r.expected}", got "${r.actual}"`).toBe(true);
    }
  });

  it('generates a complete ESP32 Arduino .ino sketch and 15-day lessons', () => {
    const ino = generateWaterPumpIno();
    expect(ino).toContain('#include <WiFi.h>');
    expect(ino).toContain('#include <WebServer.h>');
    expect(ino).toContain('TRIG_PIN = 18');
    expect(ino).toContain('ECHO_PIN = 19');
    expect(ino).toContain('RELAY_PIN = 27');
    expect(ino).toContain('/status');
    expect(ino).toContain('/pump/stop');
    expect(ino).toContain('/pump/auto');

    expect(PUMP_LESSONS).toHaveLength(15);
  });
});

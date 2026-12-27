import { describe, expect, it } from 'vitest';
import {
  BOARD_PROFILES,
  EMBEDDED_LESSONS,
  generateEmbeddedFromPrompt,
  validateEmbeddedCode,
} from '../src/engine/embeddedStudio';

describe('Embedded Systems Studio Engine', () => {
  it('provides 6 accurate board profiles with logic levels and interfaces', () => {
    expect(BOARD_PROFILES).toHaveLength(6);
    const esp = BOARD_PROFILES.find((b) => b.id === 'esp32-devkit-v1');
    const uno = BOARD_PROFILES.find((b) => b.id === 'arduino-uno');
    expect(esp?.logicV).toBe('3.3V');
    expect(uno?.logicV).toBe('5V');
  });

  it('generates structured multi-file projects from natural-language prompts', () => {
    const water = generateEmbeddedFromPrompt('Create an automatic water-level controller using ESP32');
    expect(water.boardId).toBe('esp32-devkit-v1');
    expect(water.files.length).toBeGreaterThanOrEqual(2);
    expect(water.files[0]?.content).toContain('readDistanceCm');
    expect(water.pinMapping.length).toBeGreaterThan(0);

    const modbus = generateEmbeddedFromPrompt('Connect an RS485 Modbus energy meter to Raspberry Pi');
    expect(modbus.boardId).toBe('rpi-5');
    expect(modbus.files[0]?.language).toBe('python');
    expect(modbus.files[0]?.content).toContain('minimalmodbus');
  });

  it('validates embedded code for ESP32 input-only pin errors and unbalanced braces', () => {
    const badEsp = validateEmbeddedCode('void setup(){ pinMode(34, OUTPUT); } void loop(){}', 'esp32-devkit-v1');
    expect(badEsp.some((f) => f.severity === 'error' && f.message.includes('34'))).toBe(true);

    const badBraces = validateEmbeddedCode('void setup(){', 'arduino-uno');
    expect(badBraces.some((f) => f.severity === 'error' && f.message.includes('braces'))).toBe(true);
  });

  it('provides structured Beginner, Intermediate, and Advanced lessons with 5 MCQs', () => {
    expect(EMBEDDED_LESSONS.length).toBeGreaterThanOrEqual(4);
    for (const l of EMBEDDED_LESSONS) {
      expect(l.mcqs).toHaveLength(5);
    }
  });
});

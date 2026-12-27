import { expect, test } from 'vitest';
import { airtime, bridge, divider, e12Up, fspl, ledResistor, linkBudget, solar } from '../src/engine/calc';
import { projectDoc } from '../src/engine/export';
import { LESSONS } from '../src/engine/lessons';
import { TEMPLATES } from '../src/engine/templates';

test('free-space loss at 1 km, 865 MHz', () => expect(fspl(1, 865)).toBeCloseTo(91.18, 1));
test('airtime matches published LoRa values', () => { expect(airtime(7, 125, 20)).toBeCloseTo(56.6, 0); expect(airtime(12, 125, 20)).toBeCloseTo(1318.9, 0); });
test('link budget adds up', () => { const r = linkBudget({ txDbm: 14, txGain: 2, rxGain: 6, loss: 1, km: 2, mhz: 865, sens: -129, fade: 20 }); expect(r.eirp).toBe(15); expect(r.rx).toBeCloseTo(15 - fspl(2, 865) + 6 - 20, 6); });
test('strain bridge', () => { const b = { gf: 2, ue: 1000, vex: 5, gain: 128, vref: 5, bits: 24 }; expect(bridge({ ...b, type: 'quarter' }).mV).toBeCloseTo(2.4975, 3); expect(bridge({ ...b, type: 'full' }).mV).toBeCloseTo(10, 6); });
test('solar', () => { const s = solar({ wh: 24, sun: 5, eff: 0.7, days: 3, vbat: 12, dod: 0.8 }); expect(s.panel).toBeCloseTo(6.86, 2); expect(s.ah).toBeCloseTo(7.5, 6); });
test('E12 rounds up', () => { expect(e12Up(130)).toBeCloseTo(150); expect(e12Up(220)).toBeCloseTo(220); expect(e12Up(900)).toBeCloseTo(1000); expect(ledResistor(3.3, 1.8, 10).std).toBeCloseTo(150); });
test('divider', () => expect(divider(5, 1000, 2000).vout).toBeCloseTo(3.333, 3));
test('30 lessons, valid quizzes, three languages of equal length', () => {
  expect(LESSONS.map((l) => l.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  for (const l of LESSONS) { for (const q of l.quiz ?? []) expect(q.a[q.ok]).toBeDefined(); if (l.text) expect(new Set(Object.values(l.text).map((x) => x.length)).size).toBe(1); if (l.project) expect(TEMPLATES.some((t) => t.id === l.project)).toBe(true); }
});
test('project document lists every wire and part', () => { const t = TEMPLATES[4]!; const d = projectDoc('X', t.bench, 'code', '2026-12-23', t.id); expect(d.match(/^\| .* \| .* \|$/gm)!.length).toBeGreaterThan(t.bench.wires.length); expect(d).toContain('MAX3485'); });

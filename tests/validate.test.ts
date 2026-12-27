import { describe, expect, test } from 'vitest';
import { PART, PARTS } from '../src/engine/parts';
import { TEMPLATES } from '../src/engine/templates';
import type { Bench } from '../src/engine/types';
import { validate } from '../src/engine/validate';

const T = (id: string): Bench => structuredClone(TEMPLATES.find((t) => t.id === id)!.bench);
const codes = (b: Bench) => validate(b).findings.map((f) => f.code);
const rewire = (b: Bench, from: string, to: string) => {
  const [fu, fp] = from.split('.'), [tu, tp] = to.split('.');
  for (const w of b.wires) for (const e of [w.a, w.b]) if (e.uid === fu && e.pin === fp) { e.uid = tu!; e.pin = tp!; }
  return b;
};
const cut = (b: Bench, uid: string, pin: string) => { b.wires = b.wires.filter((w) => !(w.a.uid === uid && w.a.pin === pin) && !(w.b.uid === uid && w.b.pin === pin)); return b; };
const join = (b: Bench, a: string, c: string) => { const [au, ap] = a.split('.'), [bu, bp] = c.split('.'); b.wires.push({ id: 'x' + b.wires.length, a: { uid: au!, pin: ap! }, b: { uid: bu!, pin: bp! } }); return b; };

test.each(TEMPLATES.map((t) => [t.id]))('starter project %s has no danger or error', (id) => {
  expect(validate(T(id)).findings.filter((f) => f.severity === 'danger' || f.severity === 'error')).toEqual([]);
});
test('every wire in every project ends on a real pin', () => {
  for (const t of TEMPLATES) for (const w of t.bench.wires) for (const e of [w.a, w.b]) {
    const p = t.bench.parts.find((x) => x.uid === e.uid);
    expect(PART[p?.partId ?? '']?.pins.some((q) => q.id === e.pin), `${t.id} ${e.uid}.${e.pin}`).toBe(true);
  }
});
test('parts marked “datasheet” cite a source for each sourced spec', () => {
  for (const p of PARTS) {
    if (p.trust === 'datasheet') { expect(p.sources.length, p.id).toBeGreaterThan(0); for (const s of p.specs) expect(p.sources[s.src ?? -1], `${p.id} ${s.k}`).toBeDefined(); }
    expect(new Set(p.pins.map((x) => x.id)).size, p.id).toBe(p.pins.length);
  }
});

describe('dangerous wiring is always blocked', () => {
  const blocked = (b: Bench, code: string) => { const v = validate(b); expect(v.findings.map((f) => f.code)).toContain(code); expect(v.blocked).toBe(true); };
  test('supply shorted', () => blocked(join(T('tank'), 'psu.+', 'psu.-'), 'short'));
  test('3V3 shorted to GND', () => blocked(join(T('blink'), 'esp.3V3', 'esp.GND'), 'short'));
  test('5 V tied to 3V3', () => blocked(join(T('tank'), 'psu.+', 'esp.3V3'), 'conflict'));
  test('BME280 on 5 V', () => blocked(rewire(T('climate'), 'bme.VCC', 'bme.VCC') && (() => { const b = T('climate'); b.wires.find((w) => w.b.uid === 'bme' && w.b.pin === 'VCC')!.a.pin = 'VIN'; return b; })(), 'over-voltage'));
  test('reversed sensor', () => { const b = T('radar'); const v = b.wires.find((w) => w.b.uid === 'rad' && w.b.pin === 'VCC')!, g = b.wires.find((w) => w.b.uid === 'rad' && w.b.pin === 'GND')!; v.b.pin = 'GND'; g.b.pin = 'VCC'; blocked(b, 'reversed'); });
  test('5 V echo straight into a GPIO', () => { const b = T('tank'); b.parts = b.parts.filter((p) => !['r1', 'r2'].includes(p.uid)); b.wires = b.wires.filter((w) => ![w.a.uid, w.b.uid].some((u) => u === 'r1' || u === 'r2')); blocked(join(b, 'us.ECHO', 'esp.D27'), 'pin-voltage'); });
  test('divider with its lower resistor open', () => blocked(cut(T('tank'), 'r2', '2'), 'pin-voltage'));
  test('5 V MAX485 output into the ESP32', () => { const b = T('modbus'); b.parts.find((p) => p.uid === 'tr')!.partId = 'max485'; b.wires.find((w) => w.b.uid === 'tr' && w.b.pin === 'VCC')!.a = { uid: 'buck', pin: 'OUT+' }; blocked(b, 'pin-voltage'); });
  test('LED without a resistor', () => { const b = T('blink'); b.parts = b.parts.filter((p) => p.uid !== 'r1'); b.wires = b.wires.filter((w) => w.a.uid !== 'r1' && w.b.uid !== 'r1'); blocked(join(b, 'esp.D23', 'led.A'), 'led-current'); });
  test('24 V into VIN', () => { const b = T('modbus'); b.wires.find((w) => w.b.uid === 'esp' && w.b.pin === 'VIN')!.a = { uid: 'psu', pin: '+' }; blocked(b, 'over-voltage'); });
  test('radio without antenna', () => blocked(cut(T('lora'), 'ant', 'RF'), 'no-antenna'));
  test('buck output set too high for the ESP32', () => { const b = T('modbus'); b.parts.find((p) => p.uid === 'buck')!.props.vout = 15; blocked(b, 'over-voltage'); });
});

describe('wiring mistakes are reported', () => {
  test('SDA and SCL swapped', () => { const b = T('climate'); for (const w of b.wires) if (w.b.uid === 'bme') w.b.pin = ({ SDA: 'SCL', SCL: 'SDA' } as Record<string, string>)[w.b.pin] ?? w.b.pin; expect(codes(b)).toContain('i2c-swap'); });
  test('RS-485 A and B swapped', () => { const b = T('modbus'); for (const w of b.wires) if (w.b.uid === 'met') w.b.pin = w.b.pin === 'A' ? 'B' : 'A'; expect(codes(b)).toContain('rs485-swap'); });
  test('LED on an input-only pin has no driver', () => expect(codes(rewire(T('servo'), 'esp.D13', 'esp.D35'))).toContain('input-only'));
  test('no common ground', () => expect(codes(join(join(cut(T('servo'), 'srv', 'GND'), 'srv.GND', 'x.-'), 'srv.SIG', 'srv.SIG'))).toContain('open-pin'));
  test('separate supply grounds', () => { const b = cut(T('servo'), 'srv', 'GND'); b.parts.push({ uid: 'p2', partId: 'psu-5v', x: 0, z: 0, rot: 0, props: {} }); join(b, 'srv.GND', 'p2.-'); expect(codes(b)).toContain('no-common-ground'); });
  test('duplicate I2C address', () => { const b = T('climate'); b.parts.push({ uid: 'b2', partId: 'bme280', x: 0, z: 0, rot: 0, props: {} }); for (const [a, c] of [['3V3', 'VCC'], ['GND', 'GND'], ['D21', 'SDA'], ['D22', 'SCL']]) join(b, `esp.${a}`, `b2.${c}`); expect(codes(b)).toContain('i2c-address'); });
  test('Li-ion cell is too low for VIN', () => { const b = T('radar'); b.parts.find((p) => p.uid === 'psu')!.partId = 'liion-18650'; expect(codes(b)).toContain('under-voltage'); });
  test('two outputs on one wire', () => expect(codes(join(T('radar'), 'rad.TX', 'rad.OUT'))).toContain('contention'));
  test('relay powered from a GPIO', () => { const b = cut(T('tank'), 'rel', 'VCC'); join(b, 'rel.VCC', 'esp.D32'); expect(codes(b)).toContain('gpio-power'); });
  test('LED reversed', () => { const b = T('blink'); for (const w of b.wires) for (const e of [w.a, w.b]) if (e.uid === 'led') e.pin = e.pin === 'A' ? 'K' : 'A'; expect(codes(b)).toContain('led-reversed'); });
  test('ADC2 warning', () => expect(codes(rewire(T('servo'), 'esp.D34', 'esp.D27'))).toContain('adc2'));
  test('12 V on VIN is hot', () => { const b = T('radar'); b.parts.find((p) => p.uid === 'psu')!.partId = 'psu-12v'; expect(codes(b)).toContain('heat'); });
  test('empty bench is clean', () => expect(codes({ parts: [], wires: [] })).toEqual([]));
});

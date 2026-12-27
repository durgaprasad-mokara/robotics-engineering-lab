import { describe, expect, test } from 'vitest';
import { generate, lintPins } from '../src/engine/codegen';
import { Sketch } from '../src/engine/sketch';
import { TEMPLATES } from '../src/engine/templates';
import { DEFAULT_ENV, type Bench, type Env } from '../src/engine/types';
import { validate } from '../src/engine/validate';
import { World } from '../src/engine/world';

const T = (id: string): Bench => structuredClone(TEMPLATES.find((t) => t.id === id)!.bench);
const run = (code: string, bench: Bench = T('blink'), ms = 3000, env: Partial<Env> = {}) => { const w = new World(validate(bench), { ...DEFAULT_ENV, ...env }); const s = new Sketch(code, w); for (let t = 0; t < ms; t += 16) s.advance(16); return { w, s }; };
const out = (body: string, top = '') => run(`${top}\nvoid setup(){ Serial.begin(115200); ${body} }\nvoid loop(){ delay(1000); }`, undefined, 100).w.serial;

describe('C++ behaviour', () => {
  test.each([
    ['Serial.print(5/2);', '2'], ['Serial.print(5/2.0);', '2.50'], ['Serial.print(-7/2);', '-3'], ['uint8_t x=250; x+=10; Serial.print(x);', '4'], ['int16_t x=32767; x++; Serial.print(x);', '-32768'], ['int x=2147483647; x=x+1; Serial.print(x);', '-2147483648'],
    ['Serial.print(0xFF, HEX);', 'FF'], ['Serial.print(1 << 3 | 1);', '9'], ['Serial.print(3 > 2 && 1 == 1);', '1'], ['Serial.print("a" + String(1.5, 1));', 'a1.5'], ["char c='A'; c++; Serial.print(c);", 'B'], ['Serial.printf("%05.1f|%-4d|%04X", 3.14159, 7, 255);', '003.1|7   |00FF'],
    ['int s=0; for(int i=0;i<5;i++){ if(i==3) continue; s+=i; } Serial.print(s);', '7'], ['int a[3]={1,2,3}; int s=0; for(int i=0;i<3;i++) s+=a[i]; Serial.print(s);', '6'], ['switch(2){case 1: Serial.print("x"); break; case 2: Serial.print("y"); default: Serial.print("z");}', 'yz'],
    ['Serial.print(map(512,0,1023,0,100));', '50'], ['float f=1.0/3; Serial.print(f,4);', '0.3333'], ['Serial.print((int)3.99);', '3'], ['int x=5; Serial.print(x++ + ++x);', '12'], ['String s="42"; Serial.print(s.toInt()+1);', '43'], ['unsigned long a=5; unsigned long b=10; Serial.print(a-b > 100);', '1'],
  ])('%s', (c, want) => expect(out(c)).toBe(want));
  test('functions, references and statics', () => { expect(out('int a=1; bump(a); bump(a); Serial.print(a); Serial.print(next()); Serial.print(next());', 'void bump(int &x){ x+=10; }\nint next(){ static int n=0; n++; return n; }')).toBe('2112'); });
  test('recursion', () => expect(out('Serial.print(f(10));', 'int f(int n){ return n<2 ? n : f(n-1)+f(n-2); }')).toBe('55'));
});

describe('errors point at the line', () => {
  test.each([
    ['void setup(){\n int x = 5\n}\nvoid loop(){}', /Line 2.*;/], ['void setup(){}\nvoid loop(){ foo(); }', /Line 2: foo\(\)/], ['void setup(){}', /no loop/], ['void setup(){ int a[2]; a[5]=1; }\nvoid loop(){}', /outside the array/], ['void setup(){ x = 1; }\nvoid loop(){}', /not declared/],
    ['void setup(){ int z=0; int y=1/z; }\nvoid loop(){}', /Division by zero/], ['void setup(){ pinMode(6, OUTPUT); }\nvoid loop(){}', /flash/], ['void setup(){ pinMode(34, OUTPUT); }\nvoid loop(){}', /input only/], ['void r(){ r(); }\nvoid setup(){ r(); }\nvoid loop(){}', /deeply|stack/], ['#include <WiFi.h>\nvoid setup(){}\nvoid loop(){}', /WiFi\.h is not available/],
  ])('%#', (c, re) => expect(() => run(c, undefined, 50)).toThrow(re));
  test('an endless loop does not hang the page', () => { const t = performance.now(); run('void setup(){ while(true){} }\nvoid loop(){}', undefined, 200); expect(performance.now() - t).toBeLessThan(3000); });
  test('page objects are out of reach', () => { for (const c of ['window', 'fetch("x")', 'constructor', 'eval("1")']) expect(() => run(`void setup(){ ${c}; }\nvoid loop(){}`, undefined, 50)).toThrow(); });
});

describe('generated firmware runs on its own wiring', () => {
  test.each(TEMPLATES.map((t) => [t.id]))('%s uses only wired pins', (id) => { const g = generate(T(id)); expect(lintPins(g.code, T(id))).toEqual([]); expect(run(g.code, T(id)).w.serial).toContain('Ready'); });
  const go = (id: string, env: Partial<Env> = {}, edit?: (b: Bench) => void) => { const b = T(id), code = generate(b).code; edit?.(b); return run(code, b, 5000, env).w; };
  test('LED current is computed', () => { const b = T('blink'), { w } = run('void setup(){ pinMode(23, OUTPUT); digitalWrite(23, HIGH); }\nvoid loop(){ delay(10); }', b, 50); expect(w.ledCurrents().led! * 1000).toBeCloseTo(6.1, 0); });
  test('climate shows sensor values', () => { const w = go('climate', { temperature: 40 }); expect(w.serial).toMatch(/Temperature: (39\.9|40\.[01])/); expect(w.oled[0]).toMatch(/^Temp {2}(40\.|39\.9)/); });
  test('sensor stops answering when its data wire is cut', () => expect(go('climate', {}, (b) => { b.wires = b.wires.filter((w) => !(w.b.uid === 'bme' && w.b.pin === 'SDA')); }).serial).toContain('BME280 not found'));
  test('pump follows the level', () => { expect(Object.values(go('tank', { distance: 120 }).relays())).toEqual([true]); expect(Object.values(go('tank', { distance: 20 }).relays())).toEqual([false]); });
  test('no echo stops the pump', () => expect(Object.values(go('tank', { distance: 450 }).relays())).toEqual([false]));
  test('Modbus reply is decoded and CRC checked', () => expect(go('modbus', { meterV: 228.4, meterA: 3.5 }).serial).toContain('Meter: 228.4 V  3.50 A  799 W'));
  test('Modbus times out when B is cut', () => expect(go('modbus', {}, (b) => { b.wires = b.wires.filter((w) => !(w.b.uid === 'met' && w.b.pin === 'B')); }).serial).toContain('Modbus error 1'));
  test('Modbus exception for a register outside the map', () => { const b = T('modbus'); expect(run(generate(b).code.replace('SLAVE_ID, 0, 3', 'SLAVE_ID, 0, 5'), b).w.serial).toContain('Modbus error 3'); });
  test('radar frame gives distance', () => expect(go('radar', { distance: 142 }).serial).toContain('Radar target at 142 cm'));
  test('servo follows the knob', () => expect(Object.values(go('servo', { pot: 50 }).servo)[0]).toBeCloseTo(90, -0.5));
  test('load cell and tare', () => { const b = T('strain'), w = new World(validate(b), { ...DEFAULT_ENV, load: 1.2 }), s = new Sketch(generate(b).code, w); s.advance(2000); expect(w.serial).toMatch(/Load: 1\.(19|20)\d kg/); w.serialIn.push(116); s.advance(3000); expect(w.serial).toMatch(/Tared[\s\S]*Load: -?0\.00\d kg/); });
  test('vibration alarm', () => { expect(go('vibration', { tilt: 60 }).serial).toMatch(/vibration \d/); });
  test('LoRa packet', () => expect(go('lora').packets[0]?.text).toMatch(/^T=3[01]/));
  test('a device that is not wired gets no code and a note', () => { const b = T('blink'); b.parts.push({ uid: 'd', partId: 'dht22', x: 0, z: 0, rot: 0, props: {} }); const g = generate(b); expect(g.code).not.toContain('DHT'); expect(g.notes.join()).toContain('DHT22 was skipped'); });
});

import { PART, pinOf } from './parts';
import type { Bench, Inst, PartDef, PinDef, PinRef } from './types';

export const key = (r: PinRef) => `${r.uid}|${r.pin}`;

export interface NetPin { inst: Inst; part: PartDef; pin: PinDef }

/** Electrical connectivity: which pins share a node, after wires and in-part links are joined. */
export class Nets {
  private parent = new Map<string, string>();
  readonly byNet = new Map<string, NetPin[]>();
  readonly inst = new Map<string, Inst>();

  constructor(readonly bench: Bench) {
    for (const p of bench.parts) {
      const def = PART[p.partId];
      if (!def) continue;
      this.inst.set(p.uid, p);
      for (const pin of def.pins) this.parent.set(`${p.uid}|${pin.id}`, `${p.uid}|${pin.id}`);
      for (const g of def.internal ?? []) for (const x of g.slice(1)) this.union(`${p.uid}|${g[0]}`, `${p.uid}|${x}`);
    }
    for (const w of bench.wires) if (this.parent.has(key(w.a)) && this.parent.has(key(w.b))) this.union(key(w.a), key(w.b));
    for (const p of bench.parts) for (const pin of PART[p.partId]?.pins ?? []) {
      const n = this.net(p.uid, pin.id);
      const list = this.byNet.get(n) ?? [];
      list.push({ inst: p, part: PART[p.partId]!, pin });
      this.byNet.set(n, list);
    }
  }
  private find(k: string): string {
    let r = k;
    while (this.parent.get(r) !== r) r = this.parent.get(r)!;
    this.parent.set(k, r);
    return r;
  }
  private union(a: string, b: string) { this.parent.set(this.find(a), this.find(b)); }

  net(uid: string, pin: string): string { return this.find(`${uid}|${pin}`); }
  pins(net: string): NetPin[] { return this.byNet.get(net) ?? []; }
  mates(uid: string, pin: string): NetPin[] { return this.pins(this.net(uid, pin)).filter((p) => !(p.inst.uid === uid && p.pin.id === pin)); }
  connected(uid: string, pin: string): boolean { return this.mates(uid, pin).some((p) => p.inst.uid !== uid); }

  /** Nets reachable through resistors, potentiometers and buttons, without crossing `stop` nets. */
  cluster(net: string, stop: Set<string>): Set<string> {
    const seen = new Set([net]);
    const q = [net];
    while (q.length) {
      for (const p of this.pins(q.pop()!)) {
        if (!['resistor', 'pot-10k', 'button'].includes(p.part.id)) continue;
        for (const o of p.part.pins) {
          const n = this.net(p.inst.uid, o.id);
          if (!seen.has(n) && !stop.has(n)) { seen.add(n); q.push(n); }
        }
      }
    }
    return seen;
  }

  /** GPIO that reaches this pin directly, or through one series resistor. */
  gpioFor(uid: string, pin: string): { gpio: number; mcu: string; pin: PinDef; viaResistor: boolean } | null {
    const n = this.net(uid, pin);
    const direct = this.pins(n).find((p) => p.pin.gpio !== undefined);
    if (direct) return { gpio: direct.pin.gpio!, mcu: direct.inst.uid, pin: direct.pin, viaResistor: false };
    for (const p of this.pins(n)) {
      if (p.part.id !== 'resistor') continue;
      const other = this.net(p.inst.uid, p.pin.id === '1' ? '2' : '1');
      const g = this.pins(other).find((x) => x.pin.gpio !== undefined);
      if (g) return { gpio: g.pin.gpio!, mcu: g.inst.uid, pin: g.pin, viaResistor: true };
    }
    return null;
  }
}

/** "R1", "HC-SR04 1" style labels that stay stable while the bench is edited. */
export function labels(bench: Bench): Record<string, string> {
  const total: Record<string, number> = {};
  for (const p of bench.parts) total[p.partId] = (total[p.partId] ?? 0) + 1;
  const n: Record<string, number> = {};
  const out: Record<string, string> = {};
  for (const p of bench.parts) {
    const d = PART[p.partId];
    if (!d) continue;
    n[p.partId] = (n[p.partId] ?? 0) + 1;
    const short = SHORT[p.partId] ?? d.name;
    out[p.uid] = total[p.partId]! > 1 ? `${short} ${n[p.partId]}` : short;
  }
  return out;
}
const SHORT: Record<string, string> = {
  'esp32-devkit-v1': 'ESP32', 'hlk-ld2410c': 'LD2410C', 'hc-sr04': 'HC-SR04', dht22: 'DHT22', bme280: 'BME280', mpu6050: 'MPU-6050', ina219: 'INA219', hx711: 'HX711',
  'load-cell': 'Load cell', 'pot-10k': 'Pot', button: 'Button', max3485: 'MAX3485', max485: 'MAX485', 'modbus-meter': 'Meter', rfm95w: 'RFM95W', 'antenna-865': 'Antenna', ssd1306: 'OLED',
  'led-red': 'LED', 'relay-1ch': 'Relay', sg90: 'Servo', resistor: 'Resistor', lm2596: 'Buck', 'psu-5v': '5 V supply', 'psu-12v': '12 V supply', 'psu-24v': '24 V supply', 'liion-18650': 'Li-ion cell',
};
export const refLabel = (bench: Bench, r: PinRef) => {
  const i = bench.parts.find((p) => p.uid === r.uid);
  return i ? `${labels(bench)[r.uid]} ${pinOf(i.partId, r.pin)?.label ?? r.pin}` : '?';
};

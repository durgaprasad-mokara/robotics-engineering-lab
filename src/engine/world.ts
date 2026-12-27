import { PART } from './parts';
import type { Env } from './types';
import { solveBench, type Validation } from './validate';

export function crc16(d: number[]): number {
  let c = 0xffff;
  for (const x of d) { c ^= x; for (let b = 0; b < 8; b++) c = c & 1 ? (c >> 1) ^ 0xa001 : c >> 1; }
  return c;
}

interface Uart { rx: number; tx: number; baud: number; inbox: { b: number; at: number }[]; out: number[]; outEnd: number; nextFrame: number }

/** The virtual hardware that a sketch talks to. A device answers only if it is wired and powered. */
export class World {
  serial = '';
  serialIn: number[] = [];
  mode = new Map<number, number>(); // 0 input, 1 output, 2 input pull-up
  level = new Map<number, number>();
  duty = new Map<number, number>();
  servo: Record<string, number> = {};
  oled: string[] = [];
  packets: { at: number; text: string }[] = [];
  uarts = new Map<number, Uart>();
  i2cPins: [number, number] = [21, 22];
  events: string[] = [];
  private voltKey = '';
  private voltCache: Record<string, number> = {};
  private stateKey() { return [...this.mode].map(([p, m]) => `${p}:${m}:${this.level.get(p) ?? 0}`).join() + this.env.button + this.env.pot; }
  private cacheKey = '';
  private cache: Record<string, number> = {};

  constructor(readonly v: Validation, public env: Env) {}

  private parts(id: string) { return [...this.v.nets.inst.values()].filter((p) => p.partId === id && this.v.powered.has(p.uid)); }
  private gpio(uid: string, pin: string) { return this.v.nets.gpioFor(uid, pin)?.gpio; }
  once(msg: string) { if (!this.events.includes(msg)) this.events.push(msg); }

  setMode(p: number, m: number) {
    if (p >= 6 && p <= 11) throw new Error(`GPIO${p} is used by the flash chip. A real board would crash here.`);
    if (p >= 34 && p <= 39 && m !== 0) throw new Error(`GPIO${p} is input only, so it cannot be OUTPUT or INPUT_PULLUP.`);
    this.mode.set(p, m);
    if (m === 1) this.events = this.events.filter((e) => !e.startsWith(`digitalWrite(${p}) ran before`));
  }
  write(p: number, on: number) { this.level.set(p, on ? 1 : 0); this.duty.delete(p); }
  pwm(p: number, d: number) { this.mode.set(p, 1); this.level.set(p, d > 0 ? 1 : 0); this.duty.set(p, Math.max(0, Math.min(1, d))); }

  digitalRead(p: number): number {
    if (this.mode.get(p) === 1) return this.level.get(p) ?? 0;
    for (const r of this.parts('hlk-ld2410c')) if (this.gpio(r.uid, 'OUT') === p) return this.env.presence ? 1 : 0;
    const volts = this.volts(p);
    if (volts === null) { this.once(`GPIO${p} is floating: nothing drives it, so digitalRead() is random.`); return Math.random() > 0.5 ? 1 : 0; }
    return volts > 1.65 ? 1 : 0;
  }
  analogRead(p: number): number {
    const volts = this.volts(p);
    if (volts === null) { this.once(`GPIO${p} is floating: analogRead() returns noise.`); return Math.floor(Math.random() * 900); }
    return Math.max(0, Math.min(4095, Math.round((volts / 3.3) * 4095)));
  }
  /** Node voltage at a GPIO used as an input, or null if nothing defines it. */
  private volts(p: number): number | null {
    const { nets } = this.v;
    const mcu = [...nets.inst.values()].find((i) => i.partId === 'esp32-devkit-v1');
    const pin = mcu && PART[mcu.partId]!.pins.find((x) => x.gpio === p);
    if (!mcu || !pin) return null;
    const net = nets.net(mcu.uid, pin.id);
    const pull = this.mode.get(p) === 2;
    const stop = new Set(this.v.supplies.flatMap((s) => [s.net, s.gnd]));
    if (!pull && !nets.connected(mcu.uid, pin.id)) return null;
    if (!pull && ![...nets.cluster(net, stop)].some((n) => nets.pins(n).some((x) => ['resistor', 'pot-10k', 'button'].includes(x.part.id)))) {
      return stop.has(net) ? this.v.supplies.find((s) => s.net === net)?.vMax ?? 0 : null;
    }
    const k = this.stateKey();
    if (k !== this.voltKey) { this.voltKey = k; this.voltCache = solveBench(nets, this.v.supplies, this.v.powered, this.gpioMap(), undefined, { button: this.env.button, pot: this.env.pot }).v; }
    return this.voltCache[net] ?? 0;
  }
  private gpioMap() {
    const m = new Map<number, { level: number; pull?: boolean }>();
    for (const [p, mo] of this.mode) {
      if (mo === 1) m.set(p, { level: this.level.get(p) ? 3.3 : 0 });
      if (mo === 2) m.set(p, { level: 3.3, pull: true });
    }
    return m;
  }

  /** Echo pulse width in microseconds, or 0 for a timeout. */
  pulseIn(p: number): number {
    for (const u of this.parts('hc-sr04')) if (this.gpio(u.uid, 'ECHO') === p) {
      const t = this.gpio(u.uid, 'TRIG');
      if (t === undefined || this.mode.get(t) !== 1) { this.once('HC-SR04 was never triggered: TRIG is not an output.'); return 0; }
      return this.env.distance < 2 || this.env.distance > 400 ? 0 : (this.env.distance * 2) / 0.0343;
    }
    return 0;
  }
  dht(p: number) { return this.parts('dht22').some((d) => this.gpio(d.uid, 'DATA') === p) ? { t: this.env.temperature, h: this.env.humidity } : null; }
  i2c(id: string, addr: number): boolean {
    return this.parts(id).some((d) => PART[id]!.i2c === addr && this.gpio(d.uid, 'SDA') === this.i2cPins[0] && this.gpio(d.uid, 'SCL') === this.i2cPins[1])
      && !this.v.findings.some((f) => (f.code === 'i2c-swap' || f.code === 'i2c-address') && f.severity === 'error');
  }
  hx(dt: number, sck: number): number | null {
    const { nets } = this.v;
    const h = this.parts('hx711').find((x) => this.gpio(x.uid, 'DT') === dt && this.gpio(x.uid, 'SCK') === sck);
    if (!h) return null;
    const ok = ['E+', 'E-', 'A+', 'A-'].every((q) => nets.mates(h.uid, q).some((m) => m.part.id === 'load-cell' && m.pin.id === q));
    if (!ok) { this.once('HX711 answers, but the load cell bridge is not wired correctly, so the reading is meaningless.'); return Math.round((Math.random() - 0.5) * 8e6); }
    return Math.round(this.env.load * 420000 + (Math.random() - 0.5) * 400);
  }
  lora(ss: number, rst: number, dio: number) { return this.parts('rfm95w').some((r) => this.gpio(r.uid, 'NSS') === ss && this.gpio(r.uid, 'RST') === rst && this.gpio(r.uid, 'DIO0') === dio); }
  attachServo(p: number, a: number) { for (const s of this.parts('sg90')) if (this.gpio(s.uid, 'SIG') === p) this.servo[s.uid] = Math.max(0, Math.min(180, a)); }

  /* ---- UART ---- */
  uartBegin(port: number, baud: number, rx: number, tx: number) { this.uarts.set(port, { rx, tx, baud, inbox: [], out: [], outEnd: 0, nextFrame: 0 }); }
  uartWrite(port: number, bytes: number[], now: number) {
    const u = this.uarts.get(port);
    if (!u) return;
    for (const t of [...this.parts('max3485'), ...this.parts('max485')]) if (this.gpio(t.uid, 'DI') === u.tx) {
      const de = this.gpio(t.uid, 'DE');
      if (de === undefined || !this.level.get(de)) { this.once('Bytes were sent while DE was low, so the RS-485 driver was off.'); return; }
      u.out.push(...bytes);
      u.outEnd = Math.max(u.outEnd, now) + (bytes.length * 10000) / u.baud;
      this.modbus(u, t.uid);
    }
  }
  txEnd(port: number) { return this.uarts.get(port)?.outEnd ?? 0; }
  private modbus(u: Uart, tr: string) {
    if (u.out.length < 8) return;
    const q = u.out.splice(0, 8);
    const { nets } = this.v;
    const linked = [...nets.inst.values()].some((m) => m.partId === 'modbus-meter' && nets.net(m.uid, 'A') === nets.net(tr, 'A') && nets.net(m.uid, 'B') === nets.net(tr, 'B') && nets.net(tr, 'A') !== nets.net(tr, 'B'));
    if (!linked) return;
    if (u.baud !== 9600) { this.once(`The meter uses 9600 baud, but the sketch opened the port at ${u.baud}.`); return; }
    if (q[0] !== 1 || crc16(q.slice(0, 6)) !== (q[6]! | (q[7]! << 8))) return;
    const start = (q[2]! << 8) | q[3]!, n = (q[4]! << 8) | q[5]!;
    const map = [Math.round(this.env.meterV * 10), Math.round(this.env.meterA * 100), Math.round(this.env.meterV * this.env.meterA)];
    let r: number[];
    if (q[1] !== 4) r = [1, q[1]! | 0x80, 1];
    else if (n < 1 || start + n > map.length) r = [1, 0x84, 2];
    else r = [1, 4, n * 2, ...map.slice(start, start + n).flatMap((x) => [(x >> 8) & 255, x & 255])];
    const c = crc16(r);
    r.push(c & 255, c >> 8);
    const byte = 10000 / u.baud, t0 = u.outEnd + 5;
    // The transceiver only passes the reply if the receiver is enabled when it arrives.
    const re = this.gpio(tr, 'RE');
    r.forEach((b, i) => u.inbox.push({ b, at: t0 + byte * (i + 1), gate: re } as { b: number; at: number }));
  }
  uartPoll(port: number, now: number): number[] {
    const u = this.uarts.get(port);
    if (!u) return [];
    for (const r of this.parts('hlk-ld2410c')) if (this.gpio(r.uid, 'TX') === u.rx) {
      if (u.baud !== 256000) { this.once(`The radar sends at 256000 baud, but the sketch opened the port at ${u.baud}.`); continue; }
      if (now >= u.nextFrame) {
        u.nextFrame = now + 100;
        const d = Math.round(this.env.distance), s = this.env.presence ? 2 : 0;
        const f = [0xf4, 0xf3, 0xf2, 0xf1, 13, 0, 2, 0xaa, s, 0, 0, 0, d & 255, d >> 8, 60, d & 255, d >> 8, 0x55, 0, 0xf8, 0xf7, 0xf6, 0xf5];
        for (const b of f) if (u.inbox.length < 256) u.inbox.push({ b, at: now });
      }
    }
    u.inbox = u.inbox.filter((x) => {
      const g = (x as { gate?: number }).gate;
      return !(g !== undefined && x.at <= now && this.level.get(g));
    });
    return u.inbox.filter((x) => x.at <= now).map((x) => x.b);
  }
  uartRead(port: number, now: number): number {
    if (!this.uartPoll(port, now).length) return -1;
    return this.uarts.get(port)!.inbox.shift()!.b;
  }

  /* ---- visible outputs ---- */
  ledCurrents(): Record<string, number> {
    const k = this.stateKey();
    if (k !== this.cacheKey) {
      this.cacheKey = k;
      const r = solveBench(this.v.nets, this.v.supplies, this.v.powered, this.gpioMap(), undefined, { button: this.env.button, pot: this.env.pot });
      this.cache = Object.fromEntries(Object.entries(r.i).filter(([n]) => n.startsWith('D_')).map(([n, a]) => [n.slice(2), Math.max(0, a)]));
    }
    const out: Record<string, number> = {};
    for (const uid in this.cache) {
      const g = this.gpio(uid, 'A');
      out[uid] = this.cache[uid]! * (g !== undefined ? this.duty.get(g) ?? 1 : 1);
    }
    return out;
  }
  relays(): Record<string, boolean> {
    return Object.fromEntries([...this.v.nets.inst.values()].filter((p) => p.partId === 'relay-1ch').map((r) => {
      const g = this.gpio(r.uid, 'IN');
      return [r.uid, this.v.powered.has(r.uid) && g !== undefined && this.mode.get(g) === 1 && !this.level.get(g)];
    }));
  }
  boardLed() { return this.mode.get(2) === 1 && !!this.level.get(2); }
}

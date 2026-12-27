import { LED_RED, solveOp, type El } from './circuit';
import { labels, Nets } from './nets';
import type { Bench, Finding, Inst, PartDef, PinDef, Severity } from './types';

export interface Supply { uid: string; label: string; net: string; gnd: string; vMin: number; vMax: number; maxA: number; kind: 'source' | 'usb' | 'reg'; typ: number; peak: number }
export interface Validation {
  findings: Finding[];
  nets: Nets;
  supplies: Supply[];
  /** Parts with a valid supply and return path. */
  powered: Set<string>;
  /** True when a finding could damage hardware or hurt someone: simulation is refused. */
  blocked: boolean;
  /** Worst-case current in each LED, amps. */
  ledA: Record<string, number>;
}

/** Assumptions used by the worst-case solve. Shown in the UI. */
export const ASSUMPTIONS = [
  'Every output is taken as high at the same moment, which is the worst case for voltage limits.',
  'GPIO output resistance is taken as 30 Ω and sensor output resistance as 50 Ω.',
  'I²C modules are assumed to have 4.7 kΩ pull-ups to their own VCC, and DHT22 modules 5.1 kΩ.',
  'Wires have no resistance. Connectors, cable length, noise and heat in enclosures are not checked.',
  'A USB 2.0 port is assumed to supply 500 mA.',
];

const V = (n: number) => `${Math.round(n * 100) / 100} V`;
const mA = (n: number) => `${n < 10 ? Math.round(n * 10) / 10 : Math.round(n)} mA`;

export function findSupplies(nets: Nets, lb: Record<string, string>): Supply[] {
  const out: Supply[] = [];
  const insts = [...nets.inst.values()];
  const add = (s: Omit<Supply, 'typ' | 'peak'>) => out.push({ ...s, typ: 0, peak: 0 });
  const defs = new Map<string, PartDef>();
  for (const l of nets.byNet.values()) for (const p of l) defs.set(p.inst.uid, p.part);
  for (const i of insts) {
    const d = defs.get(i.uid)!;
    if (d.source) add({ uid: i.uid, label: lb[i.uid]!, net: nets.net(i.uid, d.source.plus), gnd: nets.net(i.uid, d.source.minus), vMin: d.source.vMin, vMax: d.source.vMax, maxA: d.source.maxA, kind: 'source' });
    if (d.id === 'esp32-devkit-v1' && i.props.usb) add({ uid: i.uid, label: `${lb[i.uid]} USB`, net: nets.net(i.uid, 'VIN'), gnd: nets.net(i.uid, 'GND'), vMin: 4.6, vMax: 5, maxA: 0.5, kind: 'usb' });
  }
  const done = new Set<string>();
  for (let changed = true; changed;) {
    changed = false;
    for (const i of insts) {
      const r = defs.get(i.uid)!.regulator;
      if (!r || done.has(i.uid)) continue;
      const inNet = nets.net(i.uid, r.in), g = nets.net(i.uid, r.gnd);
      const up = out.find((s) => s.net === inNet && s.gnd === g);
      const vout = i.props.vout ?? 3.3;
      if (!up || up.vMin < Math.max(r.vin[0], vout + r.headroom) || up.vMax > r.vin[1]) continue;
      add({ uid: i.uid, label: `${lb[i.uid]} ${r.out}`, net: nets.net(i.uid, r.out), gnd: g, vMin: vout, vMax: vout, maxA: r.maxA, kind: 'reg' });
      done.add(i.uid);
      changed = true;
    }
  }
  return out;
}

export function validate(bench: Bench): Validation {
  const nets = new Nets(bench);
  const lb = labels(bench);
  const f: Finding[] = [];
  const say = (severity: Severity, code: string, title: string, detail: string, fix: string, ...uids: string[]) => {
    if (!f.some((x) => x.code === code && x.title === title)) f.push({ severity, code, title, detail, fix, uids });
  };
  const supplies = findSupplies(nets, lb);
  const defOf = new Map<string, PartDef>();
  for (const l of nets.byNet.values()) for (const p of l) defOf.set(p.inst.uid, p.part);
  const insts = [...nets.inst.values()];
  const plus = new Map<string, Supply[]>();
  for (const s of supplies) plus.set(s.net, [...(plus.get(s.net) ?? []), s]);
  const gnds = new Set(supplies.map((s) => s.gnd));

  /* ---- supplies: shorts and conflicts ---- */
  let shorted = false;
  for (const s of supplies) if (s.net === s.gnd) {
    shorted = true;
    say('danger', 'short', `Short circuit across ${s.label}`, `The positive and negative terminals of ${s.label} are joined by wires. Current is limited only by the supply and the wire.`, 'Remove the wire that joins positive to ground.', s.uid);
  }
  for (const s of supplies) if (!shorted && gnds.has(s.net)) {
    shorted = true;
    say('danger', 'short', `${s.label} positive is tied to another supply’s ground`, 'This connects supplies in series or shorts them, so downstream parts can see the sum of both voltages.', 'Join grounds to grounds only.', s.uid);
  }
  for (const [, list] of plus) if (list.length > 1) {
    const usb = list.find((s) => s.kind === 'usb'), other = list.find((s) => s.kind !== 'usb')!;
    if (usb && Math.abs(other.vMax - 5) < 0.3) say('warning', 'backfeed', `${other.label} and USB both feed VIN`, 'Current can flow back into your computer’s USB port on boards that have no blocking diode.', 'Unplug USB when you use the external supply, or switch off USB power in the part’s settings.', other.uid, usb.uid);
    else say('danger', 'conflict', `${list.map((s) => s.label).join(' and ')} are connected together`, `These outputs are at ${list.map((s) => V(s.vMax)).join(' and ')}. The higher one forces current into the lower one.`, 'Give each supply its own net.', ...list.map((s) => s.uid));
  }

  /* ---- each part’s supply ---- */
  const powered = new Set<string>();
  for (const i of insts) {
    const d = defOf.get(i.uid)!;
    const name = lb[i.uid]!;
    const wired = d.pins.some((p) => nets.connected(i.uid, p.id));
    if (!wired) {
      if (d.id !== 'esp32-devkit-v1') say('info', 'unwired', `${name} is not wired yet`, 'It has no connections, so nothing about it can be checked.', 'Connect its pins, or remove it.', i.uid);
      if (d.id === 'esp32-devkit-v1' && i.props.usb) powered.add(i.uid);
      continue;
    }
    for (const p of d.pins) if (p.required && !nets.connected(i.uid, p.id)) {
      if (p.kind === 'rf') { if (d.id === 'rfm95w') say('danger', 'no-antenna', `${name} has no antenna`, 'Transmitting with nothing on ANT reflects power back into the radio and can damage its output stage.', 'Connect an 865 MHz antenna to ANT.', i.uid); continue; }
      if (d.source) continue;
      say('error', 'open-pin', `${name} ${p.label} is not connected`, p.kind === 'gnd' ? 'Without ground there is no return path for current.' : `${name} needs this pin to work.`, `Wire ${p.label}.`, i.uid);
    }
    const pin = d.pins.find((p) => p.kind === 'power_in');
    if (!pin) { powered.add(i.uid); continue; }
    const g = d.pins.find((p) => p.kind === 'gnd')!;
    const vNet = nets.net(i.uid, pin.id), gNet = nets.net(i.uid, g.id);
    const feeds = plus.get(vNet) ?? [];
    if (d.id === 'esp32-devkit-v1' && i.props.usb && feeds.length < 2) { powered.add(i.uid); continue; }
    if (shorted && gnds.has(vNet)) continue; // the short is the finding; the rest follows from it
    if (gnds.has(vNet) && plus.has(gNet)) {
      say('danger', 'reversed', `${name} is powered backwards`, `${pin.label} is on ground and ${g.label} is on ${plus.get(gNet)![0]!.label}. Reverse polarity usually destroys the part at once.`, `Swap ${pin.label} and ${g.label}.`, i.uid);
      continue;
    }
    if (!feeds.length) {
      if (nets.connected(i.uid, pin.id)) {
        const gpio = nets.pins(vNet).find((p) => p.pin.gpio !== undefined);
        const reg = nets.pins(vNet).find((p) => p.part.regulator?.out === p.pin.id);
        if (gpio) say('error', 'gpio-power', `${name} is powered from a GPIO`, `${gpio.pin.label} is a signal pin and can supply only a few tens of milliamps.`, 'Use the 3V3 pin or an external supply.', i.uid);
        else if (reg) say('error', 'reg-off', `${name} gets no power because ${lb[reg.inst.uid]} is off`, 'The converter’s own input is missing, too low for its output setting, or too high.', `Check the supply on ${lb[reg.inst.uid]}’s input.`, i.uid, reg.inst.uid);
        else say('error', 'no-supply', `${name} has no supply on ${pin.label}`, 'The wire does not lead to a power source.', 'Connect it to a supply in its rated range.', i.uid);
      }
      continue;
    }
    const s = feeds.find((x) => x.gnd === gNet);
    if (!s) {
      if (nets.connected(i.uid, g.id)) say('error', 'no-common-ground', `${name} does not share a ground with ${feeds[0]!.label}`, 'Current leaves the supply but has no path back, and signals have no common reference.', 'Join the grounds.', i.uid, feeds[0]!.uid);
      continue;
    }
    const [lo, hi] = pin.range!;
    if (s.vMax > hi + 1e-6) { say('danger', 'over-voltage', `${name} would get ${V(s.vMax)}, above its ${V(hi)} limit`, `${pin.label} accepts ${V(lo)} to ${V(hi)}. ${s.label} is too high and can destroy it.`, hi < 4 ? 'Power it from 3V3.' : 'Add a buck converter, or choose a lower supply.', i.uid, s.uid); continue; }
    if (s.vMin < lo - 1e-6) { say('error', 'under-voltage', `${name} may get only ${V(s.vMin)}, below its ${V(lo)} minimum`, `${s.label} ranges from ${V(s.vMin)} to ${V(s.vMax)}.`, 'Use a higher supply or a boost converter.', i.uid, s.uid); if (d.regulator || s.vMax < lo) continue; }
    if (d.regulator && s.vMin < (i.props.vout ?? 3.3) + d.regulator.headroom) { say('error', 'dropout', `${name} cannot make ${V(i.props.vout ?? 3.3)} from ${V(s.vMin)}`, `A buck converter needs about ${V(d.regulator.headroom)} more at its input than at its output.`, 'Raise the input voltage or lower the output setting.', i.uid); continue; }
    if (d.mA?.supplyMin && s.maxA * 1000 < d.mA.supplyMin) say('warning', 'weak-supply', `${name} asks for a supply of at least ${d.mA.supplyMin} mA`, `${s.label} is rated ${mA(s.maxA * 1000)}.`, 'Use a stronger supply.', i.uid);
    powered.add(i.uid);
    if (d.id === 'esp32-devkit-v1' && s.vMax > 6) {
      const w = (s.vMax - 3.3) * 0.08;
      say('warning', 'heat', `${name}’s regulator will run hot from ${V(s.vMax)}`, `It is a linear regulator, so it turns the difference into heat: about ${w.toFixed(1)} W at the 80 mA average, and ${((s.vMax - 3.3) * 0.5).toFixed(1)} W during 500 mA Wi-Fi peaks.`, 'Use a buck converter set to 5 V in front of VIN.', i.uid);
    }
  }

  /* ---- current budget, from loads back to sources ---- */
  const supplyFor = (i: Inst, d: PartDef) => {
    const pin = d.pins.find((p) => p.kind === 'power_in');
    return pin ? supplies.find((s) => s.net === nets.net(i.uid, pin.id) && s.uid !== i.uid) ?? supplies.find((s) => s.net === nets.net(i.uid, pin.id)) : undefined;
  };
  for (const i of insts) {
    const d = defOf.get(i.uid)!;
    if (!d.mA || !powered.has(i.uid)) continue;
    const s = d.id === 'esp32-devkit-v1' ? supplies.find((x) => x.uid === i.uid && x.kind === 'reg') : supplyFor(i, d);
    if (s) { s.typ += d.mA.typ; s.peak += d.mA.peak; }
  }
  for (const s of [...supplies].reverse()) {
    if (s.kind !== 'reg') continue;
    const i = nets.inst.get(s.uid)!, d = defOf.get(s.uid)!;
    const up = d.id === 'esp32-devkit-v1' && i.props.usb ? supplies.find((x) => x.uid === i.uid && x.kind === 'usb') : supplyFor(i, d);
    if (!up || up === s) continue;
    const k = d.id === 'lm2596' ? s.vMax / (up.vMin * 0.8) : 1;
    up.typ += s.typ * k; up.peak += s.peak * k;
  }
  for (const s of supplies) {
    const lim = s.maxA * 1000;
    if (s.typ > lim) say('error', 'over-current', `${s.label} is overloaded: about ${mA(s.typ)} of ${mA(lim)}`, 'The average load is more than the supply can give. It will sag or shut down.', 'Use a stronger supply or move loads to another one.', s.uid);
    else if (s.peak > lim) say('warning', 'peak-current', `${s.label} may sag at peak load: up to ${mA(s.peak)} of ${mA(lim)}`, s.kind === 'usb' ? 'A USB 2.0 port guarantees 500 mA. If Wi-Fi transmits while the other parts peak, the ESP32 can brown out.' : 'Average current is fine, but short peaks can exceed the rating.', s.kind === 'usb' ? 'Use a 1 A or larger USB adapter, or an external 5 V supply on VIN with USB unplugged.' : 'Allow more headroom, or add a bulk capacitor near the load.', s.uid);
  }

  /* ---- signals: direction and role ---- */
  for (const [, pins] of nets.byNet) {
    if (pins.length < 2) continue;
    const mcu = pins.find((p) => p.pin.gpio !== undefined);
    const outs = pins.filter((p) => p.pin.kind === 'out' && p.pin.role !== 'MISO');
    if (outs.length > 1) say('error', 'contention', `${outs.map((p) => `${lb[p.inst.uid]} ${p.pin.label}`).join(' and ')} drive the same wire`, 'Two outputs fight each other when one is high and the other low.', 'Give each output its own GPIO. For serial links, cross TX with RX.', ...outs.map((p) => p.inst.uid));
    const roles = new Set(pins.map((p) => p.pin.role));
    const ids = pins.map((p) => p.inst.uid);
    if (roles.has('SDA') && roles.has('SCL')) say('error', 'i2c-swap', 'SDA and SCL are swapped or joined', 'I²C data and clock are on the same wire, so no device can answer.', 'Connect SDA to SDA and SCL to SCL.', ...ids);
    if (roles.has('A') && roles.has('B') && pins.some((p) => p.pin.kind === 'bus')) say('error', 'rs485-swap', 'RS-485 A and B are swapped or joined', 'The receiver sees every bit inverted, so nothing decodes.', 'Connect A to A and B to B. If a real meter does not answer, try swapping: makers label them differently.', ...ids);
    const bridge = pins.filter((p) => p.pin.kind === 'bridge');
    if (new Set(bridge.map((p) => p.pin.role)).size > 1) say('error', 'bridge', 'Load cell wires are mixed up', `${bridge.map((p) => `${lb[p.inst.uid]} ${p.pin.label}`).join(' is joined to ')}.`, 'Match E+ to E+, E− to E−, A+ to A+ and A− to A−.', ...ids);
    if (roles.has('SDA')) {
      const seen = new Map<number, string>();
      for (const p of pins) if (p.pin.role === 'SDA' && p.part.i2c) {
        const o = seen.get(p.part.i2c);
        if (o) say('error', 'i2c-address', `${lb[o]} and ${lb[p.inst.uid]} share I²C address 0x${p.part.i2c.toString(16)}`, 'Both answer at the same time and corrupt the data.', 'Change the address jumper on one of them, or use a second I²C bus.', o, p.inst.uid);
        else seen.set(p.part.i2c, p.inst.uid);
      }
    }
    if (mcu) {
      const g = mcu.pin, who = `${lb[mcu.inst.uid]} ${g.label}`;
      const others = pins.filter((p) => p.pin.gpio === undefined);
      const needsOut = others.find((p) => (p.pin.kind === 'in' || p.pin.kind === 'io') && p.part.category !== 'Passives');
      if (g.inputOnly && needsOut) say('error', 'input-only', `${who} cannot drive ${lb[needsOut.inst.uid]} ${needsOut.pin.label}`, 'GPIO34, 35, 36 and 39 are input only. They have no output driver and no internal pull-up.', 'Move the wire to another GPIO, such as 25, 26 or 27.', mcu.inst.uid, needsOut.inst.uid);
      if (g.inputOnly && others.some((p) => p.part.id === 'button')) say('warning', 'no-pullup', `${who} has no internal pull-up for the button`, 'The input floats when the button is open.', 'Use another GPIO, or add a 10 kΩ pull-up to 3V3.', mcu.inst.uid);
      if (pins.filter((p) => p.pin.gpio !== undefined).length > 1) say('error', 'gpio-join', 'Two GPIOs are wired together', 'If both are outputs at different levels they short each other.', 'Use one GPIO for each signal.', mcu.inst.uid);
      if ((g.gpio === 1 || g.gpio === 3) && others.length) say('warning', 'uart0', `${who} is used by USB serial`, 'Uploads and the serial monitor share this pin.', 'Use another GPIO, such as 16 or 17.', mcu.inst.uid);
      if (g.strap && others.length) say(g.gpio === 12 || g.gpio === 2 ? 'warning' : 'info', 'strap', `${who} is a boot-strapping pin`, `At reset it ${g.strap}.`, 'Prefer a non-strapping GPIO, such as 25, 26, 27, 32 or 33.', mcu.inst.uid);
      if (others.some((p) => p.pin.role === 'WIPER')) {
        if (!g.adc) say('error', 'no-adc', `${who} cannot read an analog voltage`, 'This GPIO is not connected to an ADC.', 'Use GPIO32 to 36 or 39.', mcu.inst.uid);
        else if (g.adc === 2) say('warning', 'adc2', `${who} stops reading analog when Wi-Fi is on`, 'ADC2 is shared with the Wi-Fi radio.', 'Use an ADC1 pin: GPIO32 to 36 or 39.', mcu.inst.uid);
      }
    }
  }
  for (const i of insts) {
    const d = defOf.get(i.uid)!;
    if (d.id === 'max3485' || d.id === 'max485') {
      const a = nets.net(i.uid, 'A'), b = nets.net(i.uid, 'B');
      const term = insts.some((r) => r.partId === 'resistor' && r.props.ohms! <= 150 && new Set([a, b, nets.net(r.uid, '1'), nets.net(r.uid, '2')]).size === 2);
      if (!term && nets.connected(i.uid, 'A')) say('info', 'termination', 'No 120 Ω terminator between A and B', 'A short bench link works without one. On long cables, reflections corrupt data.', 'For a real installation, fit 120 Ω at each end of the cable.', i.uid);
      if (nets.connected(i.uid, 'DE') && nets.connected(i.uid, 'RE') && nets.net(i.uid, 'DE') !== nets.net(i.uid, 'RE')) say('info', 'de-re', `${lb[i.uid]} DE and RE̅ are on separate wires`, 'This works, but the generated firmware controls them with one GPIO.', 'Join DE and RE̅.', i.uid);
    }
    // Signal pins that go nowhere useful.
    for (const p of d.pins) if (p.required && ['in', 'out', 'io'].includes(p.kind) && p.gpio === undefined && nets.connected(i.uid, p.id) && !nets.gpioFor(i.uid, p.id)) say('error', 'no-gpio', `${lb[i.uid]} ${p.label} does not reach a controller pin`, 'The wire ends somewhere that cannot read or drive it.', `Connect ${p.label} to a GPIO.`, i.uid);
  }

  /* ---- worst-case DC solve: pin voltages and LED currents ---- */
  const ledA: Record<string, number> = {};
  if (!shorted && !f.some((x) => x.code === 'conflict' || x.code === 'reversed')) {
    const { v, i } = solveBench(nets, supplies, powered, null, defOf);
    for (const [net, pins] of nets.byNet) for (const p of pins) {
      if (p.pin.vMax === undefined) continue;
      const volts = v[net] ?? 0;
      if (volts > p.pin.vMax + 0.05) {
        const src = pins.find((x) => x !== p && (x.pin.vHigh ?? 0) !== 0 && x.pin.gpio === undefined) ?? pins.find((x) => x !== p);
        say('danger', 'pin-voltage', `${lb[p.inst.uid]} ${p.pin.label} would see ${V(volts)}`, `Its limit is ${V(p.pin.vMax)}.${src ? ` The level comes from ${lb[src.inst.uid]} ${src.pin.label}.` : ''} Too much voltage damages the input, sometimes slowly.`, 'Add a divider (1 kΩ in series, 2 kΩ to ground turns 5 V into 3.3 V), use a level shifter, or power the sensor from 3V3 if it allows.', p.inst.uid, ...(src ? [src.inst.uid] : []));
      }
    }
    for (const x of insts) {
      if (x.partId === 'led-red') {
        const a = i[`D_${x.uid}`] ?? 0;
        ledA[x.uid] = a;
        const va = v[nets.net(x.uid, 'A')] ?? 0, vk = v[nets.net(x.uid, 'K')] ?? 0;
        if (a > 0.0201) say('danger', 'led-current', `${lb[x.uid]} would carry about ${mA(a * 1000)}`, 'A 5 mm LED is typically limited to 20 mA, and an ESP32 GPIO should also stay near that.', 'Put 220 Ω or more in series with it.', x.uid);
        else if (vk - va > 1) say('error', 'led-reversed', `${lb[x.uid]} is the wrong way round`, 'Its cathode is at the higher voltage, so no current flows.', 'Swap anode and cathode.', x.uid);
        else if (a > 0 && a < 0.0008 && nets.connected(x.uid, 'A') && nets.connected(x.uid, 'K')) say('info', 'led-dim', `${lb[x.uid]} will be dim: about ${(a * 1000).toFixed(2)} mA`, 'The series resistance is high, or the path is incomplete.', 'Try 220 to 1000 Ω.', x.uid);
      }
      if (x.partId === 'resistor') {
        const w = Math.abs(i[`R_${x.uid}`] ?? 0) ** 2 * x.props.ohms!;
        if (w > 0.25) say('error', 'resistor-power', `${lb[x.uid]} would dissipate ${w.toFixed(2)} W`, 'A quarter-watt resistor will overheat.', 'Use a larger resistance or a higher power rating.', x.uid);
      }
    }
  }
  if (!insts.some((i) => i.partId === 'esp32-devkit-v1') && insts.length) say('info', 'no-mcu', 'There is no controller on the bench', 'Firmware can only be generated and run with an ESP32.', 'Add an ESP32 DevKit V1.');

  const order: Severity[] = ['danger', 'error', 'warning', 'info'];
  f.sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity));
  return { findings: f, nets, supplies, powered, blocked: f.some((x) => x.severity === 'danger'), ledA };
}

/**
 * DC solve of the bench. With `gpio` null it uses the worst case (all outputs high).
 * With a map it uses the firmware’s actual pin levels: undefined means high impedance.
 */
export function solveBench(nets: Nets, supplies: Supply[], powered: Set<string>, gpio: Map<number, { level: number; pull?: boolean }> | null, defOf?: Map<string, PartDef>, opts: { button?: boolean; pot?: number } = {}): { v: Record<string, number>; i: Record<string, number> } {
  const defs = defOf ?? new Map([...nets.byNet.values()].flat().map((p) => [p.inst.uid, p.part] as const));
  const gset = new Set(supplies.map((s) => s.gnd));
  const node = (n: string) => (gset.has(n) ? '0' : n);
  const els: El[] = [];
  const used = new Set<string>();
  const vsrc = (net: string, volts: number, ohms: number) => {
    if (node(net) === '0') return;
    let k = 0;
    while (used.has(`V${k}_${net}`)) k++;
    used.add(`V${k}_${net}`);
    const mid = `~${k}_${net}`;
    els.push({ k: 'V', name: `V${k}_${net}`, a: mid, b: '0', w: { t: 'dc', v: volts } }, { k: 'R', name: `S${k}_${net}`, a: mid, b: net, v: ohms });
  };
  const rail = new Map<string, number>();
  for (const s of supplies) if (!rail.has(s.net)) { rail.set(s.net, s.vMax); vsrc(s.net, s.vMax, 0.01); }
  const stop = new Set([...rail.keys(), ...gset]);
  const vcc = (uid: string) => { const p = defs.get(uid)!.pins.find((x) => x.kind === 'power_in'); return p ? rail.get(nets.net(uid, p.id)) ?? 0 : 0; };

  for (const [net, pins] of nets.byNet) {
    if (node(net) !== '0') els.push({ k: 'R', name: `leak_${net}`, a: net, b: '0', v: 1e8 });
    for (const p of pins) {
      const uid = p.inst.uid;
      if (p.pin.gpio !== undefined) {
        if (gpio) {
          const g = gpio.get(p.pin.gpio);
          if (g && powered.has(uid)) vsrc(net, g.level, g.pull ? 45000 : 30);
          continue;
        }
        if (p.pin.inputOnly || !powered.has(uid) || !nets.connected(uid, p.pin.id)) continue;
        const cl = nets.cluster(net, stop);
        const driven = [...cl].some((n) => nets.pins(n).some((x) => x.pin.gpio === undefined && (x.pin.kind === 'out' || x.pin.vHigh !== undefined || x.part.id === 'pot-10k' || x.part.id === 'button')));
        if (!driven) vsrc(net, 3.3, 30);
      } else if ((p.pin.kind === 'out' || p.pin.vHigh !== undefined) && !gpio && powered.has(uid)) {
        const hi = p.pin.vHigh === -1 ? vcc(uid) : p.pin.vHigh!;
        vsrc(net, hi, p.pin.role === 'DATA' ? 5100 : 50);
      } else if ((p.pin.role === 'SDA' || p.pin.role === 'SCL') && powered.has(uid)) vsrc(net, vcc(uid), 4700);
    }
  }
  for (const inst of nets.inst.values()) {
    const n = (p: string) => node(nets.net(inst.uid, p));
    if (inst.partId === 'resistor') els.push({ k: 'R', name: `R_${inst.uid}`, a: n('1'), b: n('2'), v: inst.props.ohms! });
    if (inst.partId === 'led-red') els.push({ k: 'D', name: `D_${inst.uid}`, a: n('A'), b: n('K'), ...LED_RED });
    if (inst.partId === 'button') { if (opts.button ?? gpio === null) els.push({ k: 'R', name: `B_${inst.uid}`, a: n('1'), b: n('2'), v: 0.5 }); }
    if (inst.partId === 'pot-10k') {
      const x = opts.pot === undefined ? null : Math.max(0, Math.min(1, opts.pot / 100));
      // Worst case: the wiper sits at whichever end is higher.
      const top = x ?? ((rail.get(nets.net(inst.uid, '2')) ?? 0) >= (rail.get(nets.net(inst.uid, '1')) ?? 0) ? 1 : 0);
      els.push({ k: 'R', name: `PA_${inst.uid}`, a: n('1'), b: n('W'), v: 1 + 10000 * top }, { k: 'R', name: `PB_${inst.uid}`, a: n('W'), b: n('2'), v: 1 + 10000 * (1 - top) });
    }
  }
  if (!els.length) return { v: {}, i: {} };
  try {
    const r = solveOp(els);
    for (const g of gset) r.v[g] = 0;
    return r;
  } catch { return { v: {}, i: {} }; }
}

export type { PinDef };

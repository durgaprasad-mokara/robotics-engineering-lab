import { DV_COMP_MAP } from './components';
import type {
  DvCircuit,
  DvFaults,
  DvMission,
  DvMultimeterReading,
  DvPlacedComponent,
  DvSimState,
  MultimeterMode,
} from './types';

type Phase = 'L1' | 'L2' | 'L3' | 'N' | 'PE' | 'FLOAT';

class NetGraph {
  private parent = new Map<string, string>();
  constructor(circuit: DvCircuit) {
    for (const c of circuit.components) {
      const def = DV_COMP_MAP[c.componentId];
      if (!def) continue;
      for (const t of def.terminals) {
        const k = `${c.uid}:${t.id}`;
        this.parent.set(k, k);
      }
    }
  }
  find(k: string): string {
    if (!this.parent.has(k)) this.parent.set(k, k);
    let r = k;
    while (this.parent.get(r) !== r) r = this.parent.get(r)!;
    this.parent.set(k, r);
    return r;
  }
  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
  connected(a: string, b: string): boolean {
    return this.find(a) === this.find(b);
  }
}

function isContactClosed(c: DvPlacedComponent, a: string, b: string, coils: Record<string, boolean>, faults: DvFaults): boolean {
  const pair = [a, b].sort().join('-');
  switch (c.componentId) {
    case 'mcb':
    case 'mccb':
    case 'rccb':
    case 'rcbo':
      if (c.state.closed === false || c.state.tripped) return false;
      return pair === '1-2' || pair === '3-4' || pair === '5-6' || pair === 'N1-N2';
    case 'fuse':
      return !c.state.tripped && pair === '1-2';
    case 'terminal-block':
      return pair === '1-2';
    case 'neutral-bar':
      return ['N1', 'N2', 'N3', 'N4'].includes(a) && ['N1', 'N2', 'N3', 'N4'].includes(b);
    case 'earth-bar':
      return ['PE1', 'PE2', 'PE3', 'PE4'].includes(a) && ['PE1', 'PE2', 'PE3', 'PE4'].includes(b);
    case 'btn-start':
    case 'pb-no':
      return !!c.state.pressed && pair === '3-4';
    case 'btn-stop':
    case 'btn-estop':
    case 'pb-nc':
      return !c.state.pressed && pair === '1-2';
    case 'selector-switch':
      if (c.state.position === 1) return pair === '1-2';
      if (c.state.position === 2) return pair === '1-4';
      return false;
    case 'float-switch':
    case 'limit-switch':
      return c.state.closed !== false && pair === '1-2';
    case 'overload-relay': {
      const tripped = !!c.state.tripped || !!faults.overloadTrip;
      if (pair === 'L1-T1' || pair === 'L2-T2' || pair === 'L3-T3') return !tripped;
      if (pair === '95-96') return !tripped;
      if (pair === '97-98') return tripped;
      return false;
    }
    case 'contactor-k1':
    case 'contactor-k2': {
      const en = !!coils[c.uid];
      if (pair === '1-2' || pair === '3-4' || pair === '5-6') return en;
      if (pair === '13-14') return en; // NO self-hold
      if (pair === '21-22') return !en; // NC interlock
      return false;
    }
    case 'aux-contact': {
      const en = !!c.state.closed;
      if (pair === '13-14') return en;
      if (pair === '21-22') return !en;
      return false;
    }
    case 'timer-relay': {
      const en = !!coils[c.uid];
      return en && pair === '15-18';
    }
    default:
      return false;
  }
}

function internalPairs(c: DvPlacedComponent): Array<[string, string]> {
  switch (c.componentId) {
    case 'mcb':
    case 'mccb':
      return [['1', '2'], ['3', '4'], ['5', '6']];
    case 'rccb':
    case 'rcbo':
      return [['1', '2'], ['N1', 'N2']];
    case 'fuse':
    case 'terminal-block':
    case 'btn-stop':
    case 'btn-estop':
    case 'pb-nc':
    case 'float-switch':
    case 'limit-switch':
      return [['1', '2']];
    case 'btn-start':
    case 'pb-no':
      return [['3', '4']];
    case 'selector-switch':
      return [['1', '2'], ['1', '4']];
    case 'neutral-bar':
      return [['N1', 'N2'], ['N2', 'N3'], ['N3', 'N4']];
    case 'earth-bar':
      return [['PE1', 'PE2'], ['PE2', 'PE3'], ['PE3', 'PE4']];
    case 'overload-relay':
      return [['L1', 'T1'], ['L2', 'T2'], ['L3', 'T3'], ['95', '96'], ['97', '98']];
    case 'contactor-k1':
    case 'contactor-k2':
      return [['1', '2'], ['3', '4'], ['5', '6'], ['13', '14'], ['21', '22']];
    case 'aux-contact':
      return [['13', '14'], ['21', '22']];
    case 'timer-relay':
      return [['15', '18']];
    default:
      return [];
  }
}

/**
 * Deterministic circuit-continuity and control-logic solver.
 * Iterates until contactor coils & self-holding contacts reach steady state (max 6 passes).
 */
export function simulateCircuit(
  circuit: DvCircuit,
  running: boolean,
  prevCoils: Record<string, boolean> = {},
  faults: DvFaults = {},
): DvSimState {
  const messages: string[] = [];
  let coils = { ...prevCoils };
  let selfHolding: Record<string, boolean> = {};
  let shortCircuit: string | null = null;
  let potentials: DvSimState['potentials'] = {};
  const energizedWires: Record<string, boolean> = {};

  const activeWires = faults.openWire ? circuit.wires.slice(0, Math.max(0, circuit.wires.length - 1)) : circuit.wires;
  if (faults.openWire && circuit.wires.length > 0) {
    messages.push('Fault injected: simulated broken wire in circuit.');
  }
  if (faults.overloadTrip) {
    messages.push('Overload relay tripped because the simulated overload condition was activated.');
  }

  const solvePass = (curCoils: Record<string, boolean>) => {
    const g = new NetGraph(circuit);
    for (const w of activeWires) g.union(`${w.fromUid}:${w.fromTerminal}`, `${w.toUid}:${w.toTerminal}`);
    for (const c of circuit.components) {
      for (const [a, b] of internalPairs(c)) {
        if (isContactClosed(c, a, b, curCoils, faults)) g.union(`${c.uid}:${a}`, `${c.uid}:${b}`);
      }
    }

    const netPhase = new Map<string, Set<Phase>>();
    const addPhase = (node: string, ph: Phase) => {
      const root = g.find(node);
      if (!netPhase.has(root)) netPhase.set(root, new Set());
      netPhase.get(root)!.add(ph);
    };

    let hasSupply = false;
    if (running) {
      for (const c of circuit.components) {
        if (c.state.closed === false) continue;
        if (c.componentId === 'supply-3ph') {
          hasSupply = true;
          addPhase(`${c.uid}:L1`, 'L1');
          if (!faults.phaseLoss) addPhase(`${c.uid}:L2`, 'L2');
          addPhase(`${c.uid}:L3`, 'L3');
          addPhase(`${c.uid}:N`, 'N');
          addPhase(`${c.uid}:PE`, 'PE');
        } else if (c.componentId === 'supply-1ph') {
          hasSupply = true;
          addPhase(`${c.uid}:L`, 'L1');
          addPhase(`${c.uid}:N`, 'N');
          addPhase(`${c.uid}:PE`, 'PE');
        }
      }
    }

    let sc: string | null = null;
    for (const phases of netPhase.values()) {
      const live = (['L1', 'L2', 'L3'] as Phase[]).filter((p) => phases.has(p));
      if (live.length > 1) sc = `Short circuit detected between ${live.join(' and ')}!`;
      else if (live.length === 1 && (phases.has('N') || phases.has('PE'))) {
        sc = `Short circuit detected between ${live[0]} and ${phases.has('N') ? 'Neutral' : 'Earth'}!`;
      }
    }

    const readPhase = (uid: string, term: string): Phase => {
      const set = netPhase.get(g.find(`${uid}:${term}`));
      if (!set || set.size === 0) return 'FLOAT';
      if (set.has('L1')) return 'L1';
      if (set.has('L2')) return 'L2';
      if (set.has('L3')) return 'L3';
      if (set.has('N')) return 'N';
      if (set.has('PE')) return 'PE';
      return 'FLOAT';
    };

    const nextCoils: Record<string, boolean> = {};
    const nextHold: Record<string, boolean> = {};
    if (running && !sc) {
      for (const c of circuit.components) {
        if (c.componentId === 'contactor-k1' || c.componentId === 'contactor-k2' || c.componentId === 'timer-relay') {
          const pA1 = readPhase(c.uid, 'A1');
          const pA2 = readPhase(c.uid, 'A2');
          const isLive = (p: Phase) => p === 'L1' || p === 'L2' || p === 'L3';
          const en = (isLive(pA1) && pA2 === 'N') || (isLive(pA2) && pA1 === 'N');
          nextCoils[c.uid] = en;
          if (en && (c.componentId === 'contactor-k1' || c.componentId === 'contactor-k2')) {
            const p13 = readPhase(c.uid, '13');
            const p14 = readPhase(c.uid, '14');
            if (isLive(p13) && isLive(p14)) nextHold[c.uid] = true;
          }
        }
      }
    }
    return { g, hasSupply, sc, readPhase, nextCoils, nextHold };
  };

  let last = solvePass(coils);
  for (let i = 0; i < 5; i++) {
    const same =
      Object.keys(last.nextCoils).length === Object.keys(coils).length &&
      Object.keys(last.nextCoils).every((k) => !!last.nextCoils[k] === !!coils[k]);
    coils = last.nextCoils;
    selfHolding = last.nextHold;
    shortCircuit = last.sc;
    if (same) break;
    last = solvePass(coils);
  }
  coils = last.nextCoils;
  selfHolding = last.nextHold;
  shortCircuit = last.sc;

  // Populate terminal potentials & wire glow
  for (const c of circuit.components) {
    const def = DV_COMP_MAP[c.componentId];
    if (!def) continue;
    for (const t of def.terminals) {
      const ph = last.readPhase(c.uid, t.id);
      const acV = ph === 'L1' || ph === 'L2' || ph === 'L3' ? 230 : 0;
      potentials[`${c.uid}:${t.id}`] = { acV, phase: ph };
    }
  }
  for (const w of activeWires) {
    const ph = last.readPhase(w.fromUid, w.fromTerminal);
    energizedWires[w.id] = running && !shortCircuit && (ph === 'L1' || ph === 'L2' || ph === 'L3');
  }

  // Evaluate lamps & motors
  const lampsLit: Record<string, boolean> = {};
  let motorRunning = false;
  let motorDirection: 'FWD' | 'REV' | 'STOP' = 'STOP';
  let motorRpm = 0;

  if (running && !shortCircuit) {
    for (const c of circuit.components) {
      if (c.componentId === 'lamp-run' || c.componentId === 'lamp-trip') {
        const p1 = last.readPhase(c.uid, 'X1');
        const p2 = last.readPhase(c.uid, 'X2');
        const live = (p: Phase) => p === 'L1' || p === 'L2' || p === 'L3';
        lampsLit[c.uid] = (live(p1) && p2 === 'N') || (live(p2) && p1 === 'N');
      } else if (c.componentId === 'motor-3ph') {
        const u = last.readPhase(c.uid, 'U1');
        const v = last.readPhase(c.uid, 'V1');
        const w = last.readPhase(c.uid, 'W1');
        const phases = new Set([u, v, w]);
        if (phases.has('L1') && phases.has('L2') && phases.has('L3')) {
          motorRunning = true;
          const seq = `${u}-${v}-${w}`;
          motorDirection = seq === 'L1-L2-L3' || seq === 'L2-L3-L1' || seq === 'L3-L1-L2' ? 'FWD' : 'REV';
          motorRpm = 1448;
        }
      } else if (c.componentId === 'motor-1ph') {
        const l = last.readPhase(c.uid, 'L');
        const n = last.readPhase(c.uid, 'N');
        if ((l === 'L1' || l === 'L2' || l === 'L3') && n === 'N') {
          motorRunning = true;
          motorDirection = 'FWD';
          motorRpm = 1440;
        }
      }
    }
  }

  // Explanatory messages
  if (!running) {
    messages.push('Simulation paused/stopped. Press Play to energize supply.');
  } else if (shortCircuit) {
    messages.push(shortCircuit);
  } else {
    const openStops = circuit.components.filter((c) => (c.componentId === 'btn-stop' || c.componentId === 'btn-estop') && c.state.pressed);
    if (openStops.length) messages.push(`Motor cannot start because ${openStops[0]!.tag} (NC) contact is open.`);
    const openMcbs = circuit.components.filter((c) => c.componentId === 'mcb' && c.state.closed === false);
    if (openMcbs.length) messages.push(`Upstream breaker ${openMcbs[0]!.tag} is OFF.`);
    for (const c of circuit.components) {
      if ((c.componentId === 'contactor-k1' || c.componentId === 'contactor-k2') && coils[c.uid]) {
        messages.push(`Contactor ${c.tag} energized successfully.${selfHolding[c.uid] ? ' Self-holding contact active.' : ''}`);
      }
    }
    if (motorRunning) messages.push(`Motor running ${motorDirection} at ${motorRpm} RPM (educational model).`);
  }

  return {
    running,
    supplyAvailable: last.hasSupply,
    energizedWires,
    energizedCoils: coils,
    selfHoldingActive: selfHolding,
    lampsLit,
    motorRunning,
    motorDirection,
    motorRpm,
    shortCircuit,
    openCircuits: [],
    messages,
    potentials,
  };
}

/** Derive multimeter reading strictly from circuit graph & node potentials (never random). */
export function measureMultimeter(
  circuit: DvCircuit,
  sim: DvSimState,
  mode: MultimeterMode,
  probeA: string | null,
  probeB: string | null,
): DvMultimeterReading {
  if (!probeA || !probeB) {
    return { mode, display: '---', unit: mode === 'ACV' || mode === 'DCV' ? 'V' : mode === 'OHM' ? 'Ω' : '', continuityBeep: false, overRange: false, warning: 'Select Red and Black probe terminals.' };
  }
  if (probeA === probeB) {
    return { mode, display: mode === 'OHM' || mode === 'CONT' ? '0.0' : '0.0', unit: mode === 'ACV' || mode === 'DCV' ? 'V' : 'Ω', continuityBeep: mode === 'CONT', overRange: false };
  }

  const pA = sim.potentials[probeA] ?? { acV: 0, phase: 'FLOAT' as Phase };
  const pB = sim.potentials[probeB] ?? { acV: 0, phase: 'FLOAT' as Phase };

  const acVoltageBetween = (a: Phase, b: Phase): number => {
    if (a === 'FLOAT' || b === 'FLOAT') return 0;
    if (a === b) return 0;
    const isLine = (p: Phase) => p === 'L1' || p === 'L2' || p === 'L3';
    if (isLine(a) && isLine(b)) return 415;
    if ((isLine(a) && (b === 'N' || b === 'PE')) || (isLine(b) && (a === 'N' || a === 'PE'))) return 230;
    return 0;
  };

  const vac = acVoltageBetween(pA.phase, pB.phase);

  if (mode === 'ACV') {
    return { mode, display: vac.toFixed(1), unit: 'V AC', continuityBeep: false, overRange: false };
  }
  if (mode === 'DCV') {
    return {
      mode,
      display: '0.0',
      unit: 'V DC',
      continuityBeep: false,
      overRange: false,
      warning: vac > 10 ? `AC voltage (${vac}V) present — switch to ACV mode.` : undefined,
    };
  }

  // OHM or CONT: must be de-energized
  if (sim.running && (pA.acV > 0 || pB.acV > 0)) {
    return {
      mode,
      display: 'ERR',
      unit: 'Ω',
      continuityBeep: false,
      overRange: true,
      warning: 'Danger: Turn OFF supply / MCB before measuring Resistance or Continuity!',
    };
  }

  // Build de-energized continuity graph
  const g = new NetGraph(circuit);
  for (const w of circuit.wires) g.union(`${w.fromUid}:${w.fromTerminal}`, `${w.toUid}:${w.toTerminal}`);
  for (const c of circuit.components) {
    for (const [a, b] of internalPairs(c)) {
      if (isContactClosed(c, a, b, sim.energizedCoils, {})) g.union(`${c.uid}:${a}`, `${c.uid}:${b}`);
    }
  }

  if (g.connected(probeA, probeB)) {
    return { mode, display: '0.2', unit: 'Ω', continuityBeep: mode === 'CONT', overRange: false };
  }

  // Check across coil A1-A2 or motor windings on same component
  const [uA, tA] = probeA.split(':');
  const [uB, tB] = probeB.split(':');
  if (uA && uA === uB) {
    const comp = circuit.components.find((c) => c.uid === uA);
    if (comp && (comp.componentId === 'contactor-k1' || comp.componentId === 'contactor-k2' || comp.componentId === 'timer-relay')) {
      if ((tA === 'A1' && tB === 'A2') || (tA === 'A2' && tB === 'A1')) {
        return { mode, display: '480', unit: 'Ω', continuityBeep: false, overRange: false };
      }
    }
    if (comp && comp.componentId === 'motor-3ph') {
      const mTerms = new Set(['U1', 'V1', 'W1']);
      if (tA && tB && mTerms.has(tA) && mTerms.has(tB)) {
        return { mode, display: '12.5', unit: 'Ω', continuityBeep: mode === 'CONT', overRange: false };
      }
    }
  }

  return { mode, display: 'OL', unit: 'Ω', continuityBeep: false, overRange: true };
}

export function validateMission(mission: DvMission, circuit: DvCircuit, sim: DvSimState): { ok: boolean; reason: string } {
  const present = new Set(circuit.components.map((c) => c.componentId));
  const missing = mission.requiredComponents.filter((req) => !present.has(req));
  if (missing.length) {
    return { ok: false, reason: `Missing required component(s): ${missing.join(', ')}.` };
  }
  if (sim.shortCircuit) {
    return { ok: false, reason: sim.shortCircuit };
  }

  switch (mission.validationType) {
    case 'components_only':
      return { ok: true, reason: 'All required components placed and no short circuits detected.' };
    case 'continuity': {
      const anyLit = Object.values(sim.lampsLit).some(Boolean);
      const anyCoil = Object.values(sim.energizedCoils).some(Boolean);
      if (!sim.running) return { ok: false, reason: 'Press Play to energize the circuit.' };
      if (!anyLit && !anyCoil && !sim.motorRunning) return { ok: false, reason: 'Circuit is open — close MCB / Start switch to energize load.' };
      return { ok: true, reason: 'Circuit continuity verified and load energized!' };
    }
    case 'motor_run':
      return sim.motorRunning
        ? { ok: true, reason: `Motor running ${sim.motorDirection} at ${sim.motorRpm} RPM!` }
        : { ok: false, reason: 'Motor is not running yet. Check 3-phase supply, MCB, contactor, and Start button.' };
    case 'self_hold': {
      const anyHold = Object.values(sim.selfHoldingActive).some(Boolean);
      return anyHold && sim.motorRunning
        ? { ok: true, reason: 'Contactor self-holding (13–14) active and motor running!' }
        : { ok: false, reason: 'Self-holding is not active. Wire K1 13–14 in parallel with Start and energize K1.' };
    }
    case 'overload_trip':
      return Object.values(sim.energizedCoils).some(Boolean) === false && circuit.components.some((c) => c.componentId === 'overload-relay')
        ? { ok: true, reason: 'Overload relay protection verified!' }
        : { ok: false, reason: 'Test the overload relay trip (activate Overload fault) to drop out K1.' };
    case 'fault_clear':
      return sim.motorRunning && !sim.shortCircuit
        ? { ok: true, reason: 'Fault cleared and motor starter running normally!' }
        : { ok: false, reason: 'Clear the fault and start the motor.' };
    default:
      return { ok: true, reason: 'Mission criteria met!' };
  }
}

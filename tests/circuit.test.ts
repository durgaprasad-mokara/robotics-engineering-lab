import { beforeAll, describe, expect, test } from 'vitest';
import { Simulation } from 'eecircuit-engine';
import { parseNetlist, parseValue, solveOp, solveTran } from '../src/engine/circuit';
import { PRESETS } from '../src/engine/presets';

describe('against theory', () => {
  test('divider', () => expect(solveOp(parseNetlist('V1 in 0 5\nR1 in out 1k\nR2 out 0 2k').els).v.out).toBeCloseTo(10 / 3, 6));
  test('RC charges to 63.2 % after one time constant', () => {
    const r = solveTran(parseNetlist('V1 in 0 PULSE(0 5 0 1n 1n 1 2)\nR1 in out 1k\nC1 out 0 1u').els, 1e-6, 1e-3);
    expect(r.v.out!.at(-1)).toBeCloseTo(5 * (1 - Math.exp(-1)), 2);
  });
  test('RL current rises with L/R', () => {
    const r = solveTran(parseNetlist('V1 in 0 PULSE(0 1 0 1n 1n 1 2)\nR1 in a 10\nL1 a 0 10m').els, 1e-6, 1e-3);
    expect(r.i.L1!.at(-1)).toBeCloseTo(0.1 * (1 - Math.exp(-1)), 4);
  });
  test('units', () => { expect(parseValue('4.7k')).toBe(4700); expect(parseValue('1Meg')).toBe(1e6); expect(parseValue('100n')).toBeCloseTo(1e-7, 12); expect(parseValue('5m')).toBe(0.005); });
});

describe('errors are explained', () => {
  test.each([['R1 a 0', /incomplete/], ['X1 a 0 1', /not a supported/], ['R1 a b 1k', /ground/], ['V1 a 0 5\nV2 a 0 3', /no unique/], ['R1 a 0 abc', /not a value/], ['R1 a 0 1\nR1 a 0 2', /twice/]])('%s', (n, re) => expect(() => solveOp(parseNetlist(n).els)).toThrow(re));
});

describe('against ngspice', () => {
  let sim: Simulation;
  beforeAll(async () => { sim = new Simulation(); await sim.start(); }, 60000);
  // Our shorthand (LED, inline parameters) is rewritten as .model cards for ngspice.
  const toSpice = (n: string) => {
    const models: string[] = [];
    const body = n.split('\n').filter((l) => !/^\s*(\*|;|\.plot)/.test(l) && l.trim()).map((l, i) => {
      const s = l.replace(/;.*/, '').trim(), k = s[0]!.toUpperCase(), t = s.split(/\s+/);
      if (k === 'D') { models.push(`.model DM${i} D(${/LED/i.test(s) ? 'IS=1e-18 N=1.886' : 'IS=2.52e-9 N=1.752'})`); return `${t.slice(0, 3).join(' ')} DM${i}`; }
      if (k === 'Q') { const bf = /BF\s*=\s*(\S+)/i.exec(s)?.[1] ?? '200'; models.push(`.model QM${i} NPN(IS=1e-14 BF=${bf} BR=1)`); return `${t.slice(0, 4).join(' ')} QM${i}`; }
      if (k === 'M') { const g = (p: string, d: string) => new RegExp(`${p}\\s*=\\s*(\\S+)`, 'i').exec(s)?.[1] ?? d; models.push(`.model MM${i} NMOS(LEVEL=1 VTO=${g('VTO', '1.5')} KP=${g('KP', '0.5')})`); return `${t.slice(0, 4).join(' ')} ${t[3]} MM${i} L=1u W=1u`; }
      return s;
    });
    return ['cross-check', ...body, ...models, '.end'].join('\n');
  };
  const spice = async (n: string) => {
    sim.setNetList(toSpice(n));
    const r = await sim.runSim();
    const o: Record<string, number[]> = {};
    for (const d of r.data) o[d.name.toLowerCase()] = d.values as number[];
    return o;
  };
  const at = (t: number[], y: number[], x: number) => { let i = 1; while (i < t.length - 1 && t[i]! < x) i++; const f = (x - t[i - 1]!) / (t[i]! - t[i - 1]!); return y[i - 1]! + f * (y[i]! - y[i - 1]!); };

  test.each(PRESETS.map((p) => [p.name, p.netlist] as const))('%s', async (_, n) => {
    const p = parseNetlist(n), ref = await spice(n);
    if (p.analysis.t === 'op') {
      const r = solveOp(p.els);
      for (const k in r.v) if (k !== '0') expect(Math.abs(r.v[k]! - ref[`v(${k.toLowerCase()})`]![0]!), k).toBeLessThan(2e-3);
    } else {
      const r = solveTran(p.els, p.analysis.step, p.analysis.stop), t = ref.time!;
      for (const k in r.v) {
        const y = ref[`v(${k.toLowerCase()})`]!, span = Math.max(...y) - Math.min(...y) || 1;
        let sum = 0;
        r.time.forEach((x, i) => { sum += ((r.v[k]![i]! - at(t, y, x)) / span) ** 2; });
        expect(Math.sqrt(sum / r.time.length), `${k} RMS error, fraction of span`).toBeLessThan(0.01);
      }
    }
  }, 30000);
});

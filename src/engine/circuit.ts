/**
 * Small SPICE-like circuit solver: modified nodal analysis with Newton-Raphson.
 *
 * Elements: R C L V I D Q(NPN) M(NMOS, level 1, body tied to source)
 * Analyses: .op and .tran <step> <stop>
 *
 * Results are cross-checked against ngspice in tests/circuit.test.ts.
 * Not modelled: temperature, junction capacitance, breakdown, high-level injection, noise.
 */

export type Wave =
  | { t: 'dc'; v: number }
  | { t: 'sin'; off: number; amp: number; f: number }
  | { t: 'pulse'; v1: number; v2: number; td: number; tr: number; tf: number; pw: number; per: number };

export type El =
  | { k: 'R'; name: string; a: string; b: string; v: number }
  | { k: 'C'; name: string; a: string; b: string; v: number }
  | { k: 'L'; name: string; a: string; b: string; v: number }
  | { k: 'V'; name: string; a: string; b: string; w: Wave }
  | { k: 'I'; name: string; a: string; b: string; w: Wave }
  | { k: 'D'; name: string; a: string; b: string; is: number; n: number }
  | { k: 'Q'; name: string; c: string; b: string; e: string; is: number; bf: number; br: number }
  | { k: 'M'; name: string; d: string; g: string; s: string; vto: number; kp: number };

export interface Op { v: Record<string, number>; i: Record<string, number> }
export interface Tran { time: number[]; v: Record<string, number[]>; i: Record<string, number[]> }

const VT = 0.025852; // kT/q at 27 °C, the ngspice default
const GMIN = 1e-12;

export class CircuitError extends Error {
  constructor(msg: string, public line?: number) { super(line ? `Line ${line}: ${msg}` : msg); }
}

export function waveAt(w: Wave, t: number): number {
  if (w.t === 'dc') return w.v;
  if (w.t === 'sin') return w.off + w.amp * Math.sin(2 * Math.PI * w.f * t);
  if (t < w.td) return w.v1;
  const p = (t - w.td) % w.per;
  if (p < w.tr) return w.v1 + ((w.v2 - w.v1) * p) / w.tr;
  if (p < w.tr + w.pw) return w.v2;
  if (p < w.tr + w.pw + w.tf) return w.v2 + ((w.v1 - w.v2) * (p - w.tr - w.pw)) / w.tf;
  return w.v1;
}

const isGnd = (n: string) => n === '0' || n.toLowerCase() === 'gnd';

function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r]![c]!) > Math.abs(A[p]![c]!)) p = r;
    if (Math.abs(A[p]![c]!) < 1e-18) throw new CircuitError('The circuit has no unique solution. Look for a loop of ideal voltage sources, or a part of the circuit with no path to ground (node 0).');
    [A[c], A[p]] = [A[p]!, A[c]!];
    [b[c], b[p]] = [b[p]!, b[c]!];
    const Ac = A[c]!;
    for (let r = c + 1; r < n; r++) {
      const f = A[r]![c]! / Ac[c]!;
      if (f === 0) continue;
      const Ar = A[r]!;
      for (let k = c; k < n; k++) Ar[k]! -= f * Ac[k]!;
      b[r]! -= f * b[c]!;
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r]!;
    for (let k = r + 1; k < n; k++) s -= A[r]![k]! * b[k]!;
    b[r] = s / A[r]![r]!;
  }
  return b;
}

/** Junction voltage limiting, as in SPICE, so exponentials stay finite. */
function pnjlim(vnew: number, vold: number, nvt: number, is: number): number {
  const vcrit = nvt * Math.log(nvt / (Math.SQRT2 * is));
  if (vnew > vcrit && Math.abs(vnew - vold) > 2 * nvt) {
    if (vold > 0) {
      const arg = 1 + (vnew - vold) / nvt;
      return arg > 0 ? vold + nvt * Math.log(arg) : vcrit;
    }
    return nvt * Math.log(Math.max(vnew / nvt, 1e-9));
  }
  return vnew;
}

interface CompState { v: number; i: number }

class Solver {
  nodes: string[] = [];
  idx = new Map<string, number>();
  branch = new Map<string, number>();
  size: number;
  junction = new Map<string, number>();

  constructor(public els: El[]) {
    const add = (n: string) => {
      if (!isGnd(n) && !this.idx.has(n)) { this.idx.set(n, this.nodes.length); this.nodes.push(n); }
    };
    for (const e of els) {
      if (e.k === 'Q') { add(e.c); add(e.b); add(e.e); }
      else if (e.k === 'M') { add(e.d); add(e.g); add(e.s); }
      else { add(e.a); add(e.b); }
    }
    let n = this.nodes.length;
    for (const e of els) if (e.k === 'V' || e.k === 'L') this.branch.set(e.name, n++);
    this.size = n;
  }

  ix(n: string): number { return isGnd(n) ? -1 : this.idx.get(n)!; }

  iterate(x0: number[], t: number, h: number, trap: boolean, st: Map<string, CompState> | null, gmin: number, srcScale: number): number[] {
    let x = x0.slice();
    const N = this.nodes.length;
    for (let it = 0; it < 200; it++) {
      const A = Array.from({ length: this.size }, () => new Array<number>(this.size).fill(0));
      const b = new Array<number>(this.size).fill(0);
      const G = (p: number, q: number, g: number) => {
        if (p >= 0) A[p]![p]! += g;
        if (q >= 0) A[q]![q]! += g;
        if (p >= 0 && q >= 0) { A[p]![q]! -= g; A[q]![p]! -= g; }
      };
      const J = (from: number, to: number, i: number) => { if (from >= 0) b[from]! -= i; if (to >= 0) b[to]! += i; };
      const at = (i: number) => (i < 0 ? 0 : x[i]!);
      const stamp = (r: number, c: number, g: number) => { if (r >= 0 && c >= 0) A[r]![c]! += g; };
      let limited = false;
      const lim = (key: string, v: number, nvt: number, is: number) => {
        const old = this.junction.get(key) ?? 0;
        const vl = pnjlim(v, old, nvt, is);
        if (Math.abs(vl - v) > 1e-6) limited = true;
        this.junction.set(key, vl);
        return vl;
      };
      for (let i = 0; i < N; i++) A[i]![i]! += gmin;

      for (const e of this.els) {
        switch (e.k) {
          case 'R': G(this.ix(e.a), this.ix(e.b), 1 / e.v); break;
          case 'C': {
            if (!st) break;
            const s = st.get(e.name)!;
            const g = (trap ? 2 : 1) * e.v / h;
            const ieq = g * s.v + (trap ? s.i : 0);
            const p = this.ix(e.a), q = this.ix(e.b);
            G(p, q, g); J(q, p, ieq);
            break;
          }
          case 'L': {
            const p = this.ix(e.a), q = this.ix(e.b), k = this.branch.get(e.name)!;
            stamp(p, k, 1); stamp(q, k, -1); stamp(k, p, 1); stamp(k, q, -1);
            if (st) {
              const s = st.get(e.name)!;
              const r = (trap ? 2 : 1) * e.v / h;
              A[k]![k]! -= r;
              b[k]! -= r * s.i + (trap ? s.v : 0);
            }
            break;
          }
          case 'V': {
            const p = this.ix(e.a), q = this.ix(e.b), k = this.branch.get(e.name)!;
            stamp(p, k, 1); stamp(q, k, -1); stamp(k, p, 1); stamp(k, q, -1);
            b[k]! += srcScale * waveAt(e.w, t);
            break;
          }
          case 'I': J(this.ix(e.a), this.ix(e.b), srcScale * waveAt(e.w, t)); break;
          case 'D': {
            const p = this.ix(e.a), q = this.ix(e.b), nvt = e.n * VT;
            const v = lim(e.name, at(p) - at(q), nvt, e.is);
            const ex = Math.exp(Math.min(v / nvt, 200));
            const g = (e.is / nvt) * ex + GMIN;
            const i = e.is * (ex - 1) + GMIN * v;
            G(p, q, g); J(p, q, i - g * v);
            break;
          }
          case 'Q': {
            const c = this.ix(e.c), bb = this.ix(e.b), em = this.ix(e.e);
            const vbe = lim(e.name + ':be', at(bb) - at(em), VT, e.is);
            const vbc = lim(e.name + ':bc', at(bb) - at(c), VT, e.is);
            const xf = Math.exp(Math.min(vbe / VT, 200)), xr = Math.exp(Math.min(vbc / VT, 200));
            const If = e.is * (xf - 1), Ir = e.is * (xr - 1);
            const gf = (e.is / VT) * xf, gr = (e.is / VT) * xr;
            const ibe = If / e.bf + GMIN * vbe, ibc = Ir / e.br + GMIN * vbc;
            const gbe = gf / e.bf + GMIN, gbc = gr / e.br + GMIN;
            G(bb, em, gbe); J(bb, em, ibe - gbe * vbe);
            G(bb, c, gbc); J(bb, c, ibc - gbc * vbc);
            const ict = If - Ir; // collector to emitter transport current
            stamp(c, bb, gf - gr); stamp(c, em, -gf); stamp(c, c, gr);
            stamp(em, bb, gr - gf); stamp(em, em, gf); stamp(em, c, -gr);
            J(c, em, ict - gf * vbe + gr * vbc);
            break;
          }
          case 'M': {
            let d = this.ix(e.d), s = this.ix(e.s);
            const g = this.ix(e.g);
            if (at(d) < at(s)) [d, s] = [s, d];
            const vgs = at(g) - at(s), vds = at(d) - at(s), vov = vgs - e.vto;
            let id = 0, gm = 0, gds = 0;
            if (vov > 0) {
              if (vds < vov) { id = e.kp * (vov * vds - (vds * vds) / 2); gm = e.kp * vds; gds = e.kp * (vov - vds); }
              else { id = (e.kp / 2) * vov * vov; gm = e.kp * vov; }
            }
            gds += GMIN;
            G(d, s, gds);
            stamp(d, g, gm); stamp(d, s, -gm); stamp(s, g, -gm); stamp(s, s, gm);
            J(d, s, id - gm * vgs - (gds - GMIN) * vds);
            break;
          }
        }
      }
      const xn = solveLinear(A, b);
      let ok = !limited;
      for (let i = 0; i < this.size; i++) {
        const d = Math.abs(xn[i]! - x[i]!);
        if (d > (i < N ? 1e-7 : 1e-10) + 1e-5 * Math.max(Math.abs(xn[i]!), Math.abs(x[i]!))) ok = false;
      }
      // Damp large steps when MOSFETs are present: their regions switch abruptly.
      if (!ok && this.els.some((e) => e.k === 'M')) for (let i = 0; i < N; i++) xn[i] = x[i]! + Math.max(-2, Math.min(2, xn[i]! - x[i]!));
      x = xn;
      if (ok && it > 0) return x;
    }
    throw new CircuitError('The solver did not converge. Check component values and that every node has a path to ground.');
  }

  dc(): number[] {
    const zero = new Array<number>(this.size).fill(0);
    try { return this.iterate(zero, 0, 0, false, null, GMIN, 1); } catch (err) {
      if (err instanceof CircuitError && err.message.includes('no unique')) throw err;
    }
    this.junction.clear();
    let x = zero;
    for (let s = 1; s <= 20; s++) x = this.iterate(x, 0, 0, false, null, GMIN, s / 20);
    return x;
  }

  read(x: number[]): Op {
    const v: Record<string, number> = { '0': 0 };
    this.nodes.forEach((n, i) => { v[n] = x[i]!; });
    const i: Record<string, number> = {};
    const at = (n: string) => (isGnd(n) ? 0 : v[n]!);
    for (const e of this.els) {
      if (e.k === 'R') i[e.name] = (at(e.a) - at(e.b)) / e.v;
      if (e.k === 'V' || e.k === 'L') i[e.name] = x[this.branch.get(e.name)!]!;
      if (e.k === 'D') i[e.name] = e.is * (Math.exp((at(e.a) - at(e.b)) / (e.n * VT)) - 1);
    }
    return { v, i };
  }
}

export function solveOp(els: El[]): Op {
  const s = new Solver(els);
  return s.read(s.dc());
}

export function solveTran(els: El[], step: number, stop: number): Tran {
  if (!(step > 0) || !(stop > step)) throw new CircuitError('.tran needs a positive step that is smaller than the stop time.');
  if (stop / step > 20000) throw new CircuitError('Too many time points (limit 20,000). Use a larger step or a shorter stop time.');
  const s = new Solver(els);
  let x = s.dc();
  const st = new Map<string, CompState>();
  const at = (y: number[], n: string) => (isGnd(n) ? 0 : y[s.ix(n)]!);
  for (const e of els) {
    if (e.k === 'C') st.set(e.name, { v: at(x, e.a) - at(x, e.b), i: 0 });
    if (e.k === 'L') st.set(e.name, { v: 0, i: x[s.branch.get(e.name)!]! });
  }
  const out: Tran = { time: [], v: {}, i: {} };
  const push = (t: number, y: number[]) => {
    const r = s.read(y);
    out.time.push(t);
    for (const k in r.v) if (k !== '0') (out.v[k] ??= []).push(r.v[k]!);
    for (const k in r.i) (out.i[k] ??= []).push(r.i[k]!);
  };
  push(0, x);
  const n = Math.round(stop / step);
  for (let k = 1; k <= n; k++) {
    const t = k * step;
    // Backward Euler for the first steps damps the start-up; trapezoidal after that.
    const trap = k > 2;
    x = s.iterate(x, t, step, trap, st, GMIN, 1);
    for (const e of els) {
      if (e.k === 'C') {
        const o = st.get(e.name)!, v = at(x, e.a) - at(x, e.b);
        o.i = trap ? (2 * e.v / step) * (v - o.v) - o.i : (e.v / step) * (v - o.v);
        o.v = v;
      } else if (e.k === 'L') {
        st.set(e.name, { v: at(x, e.a) - at(x, e.b), i: x[s.branch.get(e.name)!]! });
      }
    }
    push(t, x);
  }
  return out;
}

const UNIT: [RegExp, number][] = [
  [/^meg/i, 1e6], [/^t/i, 1e12], [/^g/i, 1e9], [/^k/i, 1e3], [/^m/i, 1e-3], [/^(u|µ)/i, 1e-6], [/^n/i, 1e-9], [/^p/i, 1e-12], [/^f/i, 1e-15],
];
export function parseValue(s: string, line?: number): number {
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([a-zµ]*)$/i.exec(s);
  if (!m) throw new CircuitError(`“${s}” is not a value. Use forms such as 220, 4.7k, 100n or 10u.`, line);
  const n = parseFloat(m[1]!);
  for (const [re, f] of UNIT) if (re.test(m[2]!)) return n * f;
  return n;
}

export interface Netlist { els: El[]; analysis: { t: 'op' } | { t: 'tran'; step: number; stop: number }; plot: string[] }

export function parseNetlist(text: string): Netlist {
  const els: El[] = [];
  let analysis: Netlist['analysis'] = { t: 'op' };
  const plot: string[] = [];
  const names = new Set<string>();
  text.split(/\r?\n/).forEach((raw, i) => {
    const ln = i + 1;
    const line = raw.replace(/;.*$/, '').trim();
    if (!line || line.startsWith('*')) return;
    const tok = line.replace(/[(),=]/g, ' ').split(/\s+/).filter(Boolean);
    const head = tok[0]!;
    if (head.startsWith('.')) {
      const c = head.toLowerCase();
      if (c === '.op') analysis = { t: 'op' };
      else if (c === '.tran') analysis = { t: 'tran', step: parseValue(tok[1] ?? '', ln), stop: parseValue(tok[2] ?? '', ln) };
      else if (c === '.plot') plot.push(...tok.slice(1).filter((x) => x.toLowerCase() !== 'v'));
      else if (c !== '.end') throw new CircuitError(`${head} is not supported. Use .op, .tran or .plot.`, ln);
      return;
    }
    if (names.has(head.toUpperCase())) throw new CircuitError(`${head} is used twice.`, ln);
    names.add(head.toUpperCase());
    const need = (n: number, form: string) => { if (tok.length < n) throw new CircuitError(`${head} is incomplete. Expected: ${form}`, ln); };
    const params = (from: number, def: Record<string, number>) => {
      const p = { ...def };
      for (let j = from; j + 1 < tok.length; j += 2) {
        const key = tok[j]!.toLowerCase();
        if (!(key in p)) throw new CircuitError(`Unknown parameter “${tok[j]}”.`, ln);
        p[key] = parseValue(tok[j + 1]!, ln);
      }
      return p as Record<string, number>;
    };
    const kind = head[0]!.toUpperCase();
    if (kind === 'R' || kind === 'C' || kind === 'L') {
      need(4, `${kind}name node node value`);
      const v = parseValue(tok[3]!, ln);
      if (!(v > 0)) throw new CircuitError(`${head} must be greater than zero.`, ln);
      els.push({ k: kind, name: head, a: tok[1]!, b: tok[2]!, v });
    } else if (kind === 'V' || kind === 'I') {
      need(4, `${kind}name + - value, SIN(offset amp freq) or PULSE(v1 v2 delay rise fall width period)`);
      const f = tok[3]!.toUpperCase();
      const a = (j: number) => parseValue(tok[j] ?? '', ln);
      const w: Wave = f === 'SIN' ? { t: 'sin', off: a(4), amp: a(5), f: a(6) }
        : f === 'PULSE' ? { t: 'pulse', v1: a(4), v2: a(5), td: a(6), tr: a(7), tf: a(8), pw: a(9), per: a(10) }
        : f === 'DC' ? { t: 'dc', v: a(4) } : { t: 'dc', v: a(3) };
      els.push({ k: kind, name: head, a: tok[1]!, b: tok[2]!, w });
    } else if (kind === 'D') {
      need(3, 'Dname anode cathode [IS=… N=…] or LED');
      if (tok[3]?.toUpperCase() === 'LED') els.push({ k: 'D', name: head, a: tok[1]!, b: tok[2]!, ...LED_RED });
      else { const p = params(3, { is: 2.52e-9, n: 1.752 }); els.push({ k: 'D', name: head, a: tok[1]!, b: tok[2]!, is: p.is!, n: p.n! }); }
    } else if (kind === 'Q') {
      need(4, 'Qname collector base emitter [BF=…]');
      const p = params(4, { is: 1e-14, bf: 200, br: 1 });
      els.push({ k: 'Q', name: head, c: tok[1]!, b: tok[2]!, e: tok[3]!, is: p.is!, bf: p.bf!, br: p.br! });
    } else if (kind === 'M') {
      need(4, 'Mname drain gate source [VTO=… KP=…]');
      const p = params(4, { vto: 1.5, kp: 0.5 });
      els.push({ k: 'M', name: head, d: tok[1]!, g: tok[2]!, s: tok[3]!, vto: p.vto!, kp: p.kp! });
    } else throw new CircuitError(`“${head}” is not a supported element. Names start with R, C, L, V, I, D, Q or M.`, ln);
  });
  if (!els.length) throw new CircuitError('Add at least one component.');
  const nodes = els.flatMap((e) => (e.k === 'Q' ? [e.c, e.b, e.e] : e.k === 'M' ? [e.d, e.g, e.s] : [e.a, e.b]));
  if (!nodes.some(isGnd)) throw new CircuitError('Nothing is connected to ground. One node must be named 0.');
  return { els, analysis, plot };
}

/** Red LED fit: about 1.8 V at 10 mA. A generic model, not a specific part. */
export const LED_RED = { is: 1e-18, n: 1.886 };

import type { World } from './world';

/**
 * Interpreter for a practical subset of Arduino C++.
 *
 * It runs the logic of a sketch against World. It is NOT an ESP32 emulator: no registers,
 * interrupts, RTOS tasks, Wi-Fi or real timing. Code is interpreted, never passed to eval,
 * so a sketch cannot reach the page or the network.
 */

export class SketchError extends Error { constructor(msg: string, public line: number) { super(`Line ${line}: ${msg}`); } }

type T = 'int' | 'uint32' | 'uint16' | 'int16' | 'uint8' | 'int8' | 'float' | 'bool' | 'char' | 'String' | 'arr' | 'obj' | 'void';
export interface Val { t: T; v: any; off?: number; et?: T }
interface Tok { t: 'num' | 'str' | 'chr' | 'id' | 'op' | 'end'; v: string; line: number; val?: Val }
type Node = { k: string; line: number; [x: string]: any };
interface Fn { name: string; params: { name: string; t: T; ref: boolean }[]; body: Node; ret: T; line: number }

const TYPES: Record<string, T> = {
  void: 'void', int: 'int', long: 'int', short: 'int16', char: 'char', byte: 'uint8', bool: 'bool', boolean: 'bool', float: 'float', double: 'float', String: 'String', word: 'uint16', unsigned: 'uint32', signed: 'int', size_t: 'uint32',
  uint8_t: 'uint8', int8_t: 'int8', uint16_t: 'uint16', int16_t: 'int16', uint32_t: 'uint32', int32_t: 'int', auto: 'obj',
};
const CLASSES = new Set(['DHT', 'Adafruit_BME280', 'Adafruit_MPU6050', 'Adafruit_INA219', 'Adafruit_SSD1306', 'HX711', 'Servo', 'sensors_event_t']);
const QUAL = new Set(['const', 'static', 'constexpr', 'volatile', 'inline', 'extern']);
const UNSUPPORTED = new Set(['class', 'struct', 'enum', 'template', 'typedef', 'namespace', 'using', 'goto', 'new', 'delete', 'try', 'asm', 'union']);
const HEADERS = new Set(['Arduino.h', 'Wire.h', 'SPI.h', 'DHT.h', 'Adafruit_BME280.h', 'Adafruit_MPU6050.h', 'Adafruit_Sensor.h', 'Adafruit_INA219.h', 'Adafruit_GFX.h', 'Adafruit_SSD1306.h', 'HX711.h', 'LoRa.h', 'ESP32Servo.h', 'math.h', 'stdint.h']);

const I = (v: number): Val => ({ t: 'int', v });
const F = (v: number): Val => ({ t: 'float', v });
const S = (v: string): Val => ({ t: 'String', v });
const B = (v: boolean): Val => ({ t: 'bool', v: v ? 1 : 0 });
const VOID: Val = { t: 'void', v: 0 };

const CONST: Record<string, Val> = {
  HIGH: I(1), LOW: I(0), INPUT: I(0), OUTPUT: I(1), INPUT_PULLUP: I(2), true: B(true), false: B(false), LED_BUILTIN: I(2), PI: F(Math.PI), NAN: F(NaN), nullptr: I(0), NULL: I(0),
  SERIAL_8N1: I(0x800001c), DHT22: I(22), DHT11: I(11), HEX: I(16), DEC: I(10), BIN: I(2), OCT: I(8), SSD1306_SWITCHCAPVCC: I(2), SSD1306_WHITE: I(1), SSD1306_BLACK: I(0), WHITE: I(1), BLACK: I(0),
  MPU6050_RANGE_2_G: I(0), MPU6050_RANGE_4_G: I(1), MPU6050_RANGE_8_G: I(2), MPU6050_RANGE_16_G: I(3), A0: I(36), A3: I(39), A4: I(32), A5: I(33), A6: I(34), A7: I(35),
};

const ESC: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '\0', '\\': '\\', '"': '"', "'": "'" };
const OPS = ['<<=', '>>=', '...', '->', '::', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^='];

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  const macros = new Map<string, Tok[]>();
  const text = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const scan = (s: string, line: number, into: Tok[]) => {
    let i = 0;
    while (i < s.length) {
      const c = s[i]!;
      if (/\s/.test(c)) { i++; continue; }
      if (s.startsWith('//', i)) break;
      let m: RegExpExecArray | null;
      const rest = s.slice(i);
      if ((m = /^(0x[0-9a-f]+|0b[01]+)(u?l*)/i.exec(rest))) { into.push({ t: 'num', v: m[0], line, val: { t: /u/i.test(m[2]!) || Number(m[1]) > 0x7fffffff ? 'uint32' : 'int', v: Number(m[1]) } }); i += m[0].length; continue; }
      if ((m = /^(\d+\.\d*|\.\d+|\d+)(e[+-]?\d+)?([ful]*)/i.exec(rest))) {
        const fl = m[1]!.includes('.') || !!m[2] || /f/i.test(m[3]!);
        into.push({ t: 'num', v: m[0], line, val: { t: fl ? 'float' : /u/i.test(m[3]!) || +m[1]! > 0x7fffffff ? 'uint32' : 'int', v: parseFloat(m[1]! + (m[2] ?? '')) } }); i += m[0].length; continue;
      }
      if ((m = /^[A-Za-z_]\w*/.exec(rest))) {
        const mac = macros.get(m[0]);
        if (mac) for (const t of mac) into.push({ ...t, line }); else into.push({ t: 'id', v: m[0], line });
        i += m[0].length; continue;
      }
      if (c === '"' || c === "'") {
        let j = i + 1, str = '';
        while (j < s.length && s[j] !== c) {
          if (s[j] === '\\') { j++; if (s[j] === 'x') { const h = /^[0-9a-f]{1,2}/i.exec(s.slice(j + 1)); str += String.fromCharCode(parseInt(h?.[0] ?? '0', 16)); j += h?.[0].length ?? 0; } else str += ESC[s[j]!] ?? s[j]; } else str += s[j];
          j++;
        }
        if (j >= s.length) throw new SketchError(`This ${c === '"' ? 'text' : 'character'} has no closing ${c}.`, line);
        const last = into[into.length - 1];
        if (c === '"' && last?.t === 'str') last.val = S(last.val!.v + str);
        else into.push(c === '"' ? { t: 'str', v: str, line, val: S(str) } : { t: 'chr', v: str, line, val: { t: 'char', v: str.charCodeAt(0) } });
        i = j + 1; continue;
      }
      const op = OPS.find((o) => s.startsWith(o, i)) ?? c;
      if (!/^[-+*/%=<>!&|^~?:;,.(){}[\]]/.test(op)) throw new SketchError(`Unexpected character “${c}”.`, line);
      into.push({ t: 'op', v: op, line }); i += op.length;
    }
  };
  text.split('\n').forEach((raw, n) => {
    const line = n + 1, l = raw.trim();
    if (l.startsWith('#')) {
      const inc = /^#\s*include\s*[<"]([^>"]+)[>"]/.exec(l);
      if (inc) { if (!HEADERS.has(inc[1]!)) throw new SketchError(`${inc[1]} is not available in the simulator. The code may still compile for a real board.`, line); return; }
      const d = /^#\s*define\s+(\w+)(\(?)(.*)$/.exec(l);
      if (d) {
        if (d[2]) throw new SketchError('Macros with parameters are not supported in the simulator. Use a function.', line);
        const t: Tok[] = []; scan(d[3]!, line, t); macros.set(d[1]!, t); return;
      }
      throw new SketchError(`${l.split(/\s/)[0]} is not supported in the simulator.`, line);
    }
    scan(raw, line, out);
  });
  out.push({ t: 'end', v: 'end of file', line: text.split('\n').length });
  return out;
}

const PREC: Record<string, number> = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };

class Parser {
  i = 0;
  fns = new Map<string, Fn>();
  globals: Node[] = [];
  constructor(public tk: Tok[]) {}
  get p() { return this.tk[this.i]!; }
  at(v: string) { return this.p.v === v && (this.p.t === 'op' || this.p.t === 'id'); }
  eat(v: string) { if (this.at(v)) { this.i++; return true; } return false; }
  need(v: string) { if (!this.eat(v)) { const prev = this.tk[this.i - 1]; throw new SketchError(`Expected “${v}” before “${this.p.v}”.`, v === ';' && prev ? prev.line : this.p.line); } }
  id() { if (this.p.t !== 'id') throw new SketchError(`Expected a name, found “${this.p.v}”.`, this.p.line); return this.tk[this.i++]!.v; }
  isType(o = 0) { const t = this.tk[this.i + o]!; return t.t === 'id' && (t.v in TYPES || CLASSES.has(t.v) || QUAL.has(t.v)); }

  type(): { t: T; cls?: string; stat: boolean } {
    let t: T | null = null, cls: string | undefined, stat = false, uns = false;
    while (this.p.t === 'id') {
      const v = this.p.v;
      if (UNSUPPORTED.has(v)) throw new SketchError(`“${v}” is not supported in the simulator.`, this.p.line);
      if (QUAL.has(v)) { stat ||= v === 'static'; this.i++; continue; }
      if (CLASSES.has(v) && !t) { cls = v; t = 'obj'; this.i++; break; }
      if (v in TYPES) {
        if (t && !['unsigned', 'signed', 'long', 'int', 'char', 'short', 'double'].includes(v)) break;
        if (v === 'unsigned') { uns = true; t ??= 'uint32'; } else if (t === null || v === 'char' || v === 'short' || v === 'double') t = TYPES[v]!;
        this.i++; continue;
      }
      break;
    }
    if (!t) throw new SketchError(`“${this.p.v}” is not a type the simulator knows.`, this.p.line);
    if (uns) t = t === 'char' ? 'uint8' : t === 'int16' ? 'uint16' : 'uint32';
    return { t, cls, stat };
  }
  program() {
    while (this.p.t !== 'end') {
      if (this.eat(';')) continue;
      if (UNSUPPORTED.has(this.p.v)) throw new SketchError(`“${this.p.v}” is not supported in the simulator.`, this.p.line);
      const line = this.p.line, save = this.i, ty = this.type();
      while (this.eat('*') || this.eat('&'));
      const name = this.id();
      const fn = this.at('(') && !ty.cls && (this.tk[this.i + 1]!.v === ')' || this.isType(1));
      if (fn) {
        this.need('(');
        const params: Fn['params'] = [];
        while (!this.at(')')) {
          const q = this.type(); let ref = false;
          while (this.at('*') || this.at('&')) { ref = true; this.i++; }
          if (q.t === 'void') break;
          const nm = this.p.t === 'id' ? this.id() : '';
          if (this.eat('[')) { while (!this.eat(']')) this.i++; ref = true; }
          if (this.at('=')) throw new SketchError('Default parameter values are not supported in the simulator.', this.p.line);
          params.push({ name: nm, t: q.t, ref });
          if (!this.eat(',')) break;
        }
        this.need(')');
        if (this.eat(';')) continue;
        if (this.fns.has(name)) throw new SketchError(`${name}() is defined twice.`, line);
        this.fns.set(name, { name, params, body: this.block(), ret: ty.t, line });
      } else { this.i = save; this.globals.push(this.decl()); this.need(';'); }
    }
  }
  decl(): Node {
    const line = this.p.line, ty = this.type(), vars: Node[] = [];
    do {
      while (this.eat('*') || this.eat('&'));
      const l = this.p.line, name = this.id();
      let size: Node | null = null, arr = false, init: Node | null = null, args: Node[] | null = null, list: Node[] | null = null;
      if (this.eat('[')) { arr = true; if (!this.at(']')) size = this.expr(); this.need(']'); if (this.at('[')) throw new SketchError('Arrays with two dimensions are not supported in the simulator.', l); }
      if (this.at('(') || (ty.cls && this.at('{'))) { const close = this.p.v === '(' ? ')' : '}'; this.i++; args = this.list(close); }
      else if (this.eat('=')) { if (this.eat('{')) list = this.list('}'); else init = this.assign(); }
      vars.push({ k: 'var', line: l, name, t: ty.t, cls: ty.cls, stat: ty.stat, arr, size, init, args, list });
    } while (this.eat(','));
    return { k: 'decl', line, vars };
  }
  list(close: string): Node[] { const a: Node[] = []; while (!this.at(close)) { a.push(this.assign()); if (!this.eat(',')) break; } this.need(close); return a; }
  block(): Node { const line = this.p.line, body: Node[] = []; this.need('{'); while (!this.at('}')) { if (this.p.t === 'end') throw new SketchError('A { has no matching }.', line); body.push(this.stmt()); } this.i++; return { k: 'block', line, body }; }
  stmt(): Node {
    const line = this.p.line, v = this.p.v;
    if (this.p.t !== 'str' && this.p.t !== 'chr') {
      if (v === '{') return this.block();
      if (this.eat(';')) return { k: 'nop', line };
      if (this.eat('if')) { this.need('('); const c = this.expr(); this.need(')'); const a = this.stmt(); return { k: 'if', line, c, a, b: this.eat('else') ? this.stmt() : null }; }
      if (this.eat('while')) { this.need('('); const c = this.expr(); this.need(')'); return { k: 'while', line, c, body: this.stmt() }; }
      if (this.eat('do')) { const body = this.stmt(); if (!this.eat('while')) throw new SketchError('Expected “while” after do { }.', this.p.line); this.need('('); const c = this.expr(); this.need(')'); this.need(';'); return { k: 'do', line, c, body }; }
      if (this.eat('for')) {
        this.need('(');
        const a = this.at(';') ? null : this.isType() ? this.decl() : { k: 'expr', line, e: this.expr() }; this.need(';');
        const c = this.at(';') ? null : this.expr(); this.need(';');
        const s = this.at(')') ? null : this.expr(); this.need(')');
        return { k: 'for', line, a, c, s, body: this.stmt() };
      }
      if (this.eat('return')) { const e = this.at(';') ? null : this.expr(); this.need(';'); return { k: 'return', line, e }; }
      if (this.eat('break')) { this.need(';'); return { k: 'break', line }; }
      if (this.eat('continue')) { this.need(';'); return { k: 'continue', line }; }
      if (this.eat('switch')) {
        this.need('('); const c = this.expr(); this.need(')'); this.need('{');
        const cases: { v: Node | null; body: Node[] }[] = [];
        while (!this.eat('}')) {
          if (this.eat('case')) { const e = this.tern(); this.need(':'); cases.push({ v: e, body: [] }); }
          else if (this.eat('default')) { this.need(':'); cases.push({ v: null, body: [] }); }
          else { if (!cases.length || this.p.t === 'end') throw new SketchError('Expected “case” inside switch.', this.p.line); cases[cases.length - 1]!.body.push(this.stmt()); }
        }
        return { k: 'switch', line, c, cases };
      }
      if (this.isType() && this.tk[this.i + 1]!.v !== '(' && this.tk[this.i + 1]!.v !== '.') { const d = this.decl(); this.need(';'); return d; }
      if (UNSUPPORTED.has(v)) throw new SketchError(`“${v}” is not supported in the simulator.`, line);
    }
    const e = this.expr(); this.need(';'); return { k: 'expr', line, e };
  }
  expr(): Node { let e = this.assign(); while (this.at(',')) { const line = this.p.line; this.i++; e = { k: 'comma', line, a: e, b: this.assign() }; } return e; }
  assign(): Node {
    const l = this.tern(), line = this.p.line;
    if (this.p.t === 'op' && /^(=|[-+*/%&|^]=|<<=|>>=)$/.test(this.p.v)) { const op = this.tk[this.i++]!.v; return { k: 'assign', line, op: op.slice(0, -1), l, r: this.assign() }; }
    return l;
  }
  tern(): Node { const c = this.bin(0); if (this.at('?')) { const line = this.p.line; this.i++; const a = this.assign(); this.need(':'); return { k: 'tern', line, c, a, b: this.assign() }; } return c; }
  bin(min: number): Node {
    let l = this.unary();
    for (;;) { const p = this.p.t === 'op' ? PREC[this.p.v] : undefined; if (!p || p <= min) return l; const { v: op, line } = this.tk[this.i++]!; l = { k: 'bin', line, op, a: l, b: this.bin(p) }; }
  }
  unary(): Node {
    const line = this.p.line;
    if (this.p.t === 'op') {
      for (const o of ['!', '-', '+', '~', '&', '*']) if (this.at(o)) { this.i++; return { k: 'un', line, op: o, a: this.unary() }; }
      if (this.at('++') || this.at('--')) { const op = this.tk[this.i++]!.v; return { k: 'inc', line, op, pre: true, a: this.unary() }; }
      if (this.at('(') && this.isType(1) && !CLASSES.has(this.tk[this.i + 1]!.v)) {
        const save = this.i; this.i++; const ty = this.type(); while (this.eat('*'));
        if (this.eat(')')) return { k: 'cast', line, t: ty.t, a: this.unary() };
        this.i = save;
      }
    }
    return this.post();
  }
  post(): Node {
    const t = this.p, line = t.line;
    let e: Node;
    if (t.t === 'num' || t.t === 'str' || t.t === 'chr') { this.i++; e = { k: 'lit', line, val: t.val }; }
    else if (this.eat('(')) { e = this.expr(); this.need(')'); }
    else if (t.t === 'id') {
      this.i++;
      if (t.v === 'sizeof') { this.need('('); const a = this.isType() ? { k: 'lit', line, val: I(({ uint8: 1, int8: 1, char: 1, bool: 1, uint16: 2, int16: 2 } as Record<string, number>)[this.type().t] ?? 4) } : this.expr(); this.need(')'); e = { k: 'sizeof', line, a }; }
      else if (t.v in TYPES && this.at('(')) { this.i++; const args = this.list(')'); e = t.v === 'String' ? { k: 'call', line, name: 'String', args } : { k: 'cast', line, t: TYPES[t.v]!, a: args[0]! }; }
      else e = { k: 'id', line, name: t.v };
    } else throw new SketchError(`Unexpected “${t.v}”.`, line);
    for (;;) {
      const ln = this.p.line;
      if (this.p.t !== 'op') return e;
      if (this.eat('(')) { if (e.k === 'id') e = { k: 'call', line: ln, name: e.name, args: this.list(')') }; else if (e.k === 'member') e = { k: 'method', line: ln, o: e.o, name: e.name, args: this.list(')') }; else throw new SketchError('This cannot be called.', ln); }
      else if (this.eat('[')) { const i = this.expr(); this.need(']'); e = { k: 'index', line: ln, a: e, i }; }
      else if (this.eat('.') || this.eat('->')) e = { k: 'member', line: ln, o: e, name: this.id() };
      else if (this.at('++') || this.at('--')) { const op = this.tk[this.i++]!.v; e = { k: 'inc', line: ln, op, pre: false, a: e }; }
      else return e;
    }
  }
}

export function coerce(t: T, x: Val): Val {
  if (t === 'obj' || t === 'arr') return x;
  if (t === 'String') return x.t === 'String' ? x : S(show(x));
  if (x.t === 'arr' || x.t === 'obj' || (x.t === 'String')) return x;
  const n = Number(x.v), i = Number.isFinite(n) ? Math.trunc(n) : 0;
  switch (t) {
    case 'float': return { t, v: Math.fround(n) };
    case 'bool': return { t, v: n ? 1 : 0 };
    case 'uint8': return { t, v: i & 0xff };
    case 'int8': case 'char': return { t, v: (i << 24) >> 24 };
    case 'uint16': return { t, v: i & 0xffff };
    case 'int16': return { t, v: (i << 16) >> 16 };
    case 'uint32': return { t, v: i >>> 0 };
    default: return { t: 'int', v: i | 0 };
  }
}
function show(x: Val, arg?: number): string {
  if (x.t === 'String') return x.v;
  if (x.t === 'char') return arg === undefined ? String.fromCharCode(x.v) : Number(x.v).toString(arg);
  if (x.t === 'float') return Number.isNaN(x.v) ? 'nan' : Number(x.v).toFixed(arg ?? 2);
  if (x.t === 'arr') return String.fromCharCode(...x.v.slice(x.off ?? 0).map((c: Val) => c.v)).split('\0')[0]!;
  return arg && arg !== 10 ? (Number(x.v) >>> 0).toString(arg).toUpperCase() : String(x.v);
}
export function printf(fmt: string, a: Val[]): string {
  let i = 0;
  return fmt.replace(/%([-+ 0#]*)(\d*)(?:\.(\d+))?(?:l|h|z)*([%a-zA-Z])/g, (_, fl: string, w: string, pr: string | undefined, c: string) => {
    if (c === '%') return '%';
    const x = a[i++];
    if (!x) return '?';
    let s: string;
    if ('fFeg'.includes(c)) s = Number.isNaN(Number(x.v)) ? 'nan' : c === 'e' ? Number(x.v).toExponential(+(pr ?? 6)) : Number(x.v).toFixed(+(pr ?? 6));
    else if (c === 'd' || c === 'i') s = String(Math.trunc(Number(x.v)));
    else if (c === 'u') s = String(Number(x.v) >>> 0);
    else if (c === 'x' || c === 'X') { s = (Number(x.v) >>> 0).toString(16); if (c === 'X') s = s.toUpperCase(); }
    else if (c === 'c') s = String.fromCharCode(x.v);
    else s = show(x);
    if (fl.includes('+') && Number(x.v) >= 0 && c !== 's') s = '+' + s;
    return fl.includes('-') ? s.padEnd(+w) : s.padStart(+w, fl.includes('0') && c !== 's' ? '0' : ' ');
  });
}

class Ret { constructor(public v: Val) {} }
const BRK = Symbol('break'), CNT = Symbol('continue');
type Flow = undefined | Ret | typeof BRK | typeof CNT;
type Gen<R> = Generator<void, R, void>;
class Scope { m = new Map<string, Val>(); constructor(public up?: Scope) {} find(n: string): Scope | undefined { return this.m.has(n) ? this : this.up?.find(n); } }

const SINGLETONS = ['Serial', 'Serial1', 'Serial2', 'Wire', 'SPI', 'LoRa', 'ESP'];
const BUILTINS = new Set('pinMode digitalWrite digitalRead analogRead analogWrite analogReadResolution analogSetAttenuation ledcAttach ledcWrite delay delayMicroseconds millis micros pulseIn map constrain min max abs fabs sqrt sin cos tan atan2 pow round floor ceil isnan random randomSeed lowByte highByte bitRead yield String F log exp'.split(' '));

export class Sketch {
  time = 0; // virtual milliseconds
  private fns: Map<string, Fn>;
  private g = new Scope();
  private sleep = 0;
  private target = 0;
  private run: Gen<void>;
  private depth = 0;
  private statics = new Map<Node, Val>();
  private line = 0;
  done = false;

  constructor(src: string, readonly hw: World) {
    const p = new Parser(lex(src));
    p.program();
    this.fns = p.fns;
    for (const n of ['setup', 'loop']) if (!p.fns.has(n)) throw new SketchError(`There is no ${n}() function.`, 1);
    for (const s of SINGLETONS) this.g.m.set(s, { t: 'obj', v: { cls: s, buf: [] } });
    this.check(p);
    this.run = this.main(p);
  }
  /** Report unknown functions before the run starts, like a compiler would. */
  private check(p: Parser) {
    const walk = (n: any) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (n.k === 'call' && !p.fns.has(n.name) && !BUILTINS.has(n.name)) throw new SketchError(`${n.name}() is not defined, or the simulator does not support it.`, n.line);
      for (const key in n) if (key !== 'val' && key !== 'line') walk(n[key]);
    };
    p.globals.forEach(walk);
    for (const f of p.fns.values()) walk(f.body);
  }
  private *main(p: Parser): Gen<void> {
    for (const d of p.globals) yield* this.exec(d, this.g);
    yield* this.call(this.fns.get('setup')!, []);
    for (;;) { yield* this.call(this.fns.get('loop')!, []); yield* this.tick(); }
  }
  /** Advance virtual time. Throws SketchError when the sketch does something invalid. */
  advance(ms: number) {
    this.target = this.time + ms;
    try {
      while (this.time < this.target) {
        if (this.sleep > this.time) { this.time = Math.min(this.target, this.sleep); if (this.time < this.sleep) return; }
        if (this.run.next().done) { this.done = true; return; }
      }
    } catch (e) {
      if (e instanceof SketchError) throw e;
      if (e instanceof RangeError) throw new SketchError('The sketch ran out of stack. Look for a function that calls itself without end.', this.line);
      throw new SketchError(e instanceof Error ? e.message : String(e), this.line);
    }
  }
  private *tick(us = 4): Gen<void> { this.time += us / 1000; if (this.time >= this.target || this.sleep > this.time) yield; }

  private *call(f: Fn, args: Val[]): Gen<Val> {
    if (++this.depth > 60) throw new SketchError(`${f.name}() calls itself too deeply.`, f.line);
    if (args.length !== f.params.length) throw new SketchError(`${f.name}() needs ${f.params.length} argument${f.params.length === 1 ? '' : 's'}, but got ${args.length}.`, this.line);
    const s = new Scope(this.g);
    f.params.forEach((p, i) => s.m.set(p.name, p.ref ? args[i]! : { ...coerce(p.t, args[i]!) }));
    const r = yield* this.exec(f.body, s);
    this.depth--;
    return r instanceof Ret ? coerce(f.ret, r.v) : VOID;
  }
  private *exec(n: Node, s: Scope): Gen<Flow> {
    this.line = n.line;
    yield* this.tick();
    switch (n.k) {
      case 'nop': return;
      case 'expr': yield* this.ev(n.e, s); return;
      case 'block': { const c = new Scope(s); for (const x of n.body) { const r = yield* this.exec(x, c); if (r) return r; } return; }
      case 'decl': for (const v of n.vars) yield* this.declare(v, s); return;
      case 'if': if (this.truth(yield* this.ev(n.c, s))) return yield* this.exec(n.a, s); return n.b ? yield* this.exec(n.b, s) : undefined;
      case 'while': while (this.truth(yield* this.ev(n.c, s))) { const r = yield* this.exec(n.body, s); if (r === BRK) break; if (r instanceof Ret) return r; } return;
      case 'do': do { const r = yield* this.exec(n.body, s); if (r === BRK) break; if (r instanceof Ret) return r; } while (this.truth(yield* this.ev(n.c, s))); return;
      case 'for': {
        const c = new Scope(s);
        if (n.a) yield* this.exec(n.a, c);
        while (!n.c || this.truth(yield* this.ev(n.c, c))) { const r = yield* this.exec(n.body, c); if (r === BRK) break; if (r instanceof Ret) return r; if (n.s) yield* this.ev(n.s, c); }
        return;
      }
      case 'switch': {
        const v = (yield* this.ev(n.c, s)).v, c = new Scope(s);
        let on = -1;
        for (let i = 0; i < n.cases.length && on < 0; i++) if (n.cases[i].v && (yield* this.ev(n.cases[i].v, s)).v === v) on = i;
        if (on < 0) on = n.cases.findIndex((x: { v: unknown }) => !x.v);
        if (on >= 0) for (const k of n.cases.slice(on)) for (const x of k.body) { const r = yield* this.exec(x, c); if (r === BRK) return; if (r) return r; }
        return;
      }
      case 'return': return new Ret(n.e ? yield* this.ev(n.e, s) : VOID);
      case 'break': return BRK;
      case 'continue': return CNT;
    }
  }
  private *declare(v: Node, s: Scope): Gen<void> {
    if (v.stat && s !== this.g) { const o = this.statics.get(v); if (o) { s.m.set(v.name, o); return; } }
    if (s.m.has(v.name)) throw new SketchError(`“${v.name}” is declared twice.`, v.line);
    let val: Val;
    if (v.arr) {
      const items: Val[] = [];
      if (v.list) for (const e of v.list) items.push({ ...coerce(v.t, yield* this.ev(e, s)) });
      if (v.init) { const str = (yield* this.ev(v.init, s)).v as string; for (const c of str + '\0') items.push({ t: 'char', v: c.charCodeAt(0) }); }
      const n = v.size ? Number((yield* this.ev(v.size, s)).v) : items.length;
      if (n < 1 || n > 20000) throw new SketchError('The array size must be between 1 and 20,000.', v.line);
      if (items.length > n) throw new SketchError('There are more values than the array can hold.', v.line);
      while (items.length < n) items.push(coerce(v.t, v.t === 'String' ? S('') : I(0)));
      val = { t: 'arr', v: items, off: 0, et: v.t };
    } else if (v.cls) {
      const args: Val[] = [];
      for (const a of v.args ?? []) args.push(yield* this.ev(a, s));
      val = { t: 'obj', v: { cls: v.cls, args, buf: [] } };
      if (v.cls === 'sensors_event_t') { const xyz = () => ({ t: 'obj' as T, v: { x: F(0), y: F(0), z: F(0) } }); val.v = { cls: v.cls, acceleration: xyz(), gyro: xyz(), temperature: F(0) }; }
    } else {
      const src = v.init ?? v.args?.[0];
      const x = src ? yield* this.ev(src, s) : v.t === 'String' ? S('') : I(0);
      val = { ...(v.t === 'obj' ? x : coerce(v.t, x)) };
    }
    s.m.set(v.name, val);
    if (v.stat && s !== this.g) this.statics.set(v, val);
  }
  private truth(x: Val) { return x.t === 'String' ? x.v !== '' : !!x.v && !(x.t === 'float' && x.v === 0); }

  /** Resolve an assignable location to the Val object that stores it. */
  private *ref(n: Node, s: Scope): Gen<Val> {
    if (n.k === 'id') { const o = s.find(n.name); if (!o) throw new SketchError(n.name in CONST ? `${n.name} is a constant.` : `“${n.name}” is not declared.`, n.line); return o.m.get(n.name)!; }
    if (n.k === 'index') {
      const a = yield* this.ref(n.a, s), i = Number((yield* this.ev(n.i, s)).v);
      if (a.t !== 'arr') throw new SketchError('Only arrays can be written with [ ].', n.line);
      const r = a.v[(a.off ?? 0) + i];
      if (!r) throw new SketchError(`Index ${i} is outside the array (size ${a.v.length}). On a real board this corrupts memory.`, n.line);
      return r;
    }
    if (n.k === 'member') { const o = yield* this.ref(n.o, s); const r = o.v?.[n.name]; if (o.t !== 'obj' || !r?.t) throw new SketchError(`“${n.name}” is not available here.`, n.line); return r; }
    if (n.k === 'un' && n.op === '*') { const a = yield* this.ev(n.a, s); if (a.t === 'arr') return a.v[a.off ?? 0]; return a; }
    throw new SketchError('This cannot be assigned to.', n.line);
  }
  private arith(op: string, a: Val, b: Val, line: number): Val {
    if (op === '+' && (a.t === 'String' || b.t === 'String')) return S(show(a) + show(b));
    if (a.t === 'String' || b.t === 'String') { if (op === '==') return B(show(a) === show(b)); if (op === '!=') return B(show(a) !== show(b)); throw new SketchError(`“${op}” does not work on text.`, line); }
    if (a.t === 'arr' && (op === '+' || op === '-')) return { ...a, off: (a.off ?? 0) + (op === '+' ? b.v : -b.v) };
    if (a.t === 'arr' || a.t === 'obj' || b.t === 'arr' || b.t === 'obj') throw new SketchError(`“${op}” does not work on these values.`, line);
    const x = Number(a.v), y = Number(b.v);
    switch (op) { case '==': return B(x === y); case '!=': return B(x !== y); case '<': return B(x < y); case '>': return B(x > y); case '<=': return B(x <= y); case '>=': return B(x >= y); }
    if (a.t === 'float' || b.t === 'float') {
      switch (op) { case '+': return F(x + y); case '-': return F(x - y); case '*': return F(x * y); case '/': return F(x / y); }
      throw new SketchError(`“${op}” needs whole numbers.`, line);
    }
    const t: T = a.t === 'uint32' || (b.t === 'uint32' && op !== '<<' && op !== '>>') ? 'uint32' : 'int';
    if ((op === '/' || op === '%') && y === 0) throw new SketchError('Division by zero.', line);
    const u = t === 'uint32';
    let r = 0;
    switch (op) { case '+': r = x + y; break; case '-': r = x - y; break; case '*': r = Math.imul(x, y); break; case '/': r = Math.trunc(x / y); break; case '%': r = x % y; break; case '&': r = x & y; break; case '|': r = x | y; break; case '^': r = x ^ y; break; case '<<': r = x << y; break; case '>>': r = u ? x >>> y : x >> y; break; default: throw new SketchError(`“${op}” is not supported.`, line); }
    return { t, v: u ? r >>> 0 : r | 0 };
  }
  private *ev(n: Node, s: Scope): Gen<Val> {
    switch (n.k) {
      case 'lit': return n.val;
      case 'id': { const o = s.find(n.name); if (o) return o.m.get(n.name)!; const c = CONST[n.name]; if (c) return c; throw new SketchError(`“${n.name}” is not declared.`, n.line); }
      case 'comma': yield* this.ev(n.a, s); return yield* this.ev(n.b, s);
      case 'tern': return this.truth(yield* this.ev(n.c, s)) ? yield* this.ev(n.a, s) : yield* this.ev(n.b, s);
      case 'cast': return coerce(n.t, yield* this.ev(n.a, s));
      case 'sizeof': { if (n.a.k === 'lit') return n.a.val; const a = yield* this.ev(n.a, s); return { t: 'uint32', v: a.t === 'arr' ? a.v.length * (({ uint8: 1, int8: 1, char: 1, bool: 1, uint16: 2, int16: 2 } as Record<string, number>)[a.et!] ?? 4) : 4 }; }
      case 'bin': {
        if (n.op === '&&') return B(this.truth(yield* this.ev(n.a, s)) && this.truth(yield* this.ev(n.b, s)));
        if (n.op === '||') return B(this.truth(yield* this.ev(n.a, s)) || this.truth(yield* this.ev(n.b, s)));
        const a = yield* this.ev(n.a, s); return this.arith(n.op, { ...a }, yield* this.ev(n.b, s), n.line);
      }
      case 'un': {
        if (n.op === '&') return yield* this.ref(n.a, s);
        if (n.op === '*') return yield* this.ref(n, s);
        const a = yield* this.ev(n.a, s);
        if (n.op === '!') return B(!this.truth(a));
        if (n.op === '~') return I(~a.v);
        return n.op === '-' ? (a.t === 'float' ? F(-a.v) : { t: a.t === 'uint32' ? 'uint32' : 'int', v: a.t === 'uint32' ? -a.v >>> 0 : -a.v }) : a;
      }
      case 'inc': { const r = yield* this.ref(n.a, s), old = { ...r }; r.v = coerce(r.t, { t: r.t, v: r.v + (n.op === '++' ? 1 : -1) }).v; return n.pre ? { ...r } : old; }
      case 'assign': {
        const v = yield* this.ev(n.r, s), r = yield* this.ref(n.l, s);
        const x = coerce(r.t, n.op ? this.arith(n.op, { ...r }, v, n.line) : v);
        r.v = x.v; if (x.t === 'arr') { r.t = 'arr'; r.off = x.off; r.et = x.et; }
        return { ...r };
      }
      case 'index': { const a = yield* this.ev(n.a, s); if (a.t === 'String') return { t: 'char', v: a.v.charCodeAt((yield* this.ev(n.i, s)).v) || 0 }; return yield* this.ref(n, s); }
      case 'member': return yield* this.ref(n, s);
      case 'call': {
        const args: Val[] = [];
        for (const a of n.args) args.push(yield* this.ev(a, s));
        this.line = n.line;
        const f = this.fns.get(n.name);
        if (f) return yield* this.call(f, args);
        const r = this.builtin(n.name, args, n.line);
        yield* this.tick();
        return r;
      }
      case 'method': {
        const o = yield* this.ev(n.o, s), args: Val[] = [];
        for (const a of n.args) args.push(yield* this.ev(a, s));
        this.line = n.line;
        const r = o.t === 'String' ? this.str(n.o.k === 'id' ? yield* this.ref(n.o, s) : o, n.name, args, n.line) : this.method(o, n.name, args, n.line);
        yield* this.tick();
        return r;
      }
    }
    throw new SketchError('The simulator cannot run this.', n.line);
  }

  private builtin(name: string, a: Val[], line: number): Val {
    const hw = this.hw, x = Number(a[0]?.v), y = Number(a[1]?.v), z = Number(a[2]?.v);
    const need = (k: number) => { if (a.length < k) throw new SketchError(`${name}() needs ${k} argument${k > 1 ? 's' : ''}.`, line); };
    const num = (f: number) => (a.some((q) => q.t === 'float') ? F(f) : I(f));
    switch (name) {
      case 'pinMode': need(2); hw.setMode(x, y); return VOID;
      case 'digitalWrite': need(2); if (hw.mode.get(x) === undefined) hw.once(`digitalWrite(${x}) ran before pinMode(${x}, OUTPUT). The level is stored, but the pin is not driven yet.`); hw.write(x, y); return VOID;
      case 'digitalRead': need(1); return I(hw.digitalRead(x));
      case 'analogRead': need(1); if (!(x >= 32 && x <= 39) && ![0, 2, 4, 12, 13, 14, 15, 25, 26, 27].includes(x)) throw new SketchError(`GPIO${x} has no analog input.`, line); this.sleep = this.time + 0.1; return I(hw.analogRead(x));
      case 'analogWrite': need(2); hw.pwm(x, y / 255); return VOID;
      case 'ledcAttach': need(3); hw.setMode(x, 1); this.res.set(x, z); return B(true);
      case 'ledcWrite': need(2); hw.pwm(x, y / (2 ** (this.res.get(x) ?? 8) - 1)); return VOID;
      case 'delay': need(1); this.sleep = this.time + Math.max(0, x); return VOID;
      case 'delayMicroseconds': need(1); this.sleep = this.time + x / 1000; return VOID;
      case 'millis': return { t: 'uint32', v: Math.floor(this.time) };
      case 'micros': return { t: 'uint32', v: Math.floor(this.time * 1000) >>> 0 };
      case 'pulseIn': { need(2); const us = hw.pulseIn(x), to = a[2] ? z : 1e6; this.sleep = this.time + (us ? Math.min(us, to) : to) / 1000; return { t: 'uint32', v: us > to ? 0 : Math.round(us) }; }
      case 'map': need(5); { const [v, il, ih, ol, oh] = a.map((q) => Math.trunc(q.v)) as [number, number, number, number, number]; if (ih === il) throw new SketchError('map() has an empty input range.', line); return I(Math.trunc(((v - il) * (oh - ol)) / (ih - il)) + ol); }
      case 'constrain': need(3); return num(Math.min(Math.max(x, y), z));
      case 'min': need(2); return num(Math.min(x, y)); case 'max': need(2); return num(Math.max(x, y));
      case 'abs': return num(Math.abs(x)); case 'fabs': return F(Math.abs(x)); case 'sqrt': return F(Math.sqrt(x)); case 'sin': return F(Math.sin(x)); case 'cos': return F(Math.cos(x)); case 'tan': return F(Math.tan(x)); case 'atan2': return F(Math.atan2(x, y)); case 'pow': return F(x ** y); case 'log': return F(Math.log(x)); case 'exp': return F(Math.exp(x));
      case 'round': return I(Math.sign(x) * Math.round(Math.abs(x))); case 'floor': return F(Math.floor(x)); case 'ceil': return F(Math.ceil(x)); case 'isnan': return B(Number.isNaN(x));
      case 'random': return I(a.length > 1 ? x + Math.floor(Math.random() * (y - x)) : Math.floor(Math.random() * x));
      case 'lowByte': return { t: 'uint8', v: x & 255 }; case 'highByte': return { t: 'uint8', v: (x >> 8) & 255 }; case 'bitRead': return I((x >> y) & 1);
      case 'String': return S(a[0] ? show(a[0], a[1] ? y : undefined) : ''); case 'F': return a[0]!;
      default: return VOID; // randomSeed, yield, analogReadResolution, analogSetAttenuation
    }
  }
  private res = new Map<number, number>();

  private str(o: Val, name: string, a: Val[], line: number): Val {
    const v = o.v as string;
    switch (name) {
      case 'length': return I(v.length); case 'c_str': return o; case 'toInt': return I(parseInt(v, 10) || 0); case 'toFloat': return F(parseFloat(v) || 0);
      case 'indexOf': return I(v.indexOf(show(a[0]!))); case 'substring': return S(v.substring(a[0]!.v, a[1]?.v)); case 'charAt': return { t: 'char', v: v.charCodeAt(a[0]!.v) || 0 };
      case 'startsWith': return B(v.startsWith(show(a[0]!))); case 'endsWith': return B(v.endsWith(show(a[0]!))); case 'equals': return B(v === show(a[0]!));
      case 'trim': o.v = v.trim(); return VOID; case 'toUpperCase': o.v = v.toUpperCase(); return VOID; case 'toLowerCase': o.v = v.toLowerCase(); return VOID;
      case 'replace': o.v = v.split(show(a[0]!)).join(show(a[1]!)); return VOID;
    }
    throw new SketchError(`String.${name}() is not supported in the simulator.`, line);
  }
  private text(name: string, a: Val[]): string | null {
    if (name === 'print') return show(a[0]!, a[1]?.v);
    if (name === 'println') return (a[0] ? show(a[0], a[1]?.v) : '') + '\n';
    if (name === 'printf') return printf(show(a[0]!), a.slice(1));
    return null;
  }
  private method(o: Val, name: string, a: Val[], line: number): Val {
    const hw = this.hw, d = o.v, cls: string = d?.cls ?? '';
    const n = (i: number, def = 0) => (a[i] ? Number(a[i]!.v) : def);
    const bad = () => new SketchError(`${cls || 'This'}.${name}() is not supported in the simulator.`, line);
    const ready = () => { if (!d.ok) hw.once(`${cls} was used, but begin() did not succeed.`); return !!d.ok; };
    const jit = (k: number) => (Math.random() - 0.5) * k;
    if (cls === 'Serial') {
      const t = this.text(name, a);
      if (t !== null) { if (!d.ok) hw.once('Serial.begin() was not called, so a real board would print nothing.'); else { hw.serial += t; if (hw.serial.length > 60000) hw.serial = hw.serial.slice(-40000); } return I(t.length); }
      switch (name) { case 'begin': d.ok = true; return VOID; case 'available': return I(hw.serialIn.length); case 'read': return I(hw.serialIn.shift() ?? -1); case 'write': hw.serial += String.fromCharCode(n(0)); return I(1); case 'flush': case 'setTimeout': case 'end': return VOID;
        case 'readStringUntil': case 'readString': { const e = name === 'readString' ? -1 : hw.serialIn.indexOf(n(0)); const b = hw.serialIn.splice(0, e < 0 ? hw.serialIn.length : e + 1); return S(String.fromCharCode(...(e < 0 ? b : b.slice(0, -1)))); } }
      throw bad();
    }
    if (cls === 'Serial1' || cls === 'Serial2') {
      const port = cls === 'Serial1' ? 1 : 2;
      const t = this.text(name, a);
      if (t !== null) { hw.uartWrite(port, [...t].map((c) => c.charCodeAt(0)), this.time); return I(t.length); }
      switch (name) {
        case 'begin': hw.uartBegin(port, n(0), a[2] ? n(2) : port === 1 ? 26 : 16, a[3] ? n(3) : port === 1 ? 27 : 17); return VOID;
        case 'available': return I(hw.uartPoll(port, this.time).length); case 'read': return I(hw.uartRead(port, this.time));
        case 'write': hw.uartWrite(port, a[0]!.t === 'arr' ? a[0]!.v.slice(a[0]!.off, a[0]!.off! + n(1)).map((q: Val) => q.v & 255) : [n(0) & 255], this.time); return I(1);
        case 'flush': this.sleep = Math.max(this.time, hw.txEnd(port)); return VOID; case 'setTimeout': case 'end': return VOID;
      }
      throw bad();
    }
    if (cls === 'Wire') { if (name === 'begin') { if (a.length >= 2) hw.i2cPins = [n(0), n(1)]; return B(true); } if (name === 'setClock') return B(true); throw bad(); }
    if (cls === 'SPI') { if (name === 'begin') return VOID; throw bad(); }
    if (cls === 'ESP') { if (name === 'getFreeHeap') return { t: 'uint32', v: 280000 }; if (name === 'restart') throw new SketchError('ESP.restart() ran. Press Run to start again.', line); throw bad(); }
    if (cls === 'LoRa') {
      const t = this.text(name, a);
      if (t !== null) { d.msg = (d.msg ?? '') + t; return I(t.length); }
      switch (name) {
        case 'setPins': d.pins = [n(0, 18), n(1, 14), n(2, 26)]; return VOID; case 'begin': d.f = n(0); d.ok = hw.lora(...((d.pins ?? [18, 14, 26]) as [number, number, number])); return I(d.ok ? 1 : 0);
        case 'beginPacket': d.msg = ''; return I(1); case 'endPacket': if (ready()) { hw.packets.push({ at: this.time, text: d.msg }); this.sleep = this.time + 150; } return I(1);
        case 'setTxPower': case 'setSpreadingFactor': case 'setSignalBandwidth': case 'setCodingRate4': case 'setSyncWord': case 'enableCrc': case 'sleep': case 'idle': return VOID; case 'parsePacket': return I(0);
      }
      throw bad();
    }
    if (cls === 'DHT') {
      const r = d.ok ? hw.dht(Number(d.args[0]?.v)) : null;
      switch (name) { case 'begin': d.ok = true; return VOID; case 'readTemperature': { const c = r ? Math.round((r.t + jit(0.2)) * 10) / 10 : NaN; return F(n(0) ? c * 1.8 + 32 : c); } case 'readHumidity': return F(r ? Math.round((r.h + jit(0.4)) * 10) / 10 : NaN); }
      throw bad();
    }
    if (cls === 'Adafruit_BME280') switch (name) {
      case 'begin': d.ok = hw.i2c('bme280', n(0, 0x77)); if (!d.ok && hw.i2c('bme280', 0x76) && n(0, 0x77) === 0x77) hw.once('The BME280 on the bench is at address 0x76, but begin() looked at 0x77.'); return B(d.ok);
      case 'readTemperature': return F(ready() ? hw.env.temperature + jit(0.05) : NaN); case 'readHumidity': return F(ready() ? hw.env.humidity + jit(0.2) : NaN); case 'readPressure': return F(ready() ? hw.env.pressure * 100 + jit(6) : NaN);
      case 'readAltitude': return F(ready() ? 44330 * (1 - (hw.env.pressure / n(0, 1013.25)) ** 0.1903) : NaN);
      default: throw bad();
    }
    if (cls === 'Adafruit_INA219') switch (name) { case 'begin': d.ok = hw.i2c('ina219', 0x40); return B(d.ok); case 'getBusVoltage_V': return F(ready() ? this.hw.v.supplies[0]?.vMax ?? 0 : NaN); case 'getCurrent_mA': return F(ready() ? (this.hw.v.supplies[0]?.typ ?? 0) + jit(1) : NaN); default: throw bad(); }
    if (cls === 'Adafruit_MPU6050') switch (name) {
      case 'begin': d.ok = hw.i2c('mpu6050', n(0, 0x68)); return B(d.ok); case 'setAccelerometerRange': case 'setGyroRange': case 'setFilterBandwidth': return VOID;
      case 'getEvent': { const g = 9.81, th = (hw.env.tilt * Math.PI) / 180, set = (e: Val | undefined, k: string, v: [number, number, number]) => { const q = e?.v?.[k]?.v; if (q) { q.x = F(v[0]); q.y = F(v[1]); q.z = F(v[2]); } }; if (ready()) { const shake = hw.env.tilt > 45 ? 9 : 0.1; set(a[0], 'acceleration', [g * Math.sin(th) + jit(shake), jit(shake), g * Math.cos(th) + jit(shake)]); set(a[1], 'gyro', [jit(0.02), jit(0.02), jit(0.02)]); if (a[2]?.v) a[2].v.temperature = F(hw.env.temperature + 4); } return B(true); }
      default: throw bad();
    }
    if (cls === 'HX711') {
      const raw = () => { const r = d.dt === undefined ? null : hw.hx(d.dt, d.sck); if (r === null) hw.once('HX711 did not answer: check DT, SCK and power.'); this.sleep = this.time + 100; return r ?? 0; };
      switch (name) {
        case 'begin': d.dt = n(0); d.sck = n(1); d.off ??= 0; d.scale ??= 1; return VOID; case 'is_ready': return B(d.dt !== undefined && hw.hx(d.dt, d.sck) !== null);
        case 'wait_ready_timeout': { const ok = d.dt !== undefined && hw.hx(d.dt, d.sck) !== null; this.sleep = this.time + (ok ? 100 : n(0, 1000)); return B(ok); }
        case 'set_scale': d.scale = n(0, 1) || 1; return VOID; case 'set_offset': d.off = n(0); return VOID; case 'tare': d.off = raw(); return VOID; case 'read': return I(raw()); case 'read_average': return I(raw());
        case 'get_units': return F((raw() - (d.off ?? 0)) / (d.scale ?? 1)); case 'get_value': return F(raw() - (d.off ?? 0));
      }
      throw bad();
    }
    if (cls === 'Servo') switch (name) { case 'attach': d.pin = n(0); hw.setMode(d.pin, 1); return I(1); case 'write': if (d.pin === undefined) { hw.once('servo.write() ran before attach().'); return VOID; } d.a = n(0); hw.attachServo(d.pin, d.a); return VOID; case 'read': return I(d.a ?? 0); case 'writeMicroseconds': d.a = ((n(0) - 500) / 1900) * 180; hw.attachServo(d.pin, d.a); return VOID; case 'detach': case 'setPeriodHertz': return VOID; default: throw bad(); }
    if (cls === 'Adafruit_SSD1306') {
      const t = this.text(name, a);
      if (t !== null) { d.txt = (d.txt ?? '') + t; return I(t.length); }
      switch (name) { case 'begin': d.ok = hw.i2c('ssd1306', n(1, 0x3c)); return B(d.ok); case 'clearDisplay': d.txt = ''; return VOID; case 'display': if (ready()) hw.oled = String(d.txt ?? '').split('\n').filter((l: string, i: number, q: string[]) => l || i < q.length - 1).slice(0, 8).map((l: string) => l.slice(0, 21)); return VOID;
        case 'setCursor': if (d.txt && !d.txt.endsWith('\n')) d.txt += '\n'; return VOID; case 'setTextSize': case 'setTextColor': case 'setRotation': case 'dim': return VOID; }
      throw bad();
    }
    throw bad();
  }
}

/** Shared engineering data model. No UI or framework imports are allowed in src/engine. */

export type PinKind =
  | 'power_in' // needs a supply inside `range`
  | 'power_out' // sources a voltage when its part is energised
  | 'gnd'
  | 'io' // MCU or bidirectional signal
  | 'in'
  | 'out'
  | 'bus' // RS-485 differential pair
  | 'passive'
  | 'bridge' // low-level strain bridge wiring
  | 'rf';

export type Role =
  | 'SDA' | 'SCL' | 'TX' | 'RX' | 'A' | 'B' | 'TRIG' | 'ECHO' | 'OUT' | 'DATA'
  | 'DT' | 'SCK' | 'MOSI' | 'MISO' | 'CS' | 'RST' | 'DIO0' | 'RO' | 'DI' | 'DE' | 'RE'
  | 'IN' | 'PWM' | 'WIPER' | 'ANODE' | 'CATHODE' | 'EPLUS' | 'EMINUS' | 'SPLUS' | 'SMINUS';

export interface PinDef {
  id: string;
  label: string;
  kind: PinKind;
  row: 'L' | 'R' | 'F' | 'B';
  role?: Role;
  /** Allowed supply range, volts (power_in). */
  range?: [number, number];
  /** Highest voltage this signal pin tolerates. */
  vMax?: number;
  /** Logic-high level this pin drives when it is an output. */
  vHigh?: number;
  /** Minimum level this input reads as high. */
  vIH?: number;
  gpio?: number;
  inputOnly?: boolean;
  strap?: string;
  adc?: 1 | 2;
  /** Must be wired for the part to work. */
  required?: boolean;
  note?: string;
}

export type Trust = 'datasheet' | 'mixed' | 'unverified';

export interface Spec { k: string; v: string; src?: number }
export interface Source { label: string; url: string }

export interface PartDef {
  id: string;
  name: string;
  mfr: string;
  mpn: string;
  category: 'Controllers' | 'Sensors' | 'Communication' | 'Power' | 'Outputs' | 'Passives' | 'Antennas';
  summary: string;
  definition: string;
  working: string;
  uses: string[];
  advantages: string[];
  limits: string[];
  safety: string;
  faults: { symptom: string; check: string }[];
  exercise: string;
  specs: Spec[];
  sources: Source[];
  /** How far the electrical ratings below were checked against a published source. */
  trust: Trust;
  trustNote: string;
  pins: PinDef[];
  /** Pins joined together inside the part. */
  internal?: string[][];
  /** Board outline in millimetres [x, z, y-height]. */
  dims: [number, number, number];
  dimsNote: string;
  color: string;
  body: 'board' | 'module' | 'led' | 'resistor' | 'button' | 'battery' | 'psu' | 'servo' | 'antenna' | 'loadcell' | 'ultrasonic' | 'oled' | 'relay' | 'meter' | 'pot' | 'dht';
  /** Typical and peak supply current, milliamps. */
  mA?: { typ: number; peak: number; supplyMin?: number };
  i2c?: number;
  source?: { vMin: number; vMax: number; maxA: number; plus: string; minus: string };
  regulator?: { in: string; out: string; gnd: string; vin: [number, number]; headroom: number; maxA: number };
  props?: { key: string; label: string; unit?: string; options?: number[]; min?: number; max?: number; def: number }[];
}

export interface Inst {
  uid: string;
  partId: string;
  x: number;
  z: number;
  rot: number;
  props: Record<string, number>;
}
export interface PinRef { uid: string; pin: string }
export interface Wire { id: string; a: PinRef; b: PinRef }
export interface Bench { parts: Inst[]; wires: Wire[] }

export type Severity = 'danger' | 'error' | 'warning' | 'info';
export interface Finding {
  code: string;
  severity: Severity;
  title: string;
  detail: string;
  fix: string;
  uids: string[];
}

/** Simulated surroundings that the user controls with sliders. */
export interface Env {
  temperature: number;
  humidity: number;
  pressure: number;
  distance: number;
  presence: boolean;
  load: number;
  pot: number;
  button: boolean;
  tilt: number;
  meterV: number;
  meterA: number;
}
export const DEFAULT_ENV: Env = {
  temperature: 31, humidity: 58, pressure: 1006, distance: 85, presence: true,
  load: 2.5, pot: 40, button: false, tilt: 12, meterV: 231, meterA: 4.2,
};

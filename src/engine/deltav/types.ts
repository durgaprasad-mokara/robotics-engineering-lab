/** Pure TypeScript types for DeltaV Lab simulation, components, and curriculum. */

export type WireColor = 'R' | 'Y' | 'B' | 'N' | 'PE' | 'CTRL';

export const WIRE_COLORS: Record<WireColor, { label: string; hex: string; desc: string }> = {
  R: { label: 'R Phase', hex: '#ef4444', desc: 'Line 1 (230V to N, 415V to Y/B)' },
  Y: { label: 'Y Phase', hex: '#eab308', desc: 'Line 2 (230V to N, 415V to R/B)' },
  B: { label: 'B Phase', hex: '#3b82f6', desc: 'Line 3 (230V to N, 415V to R/Y)' },
  N: { label: 'Neutral', hex: '#94a3b8', desc: 'Neutral return (0V reference)' },
  PE: { label: 'Earth (PE)', hex: '#22c55e', desc: 'Protective Earth (Green/Yellow)' },
  CTRL: { label: 'Control', hex: '#f97316', desc: 'Control & auxiliary wiring (Orange)' },
};

export type TerminalRole = 'L1' | 'L2' | 'L3' | 'N' | 'PE' | 'CTRL' | 'COIL' | 'MOTOR';

export interface DvTerminalDef {
  id: string;
  label: string;
  role: TerminalRole;
  x: number; // relative to component width (0..w)
  y: number; // relative to component height (0..h)
}

export type DvComponentCategory = 'Supplies' | 'Protection' | 'Contactors & Relays' | 'Controls' | 'Indicators & Loads' | 'Terminals';

export interface DvComponentDef {
  id: string;
  name: string;
  iecCode: string; // IEC 81346 designation prefix (Q, F, K, S, H, M, X, G)
  iecSymbol: string;
  category: DvComponentCategory;
  width: number;
  height: number;
  specs: string[];
  workingPrinciple: string;
  datasheetRef: string;
  terminals: DvTerminalDef[];
}

export interface DvPlacedComponent {
  uid: string;
  componentId: string;
  tag: string; // e.g. Q1, K1, S1, M1
  x: number;
  y: number;
  rotation: number; // 0 | 90 | 180 | 270
  /** Interactive user state: e.g. closed/on/pressed/tripped/timerSec */
  state: {
    closed?: boolean;
    pressed?: boolean;
    tripped?: boolean;
    position?: number; // selector switch 0/1/2
    timerSec?: number;
  };
}

export interface DvWire {
  id: string;
  fromUid: string;
  fromTerminal: string;
  toUid: string;
  toTerminal: string;
  color: WireColor;
}

export interface DvCircuit {
  components: DvPlacedComponent[];
  wires: DvWire[];
}

export interface DvFaults {
  openWire?: boolean;
  overloadTrip?: boolean;
  phaseLoss?: boolean;
}

export interface DvSimState {
  running: boolean;
  supplyAvailable: boolean;
  energizedWires: Record<string, boolean>;
  energizedCoils: Record<string, boolean>; // uid -> energized
  selfHoldingActive: Record<string, boolean>; // uid -> holding
  lampsLit: Record<string, boolean>; // uid -> lit
  motorRunning: boolean;
  motorDirection: 'FWD' | 'REV' | 'STOP';
  motorRpm: number;
  shortCircuit: string | null;
  openCircuits: string[];
  messages: string[];
  /** Node potentials for multimeter: key = `${uid}:${terminalId}` */
  potentials: Record<string, { acV: number; phase: 'L1' | 'L2' | 'L3' | 'N' | 'PE' | 'FLOAT' }>;
}

export type MultimeterMode = 'ACV' | 'DCV' | 'OHM' | 'CONT';

export interface DvMultimeterReading {
  mode: MultimeterMode;
  display: string;
  unit: string;
  continuityBeep: boolean;
  overRange: boolean;
  warning?: string;
}

export interface DvQuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface DvQuiz {
  id: string;
  title: string;
  passScore: number;
  questions: DvQuizQuestion[];
}

export interface DvMission {
  id: string;
  number: number;
  title: string;
  objective: string;
  requiredComponents: string[];
  wiringInstructions: string[];
  simulationInstructions: string[];
  expectedResult: string;
  hint: string;
  points: number;
  /** Optional preset circuit loaded when user clicks "Load Starter" */
  starterCircuit?: DvCircuit;
  /** Validation rule key */
  validationType: 'components_only' | 'continuity' | 'motor_run' | 'self_hold' | 'forward_reverse' | 'overload_trip' | 'fault_clear';
}

export interface DvLevel {
  id: string;
  number: number;
  title: string;
  missions: DvMission[];
  quiz: DvQuiz;
}

export interface DvLab {
  id: string;
  name: string;
  shortName: string;
  description: string;
  freeForGuest: boolean;
  guideSummary: string;
  levels: DvLevel[];
}

export interface DvRank {
  id: string;
  name: string;
  minPoints: number;
}

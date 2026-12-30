import { decodeRegisters } from './decoder';
import { DEVICE_LIBRARY } from './devices';
import { VirtualModbusBus } from './simulator';
import type { ByteWordOrder, DecodedReading, RegisterDefinition } from './types';

export const LG5310_PROFILE_ID = 'elmeasure-lg-plus';

export function getLg5310Registers(wordOrderOverride?: ByteWordOrder): RegisterDefinition[] {
  const prof = DEVICE_LIBRARY.find((d) => d.id === LG5310_PROFILE_ID)!;
  return prof.registers.map((r) => ({
    ...r,
    wordOrder: wordOrderOverride ?? r.wordOrder,
    byteOrder: (wordOrderOverride ?? r.wordOrder) === 'BADC' || (wordOrderOverride ?? r.wordOrder) === 'DCBA' ? 'BA' : 'AB',
  }));
}

export interface Lg5310ReadBlock {
  name: string;
  startOffset: number;
  quantity: number;
  registers: RegisterDefinition[];
}

/**
 * Splits the official LG+ 5310 map into 2 contiguous FC03 blocks:
 *   Block 1: 40101–40159 (protocol offsets 100..159, quantity 60) -> 30 FLOAT32s
 *   Block 2: 40217 (protocol offset 216..217, quantity 2) -> Load Hours Received (UINT32)
 * Never requests undocumented addresses 40161–40215.
 */
export function getLg5310ContiguousBlocks(wordOrderOverride?: ByteWordOrder): [Lg5310ReadBlock, Lg5310ReadBlock] {
  const regs = getLg5310Registers(wordOrderOverride);
  const block1Regs = regs.filter((r) => r.protocolOffset >= 100 && r.protocolOffset <= 158);
  const block2Regs = regs.filter((r) => r.protocolOffset === 216);
  return [
    { name: 'Electrical & Power (40101–40159)', startOffset: 100, quantity: 60, registers: block1Regs },
    { name: 'Load Hours (40217)', startOffset: 216, quantity: 2, registers: block2Regs },
  ];
}

export function decodeLg5310BlockData(
  block: Lg5310ReadBlock,
  dataBytes: readonly number[],
  slaveId: number,
  timestamp = Date.now(),
): DecodedReading[] {
  const words: number[] = [];
  for (let i = 0; i + 1 < dataBytes.length; i += 2) {
    words.push(((dataBytes[i]! & 0xff) << 8) | (dataBytes[i + 1]! & 0xff));
  }
  return block.registers.map((reg) => {
    const relWord = reg.protocolOffset - block.startOffset;
    const slice = words.slice(relWord, relWord + reg.wordCount);
    return decodeRegisters(reg, slice, slaveId, timestamp);
  });
}

function floatToWords(val: number, order: ByteWordOrder): [number, number] {
  const buf = new ArrayBuffer(4);
  new DataView(buf).setFloat32(0, val, false);
  const b = new Uint8Array(buf);
  const [A, B, C, D] = [b[0]!, b[1]!, b[2]!, b[3]!];
  let ordered: [number, number, number, number];
  switch (order) {
    case 'ABCD': ordered = [A, B, C, D]; break;
    case 'BADC': ordered = [B, A, D, C]; break;
    case 'CDAB': ordered = [C, D, A, B]; break;
    case 'DCBA': ordered = [D, C, B, A]; break;
  }
  return [((ordered[0] << 8) | ordered[1]) & 0xffff, ((ordered[2] << 8) | ordered[3]) & 0xffff];
}

function uint32ToWords(val: number, order: ByteWordOrder): [number, number] {
  const buf = new ArrayBuffer(4);
  new DataView(buf).setUint32(0, val >>> 0, false);
  const b = new Uint8Array(buf);
  const [A, B, C, D] = [b[0]!, b[1]!, b[2]!, b[3]!];
  let ordered: [number, number, number, number];
  switch (order) {
    case 'ABCD': ordered = [A, B, C, D]; break;
    case 'BADC': ordered = [B, A, D, C]; break;
    case 'CDAB': ordered = [C, D, A, B]; break;
    case 'DCBA': ordered = [D, C, B, A]; break;
  }
  return [((ordered[0] << 8) | ordered[1]) & 0xffff, ((ordered[2] << 8) | ordered[3]) & 0xffff];
}

/**
 * Populates a VirtualModbusBus slave with realistic 3-phase LG+ 5310 holding registers
 * at offsets 100..159 and 216..217 for explicitly-labeled [SIMULATED] testing.
 */
export function attachSimulatedLg5310(bus: VirtualModbusBus, slaveId = 1, order: ByteWordOrder = 'CDAB'): void {
  const holding = new Map<number, number>();
  const sampleFloats: Array<[number, number]> = [
    [100, 12450.5], // Watts Total
    [102, 4150.2],  // Watts R
    [104, 4180.1],  // Watts Y
    [106, 4120.2],  // Watts B
    [108, 1850.0],  // VAR Total
    [110, 610.0],   // VAR R
    [112, 625.0],   // VAR Y
    [114, 615.0],   // VAR B
    [116, 0.988],   // PF Avg
    [118, 0.989],   // PF R
    [120, 0.987],   // PF Y
    [122, 0.988],   // PF B
    [124, 12587.2], // VA Total
    [126, 4194.8],  // VA R
    [128, 4226.4],  // VA Y
    [130, 4166.0],  // VA B
    [132, 415.2],   // VLL Avg
    [134, 415.0],   // Vry
    [136, 415.4],   // Vyb
    [138, 415.2],   // Vbr
    [140, 239.7],   // VLN Avg
    [142, 239.5],   // VR
    [144, 239.9],   // VY
    [146, 239.7],   // VB
    [148, 52.5],    // Current Total
    [150, 17.5],    // Current R
    [152, 17.6],    // Current Y
    [154, 17.4],    // Current B
    [156, 50.01],   // Frequency
    [158, 482910.5], // Wh Received
  ];

  for (const [offset, val] of sampleFloats) {
    const [w0, w1] = floatToWords(val, order);
    holding.set(offset, w0);
    holding.set(offset + 1, w1);
  }
  const [lh0, lh1] = uint32ToWords(1428, order);
  holding.set(216, lh0);
  holding.set(217, lh1);

  bus.addSlave({
    slaveId,
    name: `Simulated ElMeasure LG+ 5310 (Slave ${slaveId})`,
    coils: new Map(),
    discreteInputs: new Map(),
    holdingRegisters: holding,
    inputRegisters: new Map(),
    faults: { expectedBaud: 9600, expectedParity: 'even', expectedStopBits: 1 },
  });
}

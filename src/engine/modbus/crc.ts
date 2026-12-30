import type { CrcCheckResult } from './types';

/**
 * Computes CRC-16/MODBUS over a byte slice.
 * Polynomial: 0xA001 (reflected 0x8005), Init: 0xFFFF.
 * Returns 16-bit integer; on the wire, Modbus RTU transmits low byte first, then high byte.
 */
export function computeModbusCrc16(bytes: readonly number[]): number {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i]! & 0xff;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x0001) !== 0) {
        crc = (crc >>> 1) ^ 0xa001;
      } else {
        crc = crc >>> 1;
      }
    }
  }
  return crc & 0xffff;
}

/** Appends [CRC_LO, CRC_HI] to a Modbus RTU PDU+SlaveID frame. */
export function appendRtuCrc(frameWithoutCrc: readonly number[]): number[] {
  const crc = computeModbusCrc16(frameWithoutCrc);
  return [...frameWithoutCrc, crc & 0xff, (crc >>> 8) & 0xff];
}

/** Validates a complete Modbus RTU frame (minimum 4 bytes: Slave + FC + CRC_LO + CRC_HI). */
export function verifyRtuCrc(frame: readonly number[]): CrcCheckResult {
  if (frame.length < 4) {
    return {
      valid: false,
      receivedLo: 0,
      receivedHi: 0,
      calculatedLo: 0,
      calculatedHi: 0,
      receivedWord: 0,
      calculatedWord: 0,
    };
  }
  const payload = frame.slice(0, frame.length - 2);
  const receivedLo = frame[frame.length - 2]! & 0xff;
  const receivedHi = frame[frame.length - 1]! & 0xff;
  const receivedWord = receivedLo | (receivedHi << 8);

  const calculatedWord = computeModbusCrc16(payload);
  const calculatedLo = calculatedWord & 0xff;
  const calculatedHi = (calculatedWord >>> 8) & 0xff;

  return {
    valid: receivedWord === calculatedWord,
    receivedLo,
    receivedHi,
    calculatedLo,
    calculatedHi,
    receivedWord,
    calculatedWord,
  };
}

/** Computes Modbus ASCII Longitudinal Redundancy Check (LRC) over raw binary bytes. */
export function computeModbusLrc(bytes: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < bytes.length; i++) {
    sum = (sum + (bytes[i]! & 0xff)) & 0xff;
  }
  return ((-sum) & 0xff);
}

/** Formats bytes as uppercase hex string separated by spaces. */
export function bytesToHex(bytes: readonly number[]): string {
  return bytes.map((b) => (b & 0xff).toString(16).toUpperCase().padStart(2, '0')).join(' ');
}

/** Formats bytes as 8-bit binary strings separated by spaces. */
export function bytesToBinary(bytes: readonly number[]): string {
  return bytes.map((b) => (b & 0xff).toString(2).padStart(8, '0')).join(' ');
}

/** Parses a space/comma/0x-separated hex string into byte array. */
export function hexToBytes(hex: string): number[] {
  const cleaned = hex
    .replace(/0x/gi, ' ')
    .replace(/[^0-9a-fA-F\s,]/g, ' ')
    .trim();
  if (!cleaned) return [];
  const tokens = cleaned.split(/[\s,]+/).filter(Boolean);
  const out: number[] = [];
  for (const tok of tokens) {
    if (tok.length > 2 && tok.length % 2 === 0) {
      for (let i = 0; i < tok.length; i += 2) {
        out.push(parseInt(tok.slice(i, i + 2), 16));
      }
    } else {
      const val = parseInt(tok, 16);
      if (!Number.isNaN(val)) out.push(val & 0xff);
    }
  }
  return out;
}

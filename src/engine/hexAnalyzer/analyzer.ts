import type { ByteOrder16, ByteWordOrder } from '../modbus/types';

export interface HexParseResult {
  valid: boolean;
  normalizedHex: string;
  bytes: Uint8Array;
  totalBytes: number;
  totalBits: number;
  inputLength: number;
  complete16Count: number;
  complete32Count: number;
  complete64Count: number;
  error?: string;
}

export interface ByteDetail {
  index: number;
  hex: string;
  decimal: number;
  binary: string;
  bits: [number, number, number, number, number, number, number, number];
  ascii: string;
  isPrintable: boolean;
}

export interface Float32DecodedChunk {
  chunkIndex: number;
  rawHex: string;
  reorderedHex: string;
  binary32: string;
  value: number;
  signBit: 0 | 1;
  exponentBits: number;
  exponentUnbiased: number;
  mantissaHex: string;
  valid: boolean;
}

export interface Uint32DecodedChunk {
  chunkIndex: number;
  rawHex: string;
  reorderedHex: string;
  hexValue: string;
  decimalValue: number;
  binary32: string;
}

export interface Int32DecodedChunk {
  chunkIndex: number;
  rawHex: string;
  reorderedHex: string;
  signedValue: number;
  unsignedEquivalent: number;
  binary32: string;
  isNegative: boolean;
}

export interface Word16DecodedChunk {
  registerIndex: number;
  rawHex: string;
  reorderedHex: string;
  binary16: string;
  value: number;
}

export function parseHexInput(raw: string, allowPartialByte = false): HexParseResult {
  const inputLength = raw.length;
  const cleaned = raw.replace(/\b0x(?=[0-9a-fA-F])/g, '').replace(/[\s,:-]+/g, '');
  if (!cleaned) {
    return {
      valid: true,
      normalizedHex: '',
      bytes: new Uint8Array(0),
      totalBytes: 0,
      totalBits: 0,
      inputLength,
      complete16Count: 0,
      complete32Count: 0,
      complete64Count: 0,
    };
  }

  const bad = cleaned.match(/[^0-9a-fA-F]/);
  if (bad) {
    return {
      valid: false,
      normalizedHex: cleaned.toUpperCase(),
      bytes: new Uint8Array(0),
      totalBytes: 0,
      totalBits: 0,
      inputLength,
      complete16Count: 0,
      complete32Count: 0,
      complete64Count: 0,
      error: `Invalid hexadecimal character '${bad[0]}'. Only 0–9, A–F, and separators are allowed.`,
    };
  }

  let normalized = cleaned.toUpperCase();
  if (normalized.length % 2 !== 0) {
    if (!allowPartialByte) {
      return {
        valid: false,
        normalizedHex: normalized,
        bytes: new Uint8Array(0),
        totalBytes: 0,
        totalBits: 0,
        inputLength,
        complete16Count: 0,
        complete32Count: 0,
        complete64Count: 0,
        error: `Incomplete byte pair: ${normalized.length} hex digits (must be even, or enable Partial-Byte Mode).`,
      };
    }
    normalized = normalized + '0';
  }

  const totalBytes = normalized.length / 2;
  const bytes = new Uint8Array(totalBytes);
  for (let i = 0; i < totalBytes; i++) {
    bytes[i] = parseInt(normalized.slice(i * 2, i * 2 + 2), 16);
  }

  return {
    valid: true,
    normalizedHex: normalized,
    bytes,
    totalBytes,
    totalBits: totalBytes * 8,
    inputLength,
    complete16Count: Math.floor(totalBytes / 2),
    complete32Count: Math.floor(totalBytes / 4),
    complete64Count: Math.floor(totalBytes / 8),
  };
}

export function formatPrintableAscii(byte: number): { ascii: string; isPrintable: boolean } {
  if (byte >= 0x20 && byte <= 0x7e) {
    return { ascii: String.fromCharCode(byte), isPrintable: true };
  }
  const ctrlNames: Record<number, string> = {
    0x00: '<NUL>',
    0x09: '<TAB>',
    0x0a: '<LF>',
    0x0d: '<CR>',
    0x1b: '<ESC>',
    0x7f: '<DEL>',
  };
  return {
    ascii: ctrlNames[byte] ?? `<0x${byte.toString(16).toUpperCase().padStart(2, '0')}>`,
    isPrintable: false,
  };
}

export function analyzeBytes(bytes: Uint8Array): ByteDetail[] {
  const out: ByteDetail[] = [];
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]!;
    const { ascii, isPrintable } = formatPrintableAscii(b);
    const bits: [number, number, number, number, number, number, number, number] = [
      (b >>> 7) & 1,
      (b >>> 6) & 1,
      (b >>> 5) & 1,
      (b >>> 4) & 1,
      (b >>> 3) & 1,
      (b >>> 2) & 1,
      (b >>> 1) & 1,
      b & 1,
    ];
    out.push({
      index: i + 1,
      hex: b.toString(16).toUpperCase().padStart(2, '0'),
      decimal: b,
      binary: b.toString(2).padStart(8, '0'),
      bits,
      ascii,
      isPrintable,
    });
  }
  return out;
}

export function decodeStrictUtf8(bytes: Uint8Array): { valid: boolean; text: string; error?: string } {
  try {
    const dec = new TextDecoder('utf-8', { fatal: true });
    return { valid: true, text: dec.decode(bytes) };
  } catch {
    return { valid: false, text: '', error: 'Byte sequence is not valid UTF-8.' };
  }
}

export function reorderChunk4(slice: Uint8Array, order: ByteWordOrder): Uint8Array {
  const a = slice[0]!;
  const b = slice[1]!;
  const c = slice[2]!;
  const d = slice[3]!;
  switch (order) {
    case 'ABCD': return new Uint8Array([a, b, c, d]);
    case 'DCBA': return new Uint8Array([d, c, b, a]);
    case 'BADC': return new Uint8Array([b, a, d, c]);
    case 'CDAB': return new Uint8Array([c, d, a, b]);
  }
}

function toHexSpaced(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
}

export function decodeFloat32All(bytes: Uint8Array, order: ByteWordOrder): Float32DecodedChunk[] {
  const count = Math.floor(bytes.length / 4);
  const out: Float32DecodedChunk[] = [];
  for (let i = 0; i < count; i++) {
    const raw = bytes.subarray(i * 4, i * 4 + 4);
    const reordered = reorderChunk4(raw, order);
    const dv = new DataView(reordered.buffer, reordered.byteOffset, 4);
    const u32 = dv.getUint32(0, false);
    const val = dv.getFloat32(0, false);
    const signBit = ((u32 >>> 31) & 1) as 0 | 1;
    const exponentBits = (u32 >>> 23) & 0xff;
    const mantissa = u32 & 0x7fffff;

    out.push({
      chunkIndex: i,
      rawHex: toHexSpaced(raw),
      reorderedHex: toHexSpaced(reordered),
      binary32: u32.toString(2).padStart(32, '0'),
      value: val,
      signBit,
      exponentBits,
      exponentUnbiased: exponentBits === 0 ? -126 : exponentBits - 127,
      mantissaHex: `0x${mantissa.toString(16).toUpperCase().padStart(6, '0')}`,
      valid: Number.isFinite(val),
    });
  }
  return out;
}

export function decodeUint32All(bytes: Uint8Array, order: ByteWordOrder): Uint32DecodedChunk[] {
  const count = Math.floor(bytes.length / 4);
  const out: Uint32DecodedChunk[] = [];
  for (let i = 0; i < count; i++) {
    const raw = bytes.subarray(i * 4, i * 4 + 4);
    const reordered = reorderChunk4(raw, order);
    const dv = new DataView(reordered.buffer, reordered.byteOffset, 4);
    const u32 = dv.getUint32(0, false);
    out.push({
      chunkIndex: i,
      rawHex: toHexSpaced(raw),
      reorderedHex: toHexSpaced(reordered),
      hexValue: `0x${u32.toString(16).toUpperCase().padStart(8, '0')}`,
      decimalValue: u32,
      binary32: u32.toString(2).padStart(32, '0'),
    });
  }
  return out;
}

export function decodeInt32All(bytes: Uint8Array, order: ByteWordOrder): Int32DecodedChunk[] {
  const count = Math.floor(bytes.length / 4);
  const out: Int32DecodedChunk[] = [];
  for (let i = 0; i < count; i++) {
    const raw = bytes.subarray(i * 4, i * 4 + 4);
    const reordered = reorderChunk4(raw, order);
    const dv = new DataView(reordered.buffer, reordered.byteOffset, 4);
    const i32 = dv.getInt32(0, false);
    const u32 = dv.getUint32(0, false);
    out.push({
      chunkIndex: i,
      rawHex: toHexSpaced(raw),
      reorderedHex: toHexSpaced(reordered),
      signedValue: i32,
      unsignedEquivalent: u32,
      binary32: u32.toString(2).padStart(32, '0'),
      isNegative: i32 < 0,
    });
  }
  return out;
}

export function decode16BitAll(bytes: Uint8Array, order: ByteOrder16, signed: boolean): Word16DecodedChunk[] {
  const count = Math.floor(bytes.length / 2);
  const out: Word16DecodedChunk[] = [];
  for (let i = 0; i < count; i++) {
    const raw = bytes.subarray(i * 2, i * 2 + 2);
    const reordered = order === 'AB' ? new Uint8Array([raw[0]!, raw[1]!]) : new Uint8Array([raw[1]!, raw[0]!]);
    const dv = new DataView(reordered.buffer, 0, 2);
    const value = signed ? dv.getInt16(0, false) : dv.getUint16(0, false);
    const u16 = dv.getUint16(0, false);
    out.push({
      registerIndex: i,
      rawHex: toHexSpaced(raw),
      reorderedHex: toHexSpaced(reordered),
      binary16: u16.toString(2).padStart(16, '0'),
      value,
    });
  }
  return out;
}

export type ExtendedDataType =
  | 'UINT8'
  | 'INT8'
  | 'UINT16'
  | 'INT16'
  | 'UINT32'
  | 'INT32'
  | 'UINT64'
  | 'INT64'
  | 'FLOAT32'
  | 'FLOAT64'
  | 'ASCII'
  | 'UTF-8'
  | 'BOOL'
  | 'BITFIELD';

export function decodeExtendedSlice(
  slice: Uint8Array,
  dataType: ExtendedDataType,
  order: ByteWordOrder,
  scale = 1,
  offset = 0,
): { ok: boolean; rawNumeric?: number; engineering?: number | string | boolean; hex: string; binary: string; error?: string } {
  const hex = toHexSpaced(slice);
  const binary = Array.from(slice, (b) => b.toString(2).padStart(8, '0')).join(' ');
  if (slice.length === 0) return { ok: false, hex, binary, error: 'Select at least 1 byte.' };

  if (dataType === 'ASCII') {
    const txt = Array.from(slice, (b) => formatPrintableAscii(b).ascii).join('');
    return { ok: true, engineering: txt, hex, binary };
  }
  if (dataType === 'UTF-8') {
    const u = decodeStrictUtf8(slice);
    return u.valid ? { ok: true, engineering: u.text, hex, binary } : { ok: false, hex, binary, error: u.error };
  }
  if (dataType === 'BOOL') {
    return { ok: true, rawNumeric: slice[0]! !== 0 ? 1 : 0, engineering: slice[0]! !== 0, hex, binary };
  }
  if (dataType === 'BITFIELD' || dataType === 'UINT8' || dataType === 'INT8') {
    const b = slice[0]!;
    const raw = dataType === 'INT8' && b > 127 ? b - 256 : b;
    return { ok: true, rawNumeric: raw, engineering: Number((raw * scale + offset).toFixed(6)), hex, binary };
  }
  if (dataType === 'UINT16' || dataType === 'INT16') {
    if (slice.length < 2) return { ok: false, hex, binary, error: 'Need at least 2 bytes.' };
    const swap = order === 'BADC' || order === 'DCBA';
    const buf = swap ? new Uint8Array([slice[1]!, slice[0]!]) : slice.subarray(0, 2);
    const dv = new DataView(buf.buffer, buf.byteOffset, 2);
    const raw = dataType === 'INT16' ? dv.getInt16(0, false) : dv.getUint16(0, false);
    return { ok: true, rawNumeric: raw, engineering: Number((raw * scale + offset).toFixed(6)), hex, binary };
  }
  if (dataType === 'UINT32' || dataType === 'INT32' || dataType === 'FLOAT32') {
    if (slice.length < 4) return { ok: false, hex, binary, error: 'Need at least 4 bytes.' };
    const re = reorderChunk4(slice.subarray(0, 4), order);
    const dv = new DataView(re.buffer, 0, 4);
    const raw = dataType === 'UINT32' ? dv.getUint32(0, false) : dataType === 'INT32' ? dv.getInt32(0, false) : dv.getFloat32(0, false);
    if (!Number.isFinite(raw)) return { ok: false, hex, binary, error: 'NaN or Infinity (check byte order).' };
    return { ok: true, rawNumeric: raw, engineering: Number((raw * scale + offset).toFixed(6)), hex, binary };
  }

  // 64-bit types
  if (slice.length < 8) return { ok: false, hex, binary, error: 'Need at least 8 bytes.' };
  const swapWords = order === 'CDAB' || order === 'DCBA';
  const swapBytes = order === 'BADC' || order === 'DCBA';
  const words = [slice.subarray(0, 2), slice.subarray(2, 4), slice.subarray(4, 6), slice.subarray(6, 8)];
  const orderedWords = swapWords ? [...words].reverse() : words;
  const buf8 = new Uint8Array(8);
  orderedWords.forEach((w, idx) => {
    buf8[idx * 2] = swapBytes ? w[1]! : w[0]!;
    buf8[idx * 2 + 1] = swapBytes ? w[0]! : w[1]!;
  });
  const dv8 = new DataView(buf8.buffer, 0, 8);
  const raw =
    dataType === 'UINT64'
      ? Number(dv8.getBigUint64(0, false))
      : dataType === 'INT64'
        ? Number(dv8.getBigInt64(0, false))
        : dv8.getFloat64(0, false);
  if (!Number.isFinite(raw)) return { ok: false, hex, binary, error: 'NaN or Infinity.' };
  return { ok: true, rawNumeric: raw, engineering: Number((raw * scale + offset).toFixed(6)), hex, binary };
}

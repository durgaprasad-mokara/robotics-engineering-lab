import type {
  ByteOrder16,
  ByteWordOrder,
  DecodedReading,
  ModbusDataType,
  RegisterDefinition,
} from './types';

export function requiredWordCount(dataType: ModbusDataType, currentWordCount = 1): number {
  switch (dataType) {
    case 'BOOL':
    case 'UINT16':
    case 'INT16':
    case 'BITFIELD':
      return 1;
    case 'UINT32':
    case 'INT32':
    case 'FLOAT32':
      return 2;
    case 'UINT64':
    case 'INT64':
    case 'FLOAT64':
      return 4;
    case 'ASCII':
      return Math.max(1, currentWordCount);
  }
}

/**
 * Reorders 4 bytes from a 32-bit register pair according to ABCD / BADC / CDAB / DCBA.
 * Wire order of two 16-bit big-endian registers [W0, W1] has bytes [A, B, C, D]:
 *   A = W0 >> 8, B = W0 & 0xFF, C = W1 >> 8, D = W1 & 0xFF.
 * Returns a 4-byte Uint8Array in standard big-endian [MSB..LSB] order for DataView.
 */
export function reorder4BytesToBigEndian(
  w0: number,
  w1: number,
  order: ByteWordOrder,
): Uint8Array {
  const A = (w0 >>> 8) & 0xff;
  const B = w0 & 0xff;
  const C = (w1 >>> 8) & 0xff;
  const D = w1 & 0xff;
  switch (order) {
    case 'ABCD':
      return new Uint8Array([A, B, C, D]);
    case 'BADC':
      return new Uint8Array([B, A, D, C]);
    case 'CDAB':
      return new Uint8Array([C, D, A, B]);
    case 'DCBA':
      return new Uint8Array([D, C, B, A]);
  }
}

/** Reorders 8 bytes from four 16-bit registers [W0, W1, W2, W3] to big-endian for DataView. */
export function reorder8BytesToBigEndian(
  regs: readonly number[],
  wordOrder: ByteWordOrder,
): Uint8Array {
  const w0 = regs[0] ?? 0;
  const w1 = regs[1] ?? 0;
  const w2 = regs[2] ?? 0;
  const w3 = regs[3] ?? 0;
  const swapBytesInWord = wordOrder === 'BADC' || wordOrder === 'DCBA';
  const swapWords = wordOrder === 'CDAB' || wordOrder === 'DCBA';
  const words = swapWords ? [w3, w2, w1, w0] : [w0, w1, w2, w3];
  const out = new Uint8Array(8);
  for (let i = 0; i < 4; i++) {
    const hi = (words[i]! >>> 8) & 0xff;
    const lo = words[i]! & 0xff;
    out[i * 2] = swapBytesInWord ? lo : hi;
    out[i * 2 + 1] = swapBytesInWord ? hi : lo;
  }
  return out;
}

export function reorder16BitWord(word: number, byteOrder: ByteOrder16): number {
  const w = word & 0xffff;
  if (byteOrder === 'AB') return w;
  return ((w & 0xff) << 8) | ((w >>> 8) & 0xff);
}

export function decodeRegisters(
  def: RegisterDefinition,
  rawRegisters: readonly number[],
  slaveId: number,
  timestamp = Date.now(),
): DecodedReading {
  const needed = requiredWordCount(def.dataType, def.wordCount);
  const rawHex = rawRegisters.map((r) => `0x${(r & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`).join(' ');
  const rawDecimal = rawRegisters.map((r) => String(r & 0xffff)).join(', ');

  if (rawRegisters.length < needed) {
    return {
      registerId: def.id,
      parameter: def.parameter,
      protocolAddress: def.protocolOffset,
      registerReference: def.registerReference,
      slaveId,
      quality: 'undecodable',
      rawRegisters: [...rawRegisters],
      rawHex,
      rawDecimal,
      decodedValue: null,
      engineeringValue: null,
      unit: def.unit,
      timestamp,
      errorMessage: `Expected ${needed} word(s) for ${def.dataType}, received ${rawRegisters.length}.`,
    };
  }

  try {
    let decodedValue: number | string | boolean | null = null;
    let engineeringValue: number | string | boolean | null = null;

    if (def.dataType === 'BOOL') {
      const bitVal = Boolean((rawRegisters[0]! & (def.bitMask ?? 1)) !== 0);
      decodedValue = bitVal;
      engineeringValue = bitVal;
    } else if (def.dataType === 'BITFIELD') {
      const w = reorder16BitWord(rawRegisters[0]!, def.byteOrder);
      const mask = def.bitMask ?? 0xffff;
      const shift = def.bitShift ?? 0;
      const val = (w & mask) >>> shift;
      decodedValue = val;
      engineeringValue = Number((val * def.scale + def.offset).toFixed(6));
    } else if (def.dataType === 'UINT16') {
      const w = reorder16BitWord(rawRegisters[0]!, def.byteOrder);
      decodedValue = w;
      engineeringValue = Number((w * def.scale + def.offset).toFixed(6));
    } else if (def.dataType === 'INT16') {
      const w = reorder16BitWord(rawRegisters[0]!, def.byteOrder);
      const signed = w > 0x7fff ? w - 0x10000 : w;
      decodedValue = signed;
      engineeringValue = Number((signed * def.scale + def.offset).toFixed(6));
    } else if (def.dataType === 'UINT32' || def.dataType === 'INT32' || def.dataType === 'FLOAT32') {
      const bytes = reorder4BytesToBigEndian(rawRegisters[0]!, rawRegisters[1]!, def.wordOrder);
      const dv = new DataView(bytes.buffer);
      let num: number;
      if (def.dataType === 'UINT32') num = dv.getUint32(0, false);
      else if (def.dataType === 'INT32') num = dv.getInt32(0, false);
      else {
        num = dv.getFloat32(0, false);
        if (!Number.isFinite(num)) {
          return {
            registerId: def.id,
            parameter: def.parameter,
            protocolAddress: def.protocolOffset,
            registerReference: def.registerReference,
            slaveId,
            quality: 'undecodable',
            rawRegisters: [...rawRegisters],
            rawHex,
            rawDecimal,
            decodedValue: null,
            engineeringValue: null,
            unit: def.unit,
            timestamp,
            errorMessage: 'Decoded FLOAT32 is NaN or Infinity (check byte/word order).',
          };
        }
      }
      decodedValue = Number.isInteger(num) ? num : Number(num.toFixed(6));
      engineeringValue = Number((num * def.scale + def.offset).toFixed(6));
    } else if (def.dataType === 'UINT64' || def.dataType === 'INT64' || def.dataType === 'FLOAT64') {
      const bytes = reorder8BytesToBigEndian(rawRegisters, def.wordOrder);
      const dv = new DataView(bytes.buffer);
      let num: number;
      if (def.dataType === 'UINT64') num = Number(dv.getBigUint64(0, false));
      else if (def.dataType === 'INT64') num = Number(dv.getBigInt64(0, false));
      else {
        num = dv.getFloat64(0, false);
        if (!Number.isFinite(num)) {
          return {
            registerId: def.id,
            parameter: def.parameter,
            protocolAddress: def.protocolOffset,
            registerReference: def.registerReference,
            slaveId,
            quality: 'undecodable',
            rawRegisters: [...rawRegisters],
            rawHex,
            rawDecimal,
            decodedValue: null,
            engineeringValue: null,
            unit: def.unit,
            timestamp,
            errorMessage: 'Decoded FLOAT64 is NaN or Infinity (check byte/word order).',
          };
        }
      }
      decodedValue = Number.isInteger(num) ? num : Number(num.toFixed(6));
      engineeringValue = Number((num * def.scale + def.offset).toFixed(6));
    } else if (def.dataType === 'ASCII') {
      const chars: string[] = [];
      for (let i = 0; i < needed; i++) {
        const w = reorder16BitWord(rawRegisters[i]!, def.byteOrder);
        const hi = (w >>> 8) & 0xff;
        const lo = w & 0xff;
        if (hi >= 32 && hi <= 126) chars.push(String.fromCharCode(hi));
        if (lo >= 32 && lo <= 126) chars.push(String.fromCharCode(lo));
      }
      const str = chars.join('').trim();
      decodedValue = str;
      engineeringValue = str;
    }

    return {
      registerId: def.id,
      parameter: def.parameter,
      protocolAddress: def.protocolOffset,
      registerReference: def.registerReference,
      slaveId,
      quality: 'valid',
      rawRegisters: [...rawRegisters],
      rawHex,
      rawDecimal,
      decodedValue,
      engineeringValue,
      unit: def.unit,
      timestamp,
    };
  } catch (err) {
    return {
      registerId: def.id,
      parameter: def.parameter,
      protocolAddress: def.protocolOffset,
      registerReference: def.registerReference,
      slaveId,
      quality: 'undecodable',
      rawRegisters: [...rawRegisters],
      rawHex,
      rawDecimal,
      decodedValue: null,
      engineeringValue: null,
      unit: def.unit,
      timestamp,
      errorMessage: err instanceof Error ? err.message : 'Decode error',
    };
  }
}

/** Encodes a numeric engineering value back into 16-bit Modbus register words for confirmed write operations. */
export function encodeValueToRegisters(def: RegisterDefinition, engineeringValue: number): number[] {
  const scale = def.scale === 0 ? 1 : def.scale;
  const raw = (engineeringValue - def.offset) / scale;

  if (def.dataType === 'UINT16' || def.dataType === 'INT16' || def.dataType === 'BOOL' || def.dataType === 'BITFIELD') {
    const word = Math.round(raw) & 0xffff;
    return [reorder16BitWord(word, def.byteOrder)];
  }
  if (def.dataType === 'UINT32' || def.dataType === 'INT32' || def.dataType === 'FLOAT32') {
    const buf = new ArrayBuffer(4);
    const dv = new DataView(buf);
    if (def.dataType === 'UINT32') dv.setUint32(0, Math.round(raw) >>> 0, false);
    else if (def.dataType === 'INT32') dv.setInt32(0, Math.round(raw) | 0, false);
    else dv.setFloat32(0, raw, false);
    const b = new Uint8Array(buf);
    const [A, B, C, D] = [b[0]!, b[1]!, b[2]!, b[3]!];
    let ordered: [number, number, number, number];
    switch (def.wordOrder) {
      case 'ABCD': ordered = [A, B, C, D]; break;
      case 'BADC': ordered = [B, A, D, C]; break;
      case 'CDAB': ordered = [C, D, A, B]; break;
      case 'DCBA': ordered = [D, C, B, A]; break;
    }
    return [((ordered[0] << 8) | ordered[1]) & 0xffff, ((ordered[2] << 8) | ordered[3]) & 0xffff];
  }
  throw new Error(`Encoding ${def.dataType} for write is not supported.`);
}

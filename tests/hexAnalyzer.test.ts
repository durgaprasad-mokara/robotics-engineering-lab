import { describe, expect, it } from 'vitest';
import {
  analyzeBytes,
  decode16BitAll,
  decodeExtendedSlice,
  decodeFloat32All,
  decodeInt32All,
  decodeStrictUtf8,
  decodeUint32All,
  parseHexInput,
} from '../src/engine/hexAnalyzer/analyzer';

describe('Industrial Hex Analyzer & Endian Converter', () => {
  it('validates, normalizes, and counts byte/bit/word groups', () => {
    const ok = parseHexInput('41 42 43 44 3F 80 00 00');
    expect(ok.valid).toBe(true);
    expect(ok.normalizedHex).toBe('414243443F800000');
    expect(ok.totalBytes).toBe(8);
    expect(ok.totalBits).toBe(64);
    expect(ok.complete16Count).toBe(4);
    expect(ok.complete32Count).toBe(2);
    expect(ok.complete64Count).toBe(1);

    // Rejects invalid hex & incomplete byte pairs
    expect(parseHexInput('41 4G').valid).toBe(false);
    expect(parseHexInput('41 4').valid).toBe(false);
    expect(parseHexInput('41 4', true).valid).toBe(true);
  });

  it('matches all mandatory IEEE-754 FLOAT32, UINT32, INT32, and 16-bit test vectors', () => {
    // 3F 80 00 00 -> FLOAT32 ABCD = 1.0
    const fAbcd = decodeFloat32All(parseHexInput('3F 80 00 00').bytes, 'ABCD');
    expect(fAbcd[0]!.value).toBe(1.0);
    expect(fAbcd[0]!.signBit).toBe(0);

    // 00 00 80 3F -> FLOAT32 DCBA = 1.0
    const fDcba = decodeFloat32All(parseHexInput('00 00 80 3F').bytes, 'DCBA');
    expect(fDcba[0]!.value).toBe(1.0);

    // Negative float (-10.0 = C1 20 00 00) & BADC / CDAB
    const fNeg = decodeFloat32All(parseHexInput('C1 20 00 00').bytes, 'ABCD');
    expect(fNeg[0]!.value).toBe(-10.0);
    expect(fNeg[0]!.signBit).toBe(1);
    expect(decodeFloat32All(parseHexInput('20 C1 00 00').bytes, 'BADC')[0]!.value).toBe(-10.0);
    expect(decodeFloat32All(parseHexInput('00 00 C1 20').bytes, 'CDAB')[0]!.value).toBe(-10.0);

    // 12 34 -> UINT16 AB = 4660; 34 12 -> UINT16 BA = 4660
    expect(decode16BitAll(parseHexInput('12 34').bytes, 'AB', false)[0]!.value).toBe(4660);
    expect(decode16BitAll(parseHexInput('34 12').bytes, 'BA', false)[0]!.value).toBe(4660);

    // FF FF -> INT16 AB = -1
    expect(decode16BitAll(parseHexInput('FF FF').bytes, 'AB', true)[0]!.value).toBe(-1);

    // 00 00 04 D2 -> UINT32 ABCD = 1234
    expect(decodeUint32All(parseHexInput('00 00 04 D2').bytes, 'ABCD')[0]!.decimalValue).toBe(1234);

    // FF FF FF FF -> INT32 ABCD = -1
    const iNeg = decodeInt32All(parseHexInput('FF FF FF FF').bytes, 'ABCD')[0]!;
    expect(iNeg.signedValue).toBe(-1);
    expect(iNeg.unsignedEquivalent).toBe(4294967295);
    expect(iNeg.isNegative).toBe(true);
  });

  it('analyzes ASCII, strict UTF-8, bits, extended scaling, and large inputs', () => {
    const bytes = parseHexInput('41 42 43 44').bytes;
    const details = analyzeBytes(bytes);
    expect(details[0]!.ascii).toBe('A');
    expect(details[0]!.binary).toBe('01000001');
    expect(details[0]!.decimal).toBe(65);

    // Invalid UTF-8 rejected cleanly
    expect(decodeStrictUtf8(parseHexInput('FF FE').bytes).valid).toBe(false);

    // Extended slice scaling: 09 00 (2304) * 0.1 = 230.4
    const scaled = decodeExtendedSlice(parseHexInput('09 00').bytes, 'UINT16', 'ABCD', 0.1, 0);
    expect(scaled.ok).toBe(true);
    expect(scaled.engineering).toBe(230.4);

    // Large input (8 KB)
    const large = '41 42 43 44 '.repeat(2000);
    const pLarge = parseHexInput(large);
    expect(pLarge.valid).toBe(true);
    expect(pLarge.totalBytes).toBe(8000);
  });
});

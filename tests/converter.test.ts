import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  bytesToBase64,
  bytesToBinaryString,
  bytesToDecimalString,
  bytesToHexString,
  decodeBytesToText,
  encodeTextToBytes,
  parseBase64ToBytes,
  parseBinaryToBytes,
  parseDecimalToBytes,
  parseHexToBytes,
} from '../src/engine/converter/codecs';
import { computeDigest } from '../src/engine/converter/hashes';
import { verifyRtuCrc } from '../src/engine/modbus/crc';

describe('Data Converter & Checksum Analyzer', () => {
  it('matches mandatory HELLO test vectors across Hex, Base64, Decimal, and Binary', () => {
    const enc = encodeTextToBytes('HELLO', 'utf-8');
    expect(enc.ok).toBe(true);
    const bytes = enc.value!;

    expect(bytesToHexString(bytes, 'upper', 'space')).toBe('48 45 4C 4C 4F');
    expect(bytesToBase64(bytes)).toBe('SEVMTE8=');
    expect(bytesToDecimalString(bytes, 'space')).toBe('72 69 76 76 79');
    expect(bytesToBinaryString(bytes, 'space')).toBe('01001000 01000101 01001100 01001100 01001111');

    // Round-trip decoding
    expect(decodeBytesToText(parseHexToBytes('48 45 4C 4C 4F').value!).value).toBe('HELLO');
    expect(decodeBytesToText(parseBase64ToBytes('SEVMTE8=').value!).value).toBe('HELLO');
    expect(decodeBytesToText(parseDecimalToBytes('72 69 76 76 79').value!).value).toBe('HELLO');
    expect(decodeBytesToText(parseBinaryToBytes('01001000 01000101 01001100 01001100 01001111').value!).value).toBe('HELLO');
  });

  it('handles empty input, multiline text, Unicode UTF-8, strict ASCII, and large inputs', () => {
    expect(encodeTextToBytes('').value!.length).toBe(0);
    expect(parseHexToBytes('').value!.length).toBe(0);
    expect(parseBinaryToBytes('').value!.length).toBe(0);
    expect(parseBase64ToBytes('').value!.length).toBe(0);

    // Unicode UTF-8 (1 char != 1 byte)
    const uni = '⚡Ω';
    const uniBytes = encodeTextToBytes(uni, 'utf-8');
    expect(uniBytes.ok).toBe(true);
    expect(uniBytes.value!.length).toBe(5); // ⚡ = 3 bytes, Ω = 2 bytes
    expect(decodeBytesToText(parseBase64ToBytes(bytesToBase64(uniBytes.value!)).value!, 'utf-8').value).toBe(uni);
    expect(encodeTextToBytes(uni, 'ascii').ok).toBe(false);

    // Multiline & Large input (50 KB)
    const multi = 'Line 1\nLine 2\r\nLine 3';
    expect(decodeBytesToText(parseBase64ToBytes(bytesToBase64(encodeTextToBytes(multi).value!)).value!).value).toBe(multi);

    const large = 'A'.repeat(50_000);
    const largeBytes = encodeTextToBytes(large).value!;
    expect(largeBytes.length).toBe(50_000);
    expect(parseBase64ToBytes(bytesToBase64(largeBytes)).value!.length).toBe(50_000);
  });

  it('rejects invalid Binary, Hex, Decimal, and Base64 without silently discarding characters', () => {
    expect(parseBinaryToBytes('01001002').ok).toBe(false);
    expect(parseBinaryToBytes('0101').ok).toBe(true); // 4-bit padded byte
    expect(parseBinaryToBytes('010101010').ok).toBe(false); // 9 bits not aligned

    expect(parseHexToBytes('48 4G').ok).toBe(false);
    expect(parseHexToBytes('48 4').ok).toBe(true);
    expect(parseHexToBytes('484').ok).toBe(false);

    expect(parseDecimalToBytes('72 256').ok).toBe(false);
    expect(parseDecimalToBytes('72 abc').ok).toBe(false);

    expect(parseBase64ToBytes('SEVMTE8').ok).toBe(false);
    expect(parseBase64ToBytes('SEVM!E8=').ok).toBe(false);
  });

  it('verifies CRC32, MD5, SHA-1, RIPEMD-128, GOST R 34.11-94, and Modbus CRC16', async () => {
    const vec = new TextEncoder().encode('123456789');
    expect(await computeDigest('CRC32', vec)).toBe('CBF43926');

    const abc = new TextEncoder().encode('abc');
    const empty = new Uint8Array(0);

    // Cross-verify MD5 & SHA-1 against Node OpenSSL crypto
    expect(await computeDigest('MD5', abc)).toBe(createHash('md5').update('abc').digest('hex'));
    expect(await computeDigest('SHA-1', abc)).toBe(createHash('sha1').update('abc').digest('hex'));

    // Official ISO/IEC 10118-3 RIPEMD-128 test vectors
    expect(await computeDigest('RIPEMD-128', empty)).toBe('cdf26213a150dc3ecb610f18f6b38b46');
    expect(await computeDigest('RIPEMD-128', abc)).toBe('c14a12199c66e4ba84636b0f69144c77');

    // GOST R 34.11-94 CryptoPro S-box (256-bit = 64 hex chars)
    const gostEmpty = await computeDigest('GOST-34.11-94', empty);
    expect(gostEmpty).toMatch(/^[0-9a-f]{64}$/);
    expect(gostEmpty).toBe('981e5f3ca30c841487830f84fb433e13ac1101569b9c13584ac483234cd656c0');

    // Modbus RTU CRC16
    expect(verifyRtuCrc([0x01, 0x03, 0x00, 0x00, 0x00, 0x02, 0xc4, 0x0b]).valid).toBe(true);
  });
});

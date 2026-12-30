export type TextEncodingMode = 'utf-8' | 'ascii';
export type ByteSeparator = 'space' | 'none' | 'comma' | 'colon';
export type HexCase = 'upper' | 'lower';

export interface FormatOptions {
  encoding: TextEncodingMode;
  hexCase: HexCase;
  hexSeparator: ByteSeparator;
  binarySeparator: ByteSeparator;
  decimalSeparator: 'space' | 'comma';
}

export const DEFAULT_FORMAT_OPTIONS: FormatOptions = {
  encoding: 'utf-8',
  hexCase: 'upper',
  hexSeparator: 'space',
  binarySeparator: 'space',
  decimalSeparator: 'space',
};

export interface CodecResult<T> {
  ok: boolean;
  value?: T;
  error?: string;
}

const textEncoder = new TextEncoder();
const textDecoderFatal = new TextDecoder('utf-8', { fatal: true });

function sepChar(sep: ByteSeparator): string {
  switch (sep) {
    case 'space': return ' ';
    case 'comma': return ', ';
    case 'colon': return ':';
    case 'none': return '';
  }
}

export function encodeTextToBytes(text: string, encoding: TextEncodingMode = 'utf-8'): CodecResult<Uint8Array> {
  if (encoding === 'ascii') {
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (code > 0x7f) {
        return {
          ok: false,
          error: `Non-ASCII character '${text[i]}' (U+${code.toString(16).toUpperCase().padStart(4, '0')}) at index ${i}. Switch encoding to UTF-8 for Unicode.`,
        };
      }
    }
  }
  return { ok: true, value: textEncoder.encode(text) };
}

export function decodeBytesToText(bytes: Uint8Array, encoding: TextEncodingMode = 'utf-8'): CodecResult<string> {
  if (encoding === 'ascii') {
    for (let i = 0; i < bytes.length; i++) {
      if (bytes[i]! > 0x7f) {
        return {
          ok: false,
          error: `Byte 0x${bytes[i]!.toString(16).toUpperCase().padStart(2, '0')} at offset ${i} is outside 7-bit ASCII (0–127). Switch to UTF-8.`,
        };
      }
    }
  }
  try {
    return { ok: true, value: textDecoderFatal.decode(bytes) };
  } catch {
    return { ok: false, error: 'Byte sequence is not valid UTF-8.' };
  }
}

export function bytesToBinaryString(bytes: Uint8Array, sep: ByteSeparator = 'space'): string {
  const s = sepChar(sep);
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    parts.push(bytes[i]!.toString(2).padStart(8, '0'));
  }
  return parts.join(s);
}

export function parseBinaryToBytes(input: string): CodecResult<Uint8Array> {
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, value: new Uint8Array(0) };

  // Check for any invalid characters besides 0, 1, whitespace, comma, colon
  const badMatch = trimmed.match(/[^01\s,:]/);
  if (badMatch) {
    return { ok: false, error: `Invalid binary character '${badMatch[0]}'. Only 0, 1, and separators are allowed.` };
  }

  const tokens = trimmed.split(/[\s,:]+/).filter(Boolean);
  const bytes: number[] = [];

  for (let idx = 0; idx < tokens.length; idx++) {
    const tok = tokens[idx]!;
    if (tok.length <= 8) {
      bytes.push(parseInt(tok, 2));
    } else if (tok.length % 8 === 0) {
      for (let j = 0; j < tok.length; j += 8) {
        bytes.push(parseInt(tok.slice(j, j + 8), 2));
      }
    } else {
      return {
        ok: false,
        error: `Binary token #${idx + 1} ("${tok.slice(0, 16)}…") has length ${tok.length}, which is not 8-bit aligned.`,
      };
    }
  }
  return { ok: true, value: new Uint8Array(bytes) };
}

export function bytesToHexString(bytes: Uint8Array, hexCase: HexCase = 'upper', sep: ByteSeparator = 'space'): string {
  const s = sepChar(sep);
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    const h = bytes[i]!.toString(16).padStart(2, '0');
    parts.push(hexCase === 'upper' ? h.toUpperCase() : h);
  }
  return parts.join(s);
}

export function parseHexToBytes(input: string): CodecResult<Uint8Array> {
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, value: new Uint8Array(0) };

  // Strip optional 0x prefixes only when followed by hex digits
  const withoutPrefix = trimmed.replace(/\b0x(?=[0-9a-fA-F])/g, '');
  const badMatch = withoutPrefix.match(/[^0-9a-fA-F\s,:]/);
  if (badMatch) {
    return { ok: false, error: `Invalid hexadecimal character '${badMatch[0]}'.` };
  }

  const tokens = withoutPrefix.split(/[\s,:]+/).filter(Boolean);
  const bytes: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    if (tok.length === 1) {
      bytes.push(parseInt(tok, 16));
    } else if (tok.length % 2 === 0) {
      for (let j = 0; j < tok.length; j += 2) {
        bytes.push(parseInt(tok.slice(j, j + 2), 16));
      }
    } else {
      return {
        ok: false,
        error: `Hex token "${tok}" has odd length (${tok.length}). Each byte requires 2 hex digits.`,
      };
    }
  }
  return { ok: true, value: new Uint8Array(bytes) };
}

export function bytesToDecimalString(bytes: Uint8Array, sep: 'space' | 'comma' = 'space'): string {
  const s = sep === 'comma' ? ', ' : ' ';
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    parts.push(String(bytes[i]!));
  }
  return parts.join(s);
}

export function parseDecimalToBytes(input: string): CodecResult<Uint8Array> {
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, value: new Uint8Array(0) };

  const badMatch = trimmed.match(/[^0-9\s,]/);
  if (badMatch) {
    return { ok: false, error: `Invalid decimal byte character '${badMatch[0]}'. Only digits 0–9 and spaces/commas are allowed.` };
  }

  const tokens = trimmed.split(/[\s,]+/).filter(Boolean);
  const bytes: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const n = Number(tokens[i]!);
    if (!Number.isInteger(n) || n < 0 || n > 255) {
      return { ok: false, error: `Decimal value "${tokens[i]}" is out of byte range (0–255).` };
    }
    bytes.push(n);
  }
  return { ok: true, value: new Uint8Array(bytes) };
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  let bin = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(bin);
}

export function parseBase64ToBytes(input: string): CodecResult<Uint8Array> {
  const compact = input.replace(/\s+/g, '');
  if (!compact) return { ok: true, value: new Uint8Array(0) };

  if (compact.length % 4 !== 0) {
    return { ok: false, error: `Invalid Base64 length (${compact.length}). Base64 length must be a multiple of 4.` };
  }
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(compact)) {
    return { ok: false, error: 'Invalid Base64 characters detected. Allowed: A–Z, a–z, 0–9, +, /, and trailing =.' };
  }
  try {
    const bin = atob(compact);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return { ok: true, value: out };
  } catch {
    return { ok: false, error: 'Malformed Base64 string.' };
  }
}

export function countTextStats(text: string, bytes: Uint8Array) {
  return {
    characters: Array.from(text).length,
    bytes: bytes.length,
    bits: bytes.length * 8,
  };
}

import { computeGost94CryptoProHex } from './gost';

export type DigestAlgorithm =
  | 'CRC32'
  | 'MD5'
  | 'SHA-1'
  | 'RIPEMD-128'
  | 'GOST-34.11-94';

export interface DigestMetadata {
  id: DigestAlgorithm;
  name: string;
  kind: 'Checksum' | 'Cryptographic Hash (Legacy)' | 'Cryptographic Hash';
  bitLength: number;
  hexLength: number;
  securityNote: string;
}

export const DIGEST_ALGORITHMS: Record<DigestAlgorithm, DigestMetadata> = {
  CRC32: {
    id: 'CRC32',
    name: 'CRC-32 (IEEE 802.3)',
    kind: 'Checksum',
    bitLength: 32,
    hexLength: 8,
    securityNote: 'Error-detection checksum only (polynomial 0xEDB88320). Not a cryptographic hash.',
  },
  MD5: {
    id: 'MD5',
    name: 'MD5 (RFC 1321)',
    kind: 'Cryptographic Hash (Legacy)',
    bitLength: 128,
    hexLength: 32,
    securityNote: 'Outdated for security-sensitive applications (collision-vulnerable). Use only for legacy compatibility and learning, never for passwords.',
  },
  'SHA-1': {
    id: 'SHA-1',
    name: 'SHA-1 (FIPS 180-4)',
    kind: 'Cryptographic Hash (Legacy)',
    bitLength: 160,
    hexLength: 40,
    securityNote: 'Outdated for security-sensitive applications (deprecated for digital signatures). Provided for compatibility and learning.',
  },
  'RIPEMD-128': {
    id: 'RIPEMD-128',
    name: 'RIPEMD-128 (ISO/IEC 10118-3)',
    kind: 'Cryptographic Hash (Legacy)',
    bitLength: 128,
    hexLength: 32,
    securityNote: '128-bit legacy hash function. Modern systems should prefer 256-bit digests.',
  },
  'GOST-34.11-94': {
    id: 'GOST-34.11-94',
    name: 'GOST R 34.11-94 (CryptoPro S-box)',
    kind: 'Cryptographic Hash (Legacy)',
    bitLength: 256,
    hexLength: 64,
    securityNote: 'GOST R 34.11-94 256-bit digest using the RFC 4357 CryptoPro parameter set (superseded by GOST R 34.11-2012).',
  },
};

// ==================== CRC-32 (IEEE 802.3) ====================
const CRC32_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[i] = c >>> 0;
  }
  return t;
})();

export function computeCrc32Hex(bytes: Uint8Array): string {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

// ==================== MD5 (RFC 1321) ====================
const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
const MD5_K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0);

function rotl(x: number, n: number): number {
  return ((x << n) | (x >>> (32 - n))) >>> 0;
}

export function computeMd5Hex(bytes: Uint8Array): string {
  const bitLen = bytes.length * 8;
  const padLen = ((56 - ((bytes.length + 1) % 64)) + 64) % 64;
  const padded = new Uint8Array(bytes.length + 1 + padLen + 8);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, bitLen >>> 0, true);
  dv.setUint32(padded.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let off = 0; off < padded.length; off += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(off + j * 4, true);

    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F = 0, g = 0;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }

      const tmp = D;
      D = C;
      C = B;
      B = (B + rotl((A + F + MD5_K[i]! + M[g]!) >>> 0, MD5_S[i]!)) >>> 0;
      A = tmp;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const odv = new DataView(out.buffer);
  odv.setUint32(0, a0, true);
  odv.setUint32(4, b0, true);
  odv.setUint32(8, c0, true);
  odv.setUint32(12, d0, true);
  return Array.from(out, (b) => b.toString(16).padStart(2, '0')).join('');
}

// ==================== SHA-1 (Web Crypto FIPS 180-4) ====================
export async function computeSha1Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const buf = await crypto.subtle.digest('SHA-1', copy.buffer);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

// ==================== RIPEMD-128 (ISO/IEC 10118-3) ====================
const RMD_R1 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 7, 4, 13, 1, 10, 6, 15, 3, 12, 0, 9, 5, 2, 14, 11, 8, 3, 10, 14, 4, 9, 15, 8, 1, 2, 7, 0, 6, 13, 11, 5, 12, 1, 9, 11, 10, 0, 8, 12, 4, 13, 3, 7, 15, 14, 5, 6, 2];
const RMD_R2 = [5, 14, 7, 0, 9, 2, 11, 4, 13, 6, 15, 8, 1, 10, 3, 12, 6, 11, 3, 7, 0, 13, 5, 10, 14, 15, 8, 12, 4, 9, 1, 2, 15, 5, 1, 3, 7, 14, 6, 9, 11, 8, 12, 2, 10, 0, 4, 13, 8, 6, 4, 1, 3, 11, 15, 0, 5, 12, 2, 13, 9, 7, 10, 14];
const RMD_S1 = [11, 14, 15, 12, 5, 8, 7, 9, 11, 13, 14, 15, 6, 7, 9, 8, 7, 6, 8, 13, 11, 9, 7, 15, 7, 12, 15, 9, 11, 7, 13, 12, 11, 13, 6, 7, 14, 9, 13, 15, 14, 8, 13, 6, 5, 12, 7, 5, 11, 12, 14, 15, 14, 15, 9, 8, 9, 14, 5, 6, 8, 6, 5, 12];
const RMD_S2 = [8, 9, 9, 11, 13, 15, 15, 5, 7, 7, 8, 11, 14, 14, 12, 6, 9, 13, 15, 7, 12, 8, 9, 11, 7, 7, 12, 7, 6, 15, 13, 11, 9, 7, 15, 11, 8, 6, 6, 14, 12, 13, 5, 14, 13, 13, 7, 5, 15, 5, 8, 11, 14, 14, 6, 14, 6, 9, 12, 9, 12, 5, 15, 8];

function rmdF(j: number, x: number, y: number, z: number): number {
  if (j < 16) return x ^ y ^ z;
  if (j < 32) return (x & y) | (~x & z);
  if (j < 48) return (x | ~y) ^ z;
  return (x & z) | (y & ~z);
}

export function computeRipemd128Hex(bytes: Uint8Array): string {
  const bitLen = bytes.length * 8;
  const padLen = ((56 - ((bytes.length + 1) % 64)) + 64) % 64;
  const padded = new Uint8Array(bytes.length + 1 + padLen + 8);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, bitLen >>> 0, true);
  dv.setUint32(padded.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476;
  const K1 = [0x00000000, 0x5a827999, 0x6ed9eba1, 0x8f1bbcdc];
  const K2 = [0x50a28be6, 0x5c4dd124, 0x6d703ef3, 0x00000000];

  for (let off = 0; off < padded.length; off += 64) {
    const X = new Uint32Array(16);
    for (let j = 0; j < 16; j++) X[j] = dv.getUint32(off + j * 4, true);

    let al = h0, bl = h1, cl = h2, dl = h3;
    let ar = h0, br = h1, cr = h2, dr = h3;

    for (let j = 0; j < 64; j++) {
      const rnd = j >> 4;
      const tl = rotl((al + rmdF(j, bl, cl, dl) + X[RMD_R1[j]!]! + K1[rnd]!) >>> 0, RMD_S1[j]!);
      al = dl; dl = cl; cl = bl; bl = tl;

      const tr = rotl((ar + rmdF(63 - j, br, cr, dr) + X[RMD_R2[j]!]! + K2[rnd]!) >>> 0, RMD_S2[j]!);
      ar = dr; dr = cr; cr = br; br = tr;
    }

    const t = (h1 + cl + dr) >>> 0;
    h1 = (h2 + dl + ar) >>> 0;
    h2 = (h3 + al + br) >>> 0;
    h3 = (h0 + bl + cr) >>> 0;
    h0 = t;
  }

  const out = new Uint8Array(16);
  const odv = new DataView(out.buffer);
  odv.setUint32(0, h0, true);
  odv.setUint32(4, h1, true);
  odv.setUint32(8, h2, true);
  odv.setUint32(12, h3, true);
  return Array.from(out, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function computeDigest(algorithm: DigestAlgorithm, bytes: Uint8Array): Promise<string> {
  switch (algorithm) {
    case 'CRC32':
      return computeCrc32Hex(bytes);
    case 'MD5':
      return computeMd5Hex(bytes);
    case 'SHA-1':
      return computeSha1Hex(bytes);
    case 'RIPEMD-128':
      return computeRipemd128Hex(bytes);
    case 'GOST-34.11-94':
      return computeGost94CryptoProHex(bytes);
  }
}

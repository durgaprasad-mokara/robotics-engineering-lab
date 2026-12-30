/**
 * GOST R 34.11-94 (256-bit) using the standard CryptoPro S-box (RFC 4357 id-GostR3411-94-CryptoProParamSet).
 * Pure-TypeScript browser-local implementation.
 */

const SBOX: number[][] = [
  [10, 4, 5, 6, 8, 1, 3, 7, 13, 12, 14, 0, 9, 2, 11, 15],
  [5, 15, 4, 0, 2, 13, 11, 9, 1, 7, 6, 3, 12, 14, 10, 8],
  [7, 15, 12, 14, 9, 4, 1, 0, 3, 11, 5, 2, 6, 10, 8, 13],
  [4, 10, 7, 12, 0, 15, 2, 8, 14, 1, 6, 5, 13, 11, 9, 3],
  [7, 6, 4, 11, 9, 12, 2, 10, 1, 8, 0, 14, 15, 13, 3, 5],
  [7, 6, 2, 4, 13, 9, 15, 0, 10, 1, 5, 11, 8, 14, 12, 3],
  [13, 14, 4, 1, 7, 0, 5, 10, 3, 12, 8, 15, 6, 2, 9, 11],
  [1, 3, 10, 9, 5, 11, 4, 15, 8, 6, 7, 14, 13, 0, 2, 12],
];

function gostBlockEncrypt(block: Uint8Array, key: Uint8Array): Uint8Array {
  let n1 = (block[0]! | (block[1]! << 8) | (block[2]! << 16) | (block[3]! << 24)) >>> 0;
  let n2 = (block[4]! | (block[5]! << 8) | (block[6]! << 16) | (block[7]! << 24)) >>> 0;
  const k = new Uint32Array(8);
  for (let i = 0; i < 8; i++) {
    k[i] = (key[i * 4]! | (key[i * 4 + 1]! << 8) | (key[i * 4 + 2]! << 16) | (key[i * 4 + 3]! << 24)) >>> 0;
  }

  for (let round = 0; round < 32; round++) {
    const ki = round < 24 ? k[round % 8]! : k[7 - (round % 8)]!;
    const s = (n1 + ki) >>> 0;
    let sub = 0;
    for (let i = 0; i < 8; i++) {
      const nib = (s >>> (i * 4)) & 0x0f;
      sub |= SBOX[i]![nib]! << (i * 4);
    }
    const rot = ((sub << 11) | (sub >>> 21)) >>> 0;
    const next = (rot ^ n2) >>> 0;
    n2 = n1;
    n1 = next;
  }

  const out = new Uint8Array(8);
  // Final swap (n2, n1)
  out[0] = n2 & 0xff; out[1] = (n2 >>> 8) & 0xff; out[2] = (n2 >>> 16) & 0xff; out[3] = (n2 >>> 24) & 0xff;
  out[4] = n1 & 0xff; out[5] = (n1 >>> 8) & 0xff; out[6] = (n1 >>> 16) & 0xff; out[7] = (n1 >>> 24) & 0xff;
  return out;
}

function xor32(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) out[i] = a[i]! ^ b[i]!;
  return out;
}

function addMod256(a: Uint8Array, b: Uint8Array): void {
  let carry = 0;
  for (let i = 0; i < 32; i++) {
    const s = a[i]! + b[i]! + carry;
    a[i] = s & 0xff;
    carry = s >>> 8;
  }
}

function transformA(x: Uint8Array): Uint8Array {
  const out = new Uint8Array(32);
  out.set(x.subarray(8, 32), 0);
  for (let i = 0; i < 8; i++) out[24 + i] = x[i]! ^ x[8 + i]!;
  return out;
}

function transformP(x: Uint8Array): Uint8Array {
  const out = new Uint8Array(32);
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 8; k++) {
      out[i + 4 * k] = x[8 * i + k]!;
    }
  }
  return out;
}

function psi(x: Uint8Array): Uint8Array {
  const y = new Uint8Array(32);
  y.set(x.subarray(2, 32), 0);
  const w = (i: number) => x[i * 2]! | (x[i * 2 + 1]! << 8);
  const v = w(0) ^ w(1) ^ w(2) ^ w(3) ^ w(12) ^ w(15);
  y[30] = v & 0xff;
  y[31] = (v >>> 8) & 0xff;
  return y;
}

function psiN(x: Uint8Array, n: number): Uint8Array {
  let cur: Uint8Array = new Uint8Array(x);
  for (let i = 0; i < n; i++) cur = psi(cur);
  return cur;
}

const C3 = new Uint8Array([
  0x00, 0xff, 0x00, 0xff, 0x00, 0xff, 0x00, 0xff,
  0xff, 0x00, 0xff, 0x00, 0xff, 0x00, 0xff, 0x00,
  0x00, 0xff, 0xff, 0x00, 0xff, 0x00, 0x00, 0xff,
  0xff, 0x00, 0x00, 0x00, 0xff, 0xff, 0x00, 0xff,
]);

function stepHash(H: Uint8Array, M: Uint8Array): Uint8Array {
  let U: Uint8Array = new Uint8Array(H);
  let V: Uint8Array = new Uint8Array(M);
  const keys: Uint8Array[] = [];

  for (let i = 0; i < 4; i++) {
    keys.push(transformP(xor32(U, V)));
    U = transformA(U);
    if (i === 1) U = xor32(U, C3);
    V = transformA(transformA(V));
  }

  const S = new Uint8Array(32);
  for (let i = 0; i < 4; i++) {
    S.set(gostBlockEncrypt(H.subarray(i * 8, i * 8 + 8), keys[i]!), i * 8);
  }

  let res = psiN(S, 12);
  res = xor32(res, M);
  res = psi(res);
  res = xor32(res, H);
  return psiN(res, 61);
}

export function computeGost94CryptoProHex(bytes: Uint8Array): string {
  let H = new Uint8Array(32);
  const L = new Uint8Array(32);
  const S = new Uint8Array(32);

  let off = 0;
  while (off + 32 <= bytes.length) {
    const block = bytes.subarray(off, off + 32);
    H = new Uint8Array(stepHash(H, block));
    addMod256(S, block);
    off += 32;
  }

  if (off < bytes.length) {
    const last = new Uint8Array(32);
    last.set(bytes.subarray(off));
    H = new Uint8Array(stepHash(H, last));
    addMod256(S, last);
  }

  let bitLen = bytes.length * 8;
  for (let i = 0; i < 8 && bitLen > 0; i++) {
    L[i] = bitLen & 0xff;
    bitLen = Math.floor(bitLen / 256);
  }

  H = new Uint8Array(stepHash(H, L));
  H = new Uint8Array(stepHash(H, S));

  return Array.from(H, (b) => b.toString(16).padStart(2, '0')).join('');
}

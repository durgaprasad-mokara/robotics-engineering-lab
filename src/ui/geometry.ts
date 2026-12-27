import * as THREE from 'three';
import { PART } from '@/engine/parts';
import type { Inst, PartDef, PinDef } from '@/engine/types';

/** 1 scene unit = 10 mm. */
export const MM = 0.1;
/** Height of the top of the board or body above the bench, mm. */
export const topOf = (d: PartDef) => (['board', 'module', 'ultrasonic', 'oled', 'relay'].includes(d.body) ? 4.6 : d.body === 'led' ? 2 : d.body === 'resistor' ? 3 : d.body === 'antenna' ? 5 : Math.min(d.dims[2], 40));

export function pinLocal(d: PartDef, pin: PinDef): [number, number, number] {
  const [w, dp] = d.dims, row = d.pins.filter((p) => p.row === pin.row), i = row.indexOf(pin), n = row.length;
  const side = pin.row === 'L' || pin.row === 'R', len = side ? dp : w;
  const pitch = d.body === 'psu' || d.body === 'meter' ? 12 : d.body === 'battery' ? 9 : n < 2 ? 0 : Math.max(2.54, Math.min(5.08, (len - 4) / (n - 1)));
  const along = (i - (n - 1) / 2) * pitch, out = d.body === 'led' ? 1.4 : d.body === 'resistor' ? -4 : d.body === 'loadcell' || d.body === 'psu' || d.body === 'meter' || d.body === 'servo' || d.body === 'battery' || d.body === 'dht' || d.body === 'pot' || d.body === 'button' ? -3 : 1.6;
  const y = topOf(d) + (['board', 'module', 'ultrasonic', 'oled', 'relay'].includes(d.body) ? 1.6 : 0);
  const low = out < 0 ? 2 : y;
  if (pin.row === 'L') return [-w / 2 + out, low, along];
  if (pin.row === 'R') return [w / 2 - out, low, along];
  return [along, low, pin.row === 'F' ? dp / 2 - out : -dp / 2 + out];
}
export function pinWorld(inst: Inst, pinId: string): THREE.Vector3 | null {
  const d = PART[inst.partId], pin = d?.pins.find((p) => p.id === pinId);
  if (!d || !pin) return null;
  const [x, y, z] = pinLocal(d, pin), a = (inst.rot * Math.PI) / 180;
  return new THREE.Vector3((inst.x + x * Math.cos(a) + z * Math.sin(a)) * MM, y * MM, (inst.z - x * Math.sin(a) + z * Math.cos(a)) * MM);
}
const PAL = ['#5aa9ff', '#f2c14e', '#6fd08c', '#c48bff', '#4fd1c5', '#ff9ecb', '#a9c6ff', '#e6e29a'];
export function wireColor(kinds: PinDef[], id: string): string {
  if (kinds.some((k) => k.kind === 'gnd' || k.id === '-')) return '#7b8797';
  if (kinds.some((k) => k.id === '3V3')) return '#ff9a5c';
  if (kinds.some((k) => k.kind === 'power_in' || k.kind === 'power_out')) return '#ff5647';
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PAL[h % PAL.length]!;
}

'use client';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { PartDef } from '@/engine/types';
import { MM, pinLocal, topOf } from './geometry';

/** Procedural, illustrative geometry. Not manufacturer CAD: the UI labels it that way. */
type V3 = [number, number, number];
const Box = ({ p, s, c, m = 0.1, r = 0.7, e, ei = 1 }: { p: V3; s: V3; c: string; m?: number; r?: number; e?: string; ei?: number }) => (
  <mesh position={p.map((x) => x * MM) as V3} castShadow receiveShadow><boxGeometry args={s.map((x) => x * MM) as V3} /><meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e ?? '#000'} emissiveIntensity={e ? ei : 0} /></mesh>
);
const Cyl = ({ p, r, h, c, m = 0.1, rot, e, ei = 1, o = 1, ro = 0.5 }: { p: V3; r: number; h: number; c: string; m?: number; rot?: V3; e?: string; ei?: number; o?: number; ro?: number }) => (
  <mesh position={p.map((x) => x * MM) as V3} rotation={rot} castShadow><cylinderGeometry args={[r * MM, r * MM, h * MM, 28]} /><meshStandardMaterial color={c} metalness={m} roughness={ro} emissive={e ?? '#000'} emissiveIntensity={e ? ei : 0} transparent={o < 1} opacity={o} /></mesh>
);
const SIL = '#c9d0d8', BLK = '#14171c', X90: V3 = [Math.PI / 2, 0, 0], Z90: V3 = [0, 0, Math.PI / 2];

function Oled({ lines, w, y }: { lines: string[]; w: number; y: number }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d')!; g.fillStyle = '#02060b'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#9fe3ff'; g.font = '600 19px "IBM Plex Mono", monospace';
    lines.slice(0, 6).forEach((l, i) => g.fillText(l, 8, 24 + i * 20));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [lines]);
  useEffect(() => () => tex.dispose(), [tex]);
  return <mesh position={[0, y * MM, -0.1]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[(w - 4) * MM, (w / 2) * MM]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}

export interface ModelState { led?: number; on?: boolean; angle?: number; lines?: string[]; board?: boolean; powered?: boolean }
export function PartModel({ d, st = {} }: { d: PartDef; st?: ModelState }) {
  const [w, dp, h] = d.dims, t = topOf(d);
  const pcb = <Box p={[0, t - 0.8, 0]} s={[w, 1.6, dp]} c={d.color} r={0.55} />;
  switch (d.body) {
    case 'board': return d.id === 'esp32-devkit-v1' ? <>{pcb}
      <Box p={[0, t + 0.3, -13]} s={[18, 0.8, 25]} c="#10151c" /><Box p={[0, t + 2, -9.6]} s={[15.6, 2.8, 17.4]} c={SIL} m={0.85} r={0.32} />
      {[0, 1, 2, 3].map((i) => <Box key={i} p={[-6 + i * 4, t + 0.8, -22.5]} s={[1.2, 0.2, 4]} c="#c9a24b" m={0.8} r={0.4} />)}
      <Box p={[0, t + 1.6, 23.4]} s={[8, 3, 6]} c={SIL} m={0.8} r={0.35} /><Box p={[0, t + 0.6, 11]} s={[5, 1.2, 5]} c={BLK} /><Box p={[-5.5, t + 0.8, 15.5]} s={[4, 1.6, 6]} c={BLK} />
      <Box p={[-8, t + 0.9, 22]} s={[3.6, 1.8, 3.6]} c={SIL} m={0.5} /><Box p={[8, t + 0.9, 22]} s={[3.6, 1.8, 3.6]} c={SIL} m={0.5} />
      <Box p={[-6, t + 0.4, 6]} s={[1.6, 0.8, 0.9]} c="#ffb4a8" e="#ff3b2d" ei={st.powered ? 1.8 : 0} /><Box p={[6, t + 0.4, 6]} s={[1.6, 0.8, 0.9]} c="#a8c8ff" e="#2f7dff" ei={st.board ? 3 : 0} /></>
      : <>{pcb}<Box p={[-2, t + 2.4, 2]} s={[10, 4.8, 9]} c={BLK} /><Cyl p={[5, t + 5, -12]} r={4} h={10} c="#2c3340" m={0.4} /><Cyl p={[5, t + 5, 13]} r={4} h={10} c="#2c3340" m={0.4} /><Cyl p={[-4, t + 3, -9]} r={5.5} h={6} c="#22272f" /><Box p={[-6, t + 4, 13]} s={[4.5, 8, 9]} c="#2b6fd0" /></>;
    case 'module': return <>{pcb}{d.id === 'rfm95w' ? <Box p={[0, t + 1.1, 1]} s={[12, 2.2, 10]} c={SIL} m={0.85} r={0.3} /> : d.id === 'hlk-ld2410c' ? <><Box p={[0, t + 0.6, 1]} s={[5, 1.2, 5]} c={BLK} />{[-5, 0, 5].map((x) => <Box key={x} p={[x, t + 0.15, -5]} s={[3, 0.3, 3]} c="#c9a24b" m={0.8} r={0.4} />)}</> : <><Box p={[0, t + 0.7, 0]} s={[Math.min(5, w * 0.35), 1.4, Math.min(5, dp * 0.35)]} c={d.id === 'bme280' ? SIL : BLK} m={d.id === 'bme280' ? 0.8 : 0.1} /><Box p={[-w / 4, t + 0.5, -dp / 5]} s={[1.6, 0.8, 0.8]} c="#c8b48e" /><Box p={[w / 4, t + 0.5, -dp / 5]} s={[1.6, 0.8, 0.8]} c="#c8b48e" />{st.powered && <Box p={[-w / 3, t + 0.5, dp / 8]} s={[1.4, 0.7, 0.8]} c="#ffb4a8" e="#ff3b2d" ei={1.6} />}</>}</>;
    case 'ultrasonic': return <>{pcb}{[-13, 13].map((x) => <group key={x}><Cyl p={[x, t + 6, -1]} r={8} h={12} c={SIL} m={0.8} ro={0.35} /><Cyl p={[x, t + 12.1, -1]} r={6.6} h={0.4} c="#3a424d" m={0.3} /></group>)}<Cyl p={[0, t + 1.6, -5]} r={2} h={6} c={SIL} m={0.8} rot={Z90} /></>;
    case 'oled': return <>{pcb}<Box p={[0, t + 0.8, -1]} s={[w - 1, 1.6, w * 0.6]} c="#05080c" r={0.25} /><Oled lines={st.lines ?? []} w={w} y={t + 1.75} /></>;
    case 'relay': return <>{pcb}<Box p={[2, t + 7.5, -4]} s={[15, 15, 19]} c="#1c6dd0" r={0.4} /><Box p={[0, t + 4.5, -20]} s={[16, 9, 8]} c="#2b8f5a" /><Box p={[-9, t + 0.6, 14]} s={[1.8, 1, 1]} c="#a8ffb8" e="#26e05a" ei={st.on ? 3 : 0} /></>;
    case 'led': { const b = Math.min(1, (st.led ?? 0) / 0.01); return <><Cyl p={[0, 5.4, 0]} r={2.5} h={5} c={d.color} o={0.88} e={d.color} ei={b * 3.2} /><mesh position={[0, 0.79, 0]}><sphereGeometry args={[0.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={d.color} transparent opacity={0.88} emissive={d.color} emissiveIntensity={b * 3.2} /></mesh><Cyl p={[0, 2.8, 0]} r={2.9} h={0.8} c={d.color} />{b > 0.02 && <pointLight position={[0, 1.3, 0]} color={d.color} intensity={b * 5} distance={5} />}</>; }
    case 'resistor': return <><Cyl p={[0, 3, 0]} r={1.25} h={6.5} c={d.color} rot={Z90} />{['#c0392b', '#2b2b2b', '#8a5a2b', '#c9a24b'].map((c, i) => <Cyl key={i} p={[-2 + i * 1.3, 3, 0]} r={1.32} h={0.55} c={c} rot={Z90} />)}<Cyl p={[0, 3, 0]} r={0.3} h={15} c={SIL} m={0.8} rot={Z90} /></>;
    case 'button': return <><Box p={[0, 2, 0]} s={[6, 4, 6]} c={d.color} /><Box p={[0, 4.1, 0]} s={[5.6, 0.3, 5.6]} c={SIL} m={0.7} /><Cyl p={[0, st.on ? 4.4 : 5, 0]} r={1.75} h={1.6} c="#d9dde2" /></>;
    case 'battery': return <><Cyl p={[0, w / 2, 0]} r={w / 2} h={dp - 4} c={d.color} rot={X90} /><Cyl p={[0, w / 2, -dp / 2 + 1]} r={3.4} h={2} c={SIL} m={0.8} rot={X90} /></>;
    case 'psu': return <><Box p={[0, h / 2, 0]} s={[w, h, dp]} c={d.color} r={0.6} /><Box p={[0, h + 0.2, 0]} s={[w * 0.7, 0.4, dp * 0.4]} c="#dfe4ea" /><Box p={[0, 5, dp / 2 + 1.5]} s={[w * 0.6, 8, 4]} c="#20262e" /><Box p={[-w / 3, h + 0.3, -dp / 3]} s={[2.4, 0.5, 2.4]} c="#a8ffb8" e="#26e05a" ei={1.8} /></>;
    case 'meter': return <><Box p={[0, h / 2, 0]} s={[w, h, dp]} c={d.color} r={0.6} /><Box p={[0, h + 0.4, -8]} s={[w * 0.74, 0.8, 17]} c="#0d2018" /><Box p={[0, 5, dp / 2 + 1.5]} s={[w * 0.8, 8, 4]} c="#2b8f5a" /></>;
    case 'servo': return <><Box p={[0, h / 2, 0]} s={[w, h, dp]} c={d.color} r={0.45} /><Box p={[0, h * 0.7, 0]} s={[w + 9, 2.4, dp]} c={d.color} r={0.45} /><Cyl p={[-5, h + 2, 0]} r={5.6} h={4} c={d.color} /><group position={[-0.5, (h + 5) * MM, 0]} rotation={[0, ((st.angle ?? 90) * Math.PI) / 180, 0]}><Box p={[6, 0, 0]} s={[19, 1.6, 4]} c="#f4f6f8" /><Cyl p={[0, 0, 0]} r={3.2} h={2.4} c="#f4f6f8" /></group></>;
    case 'antenna': return <><Cyl p={[0, 4, 0]} r={3.6} h={8} c="#b08d3c" m={0.8} /><Cyl p={[0, 8 + (h - 8) / 2, 0]} r={3} h={h - 8} c={d.color} ro={0.6} /></>;
    case 'loadcell': return <><Box p={[0, h / 2 + 2, 0]} s={[w, h, dp]} c={d.color} m={0.75} r={0.35} /><Cyl p={[-5, h / 2 + 2, 0]} r={4} h={dp + 0.4} c="#20262e" rot={X90} /><Cyl p={[5, h / 2 + 2, 0]} r={4} h={dp + 0.4} c="#20262e" rot={X90} /><Box p={[0, h + 2.2, 0]} s={[22, 0.6, 9]} c="#f3f3ee" /></>;
    case 'pot': return <><Cyl p={[0, h / 2, 0]} r={w / 2} h={h} c={d.color} /><Cyl p={[0, h + 5, 0]} r={3} h={10} c={SIL} m={0.7} /></>;
    case 'dht': return <><Box p={[0, h / 2 + 1, -1]} s={[w, h, dp - 2]} c={d.color} r={0.8} />{[-4, 0, 4].map((x) => [-6, -2, 2].map((z) => <Box key={`${x}${z}`} p={[x, h + 1.05, z]} s={[2.6, 0.2, 2.4]} c="#7d8894" />))}</>;
  }
}
export function Pins({ d, active, hot, onPick, onHover }: { d: PartDef; active: (id: string) => boolean; hot: string | null; onPick?: (id: string) => void; onHover?: (id: string | null) => void }) {
  return <>{d.pins.map((p) => {
    const [x, y, z] = pinLocal(d, p), on = active(p.id), h = hot === p.id;
    return <group key={p.id} position={[x * MM, y * MM, z * MM]}>
      <mesh><boxGeometry args={[0.11, 0.42, 0.11]} /><meshStandardMaterial color={on ? '#ff7a3d' : '#d8b45a'} metalness={0.75} roughness={0.35} emissive={on || h ? '#ff7a3d' : '#000'} emissiveIntensity={on ? 1.4 : h ? 0.9 : 0} /></mesh>
      {onPick && <mesh visible={false} onClick={(e) => { if (e.delta > 4) return; e.stopPropagation(); onPick(p.id); }} onPointerDown={(e) => e.stopPropagation()} onPointerOver={(e) => { e.stopPropagation(); onHover?.(p.id); document.body.style.cursor = 'crosshair'; }} onPointerOut={() => { onHover?.(null); document.body.style.cursor = ''; }}><boxGeometry args={[0.25, 0.6, 0.25]} /></mesh>}
    </group>;
  })}</>;
}

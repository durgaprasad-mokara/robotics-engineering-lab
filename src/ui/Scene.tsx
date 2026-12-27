'use client';
import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { labels } from '@/engine/nets';
import { PART, pinOf } from '@/engine/parts';
import type { Inst, PartDef, Wire } from '@/engine/types';
import { useApp } from '@/state/store';
import { MM, pinLocal, pinWorld, wireColor } from './geometry';
import { PartModel, Pins, type ModelState } from './PartModel';

/** A text label that follows a 3D point. Plain DOM, removed cleanly with its part. */
function Label({ at, cls, text }: { at: [number, number, number]; cls: string; text: string }) {
  const g = useRef<THREE.Group>(null), el = useRef<HTMLSpanElement | null>(null), v = useMemo(() => new THREE.Vector3(), []);
  const gl = useThree((s) => s.gl), invalidate = useThree((s) => s.invalidate);
  useEffect(() => { const e = document.createElement('span'); e.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;visibility:hidden'; gl.domElement.parentElement?.appendChild(e); el.current = e; invalidate(); return () => { e.remove(); el.current = null; }; }, [gl, invalidate]);
  useEffect(() => { if (el.current) { el.current.className = cls; el.current.textContent = text; invalidate(); } }, [cls, text, invalidate]);
  useFrame(({ camera, size }) => { const e = el.current; if (!e || !g.current) return; g.current.getWorldPosition(v).project(camera); e.style.visibility = v.z < 1 ? 'visible' : 'hidden'; e.style.transform = `translate(${((v.x + 1) / 2) * size.width}px,${((1 - v.y) / 2) * size.height}px) translate(-50%,-50%)`; });
  return <group ref={g} position={at} />;
}
const PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

const WireMesh = memo(function WireMesh({ w, parts, sel }: { w: Wire; parts: Inst[]; sel: boolean }) {
  const a = parts.find((p) => p.uid === w.a.uid), b = parts.find((p) => p.uid === w.b.uid);
  const dep = `${a?.x},${a?.z},${a?.rot},${b?.x},${b?.z},${b?.rot},${w.a.pin},${w.b.pin}`;
  const geo = useMemo(() => {
    const p = a && pinWorld(a, w.a.pin), q = b && pinWorld(b, w.b.pin);
    if (!p || !q) return null;
    p.y += 0.2; q.y += 0.2;
    const lift = 0.7 + p.distanceTo(q) * 0.13, c = (v: THREE.Vector3, o: THREE.Vector3, k: number) => v.clone().lerp(o, k).setY(Math.max(v.y, o.y) + lift);
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p, p.clone().setY(p.y + lift * 0.45), c(p, q, 0.28), c(p, q, 0.72), q.clone().setY(q.y + lift * 0.45), q]), 34, 0.05, 7);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep]);
  useEffect(() => () => geo?.dispose(), [geo]);
  if (!geo || !a || !b) return null;
  const col = wireColor([pinOf(a.partId, w.a.pin)!, pinOf(b.partId, w.b.pin)!], w.id);
  return <mesh geometry={geo} castShadow onClick={(e) => { if (e.delta > 4) return; e.stopPropagation(); useApp.getState().set({ selWire: w.id, sel: [], from: null }); }}><meshStandardMaterial color={sel ? '#ffffff' : col} roughness={0.5} emissive={col} emissiveIntensity={sel ? 0.9 : 0.12} /></mesh>;
});

const tag = (d: PartDef, id: string) => { const p = d.pins.find((x) => x.id === id)!; return p.gpio !== undefined ? `${p.label.split(' ')[0]} · GPIO${p.gpio}` : p.label; };

function Part({ inst, name, sel, st, bad }: { inst: Inst; name: string; sel: boolean; st: ModelState; bad: boolean }) {
  const d = PART[inst.partId]!;
  const [hot, setHot] = useState<string | null>(null);
  const from = useApp((s) => (s.from?.uid === inst.uid ? s.from.pin : null));
  const controls = useThree((s) => s.controls) as { enabled: boolean } | null;
  const drag = useRef<{ x: number; z: number; start: Map<string, [number, number]>; bench: ReturnType<typeof useApp.getState>['bench']; moved: boolean } | null>(null);
  const hit = (e: ThreeEvent<PointerEvent>) => e.ray.intersectPlane(PLANE, new THREE.Vector3());
  const down = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const s = useApp.getState(), p = hit(e);
    const next = e.nativeEvent.shiftKey ? (s.sel.includes(inst.uid) ? s.sel.filter((u) => u !== inst.uid) : [...s.sel, inst.uid]) : s.sel.includes(inst.uid) ? s.sel : [inst.uid];
    s.set({ sel: next, selWire: null, partId: inst.partId });
    if (!p) return;
    drag.current = { x: p.x, z: p.z, start: new Map(s.bench.parts.filter((q) => next.includes(q.uid)).map((q) => [q.uid, [q.x, q.z]])), bench: s.bench, moved: false };
    if (controls) controls.enabled = false;
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const move = (e: ThreeEvent<PointerEvent>) => {
    const g = drag.current, p = g && hit(e);
    if (!g || !p) return;
    e.stopPropagation();
    const dx = (p.x - g.x) / MM, dz = (p.z - g.z) / MM;
    if (!g.moved && Math.hypot(dx, dz) < 2) return;
    g.moved = true;
    const q = (n: number) => Math.max(-300, Math.min(300, Math.round(n / 2) * 2));
    useApp.getState().preview({ ...g.bench, parts: g.bench.parts.map((x) => { const o = g.start.get(x.uid); return o ? { ...x, x: q(o[0] + dx), z: q(o[1] + dz) } : x; }) });
  };
  const up = (e: ThreeEvent<PointerEvent>) => {
    const g = drag.current;
    drag.current = null;
    if (controls) controls.enabled = true;
    try { (e.target as Element).releasePointerCapture(e.pointerId); } catch { /* already released */ }
    if (g?.moved) { const s = useApp.getState(), b = s.bench; s.preview(g.bench); s.commit(b); }
  };
  const show = sel ? d.pins.map((p) => p.id) : [hot, from].filter((x): x is string => !!x);
  return <group position={[inst.x * MM, 0, inst.z * MM]} rotation={[0, (inst.rot * Math.PI) / 180, 0]}>
    <group onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><PartModel d={d} st={st} /></group>
    <Pins d={d} active={(id) => from === id} hot={hot} onPick={(id) => useApp.getState().pin({ uid: inst.uid, pin: id })} onHover={setHot} />
    {(sel || bad) && <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[(d.dims[0] + 7) * MM, (d.dims[1] + 7) * MM]} /><meshBasicMaterial color={bad ? '#ff4d4d' : '#ff7a3d'} transparent opacity={0.34} depthWrite={false} /></mesh>}
    {show.map((id) => { const p = d.pins.find((x) => x.id === id)!, [x, y, z] = pinLocal(d, p); const o = p.row === 'L' ? [-0.25, 0] : p.row === 'R' ? [0.25, 0] : [0, p.row === 'F' ? 0.3 : -0.3];
      return <Label key={id} at={[x * MM + o[0]!, y * MM + 0.1, z * MM + o[1]!]} cls={`pl ${from === id ? 'on' : ''} ${p.row === 'L' ? 'l' : p.row === 'R' ? 'r' : 'v'}`} text={sel && hot !== id ? p.label : tag(d, id)} />; })}
    {!sel && <Label at={[0, 0.1, (d.dims[1] / 2 + 5) * MM]} cls="nm" text={name} />}
  </group>;
}

function Rig({ view, n }: { view: { k: string; t: number }; n: number }) {
  const { camera, controls, size, invalidate } = useThree();
  useEffect(() => {
    const b = useApp.getState().bench.parts, box = new THREE.Box3();
    for (const p of b) { const r = Math.max(...PART[p.partId]!.dims.slice(0, 2)) / 2 + 6; box.expandByPoint(new THREE.Vector3((p.x - r) * MM, 0, (p.z - r) * MM)); box.expandByPoint(new THREE.Vector3((p.x + r) * MM, 1, (p.z + r) * MM)); }
    if (!b.length) box.set(new THREE.Vector3(-6, 0, -5), new THREE.Vector3(6, 1, 5));
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), f = Math.tan((38 * Math.PI) / 360);
    const dist = Math.max(s.x / (2 * f * (size.width / size.height)), (s.z * (view.k === 'top' ? 1 : 0.8)) / (2 * f)) * 1.12 + 2;
    const dir =
      view.k === 'top' ? new THREE.Vector3(0, 1, 0.001)
      : view.k === 'front' ? new THREE.Vector3(0, 0.25, 1)
      : view.k === 'side' ? new THREE.Vector3(1, 0.25, 0)
      : new THREE.Vector3(-0.22, 0.86, 0.72);
    camera.position.copy(c).add(dir.normalize().multiplyScalar(dist));
    const o = controls as unknown as { target: THREE.Vector3; update(): void } | null;
    if (o) { o.target.copy(c); o.update(); } else camera.lookAt(c);
    invalidate();
    // Re-frame only when asked or when another project opens, not on every edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, controls, size.width > 0 && Math.round((size.width / size.height) * 4)]);
  void n;
  return null;
}

export default function Scene({ view }: { view: { k: string; t: number } }) {
  const bench = useApp((s) => s.bench), sel = useApp((s) => s.sel), selWire = useApp((s) => s.selWire), live = useApp((s) => s.live), check = useApp((s) => s.check), status = useApp((s) => s.status), press = useApp((s) => s.env.button);
  const lb = useMemo(() => labels(bench), [bench]);
  const bad = useMemo(() => new Set(check.findings.filter((f) => f.severity === 'danger').flatMap((f) => f.uids)), [check]);
  const on = status !== 'off';
  return <Canvas shadows="percentage" frameloop="demand" dpr={[1, 2]} camera={{ fov: 38, near: 0.1, far: 300, position: [-4, 16, 14] }} gl={{ antialias: true, preserveDrawingBuffer: true }} onPointerMissed={() => useApp.getState().set({ sel: [], selWire: null, from: null })} aria-label="3D bench">
    <color attach="background" args={['#0e1624']} />
    <hemisphereLight args={['#dbe8ff', '#1b2433', 1.5]} />
    <directionalLight position={[-8, 18, 6]} intensity={2.5} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={22} shadow-camera-bottom={-22} shadow-bias={-0.0004} />
    <directionalLight position={[10, 8, -10]} intensity={0.7} color="#8fbfff" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><planeGeometry args={[120, 120]} /><meshStandardMaterial color="#162133" roughness={0.95} /></mesh>
    <gridHelper args={[120, 120, '#2c3e58', '#1d2a3f']} />
    {bench.wires.map((w) => <WireMesh key={w.id} w={w} parts={bench.parts} sel={selWire === w.id} />)}
    {bench.parts.map((p) => <Part key={p.uid} inst={p} name={lb[p.uid]!} sel={sel.includes(p.uid)} bad={bad.has(p.uid)} st={{ led: live.leds[p.uid], on: p.partId === 'button' ? press : live.relays[p.uid], angle: live.servo[p.uid], lines: live.oled, board: live.board, powered: on && check.powered.has(p.uid) }} />)}
    <OrbitControls makeDefault maxPolarAngle={1.5} minDistance={3} maxDistance={70} dampingFactor={0.12} />
    <Rig view={view} n={bench.parts.length} />
  </Canvas>;
}

export function SoloModel({ id }: { id: string }) {
  const d = PART[id]!, r = Math.max(...d.dims) * MM;
  return <Canvas key={id} frameloop="demand" shadows="percentage" camera={{ fov: 34, position: d.pins.length > 14 ? [0, r * 1.95, r * 0.35] : [-r * 0.7, r * 1.15, r * 1.35 + 1] }} aria-label={`3D model of ${d.name}`}>
    <hemisphereLight args={['#e6efff', '#26334a', 1.7]} /><directionalLight position={[-4, 9, 5]} intensity={2.6} castShadow />
    <group position={[0, d.body === 'antenna' ? -r / 2 : -0.4, 0]}><PartModel d={d} st={{ lines: ['EngineeringVerse', 'Temp 31.0 C'], angle: 60 }} /><Pins d={d} active={() => false} hot={null} />
      {d.pins.map((p) => { const [x, y, z] = pinLocal(d, p), o = p.row === 'L' ? [-0.25, 0] : p.row === 'R' ? [0.25, 0] : [0, p.row === 'F' ? 0.3 : -0.3]; return <Label key={p.id} at={[x * MM + o[0]!, y * MM + 0.1, z * MM + o[1]!]} cls={`pl ${p.row === 'L' ? 'l' : p.row === 'R' ? 'r' : 'v'}`} text={p.label} />; })}</group>
    <OrbitControls makeDefault minDistance={r} maxDistance={r * 6 + 4} />
  </Canvas>;
}

'use client';
import { useMemo, useState } from 'react';
import { labels, refLabel } from '@/engine/nets';
import { PART, PARTS } from '@/engine/parts';
import type { Env, PinRef } from '@/engine/types';
import { ASSUMPTIONS } from '@/engine/validate';
import { useApp } from '@/state/store';
import { Num, SEV } from './bits';

export function Palette() {
  const [q, setQ] = useState('');
  const S = useApp.getState();
  const list = PARTS.filter((p) => `${p.name} ${p.mpn} ${p.summary} ${p.category}`.toLowerCase().includes(q.toLowerCase().trim()));
  const cats = [...new Set(list.map((p) => p.category))];
  return <div className="col"><div className="bar"><input id="part-search" type="search" placeholder="Search parts" aria-label="Search parts" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <div className="scr">{cats.map((c) => <section key={c} className="pal"><h3>{c}</h3>{list.filter((p) => p.category === c).map((p) => <div key={p.id} className="prow"><button className="add" onClick={() => { S.add(p.id); S.say(`${p.name} added to the bench.`); }} title={p.summary}><i style={{ background: p.color }} />{p.name}</button><button className="ib" aria-label={`Details of ${p.name}`} title="Details" onClick={() => S.go('components', p.id)}>i</button></div>)}</section>)}
      {!list.length && <p className="pad dim">No part matches “{q}”.</p>}</div></div>;
}

export function Inspector() {
  const { bench, sel, partId } = useApp();
  const S = useApp.getState(), lb = labels(bench);
  const inst = bench.parts.find((p) => p.uid === sel[0]);
  if (!inst) return <div className="pad"><p>Select a part on the bench to see its settings and pins.</p><p className="dim">Click one pin and then another to join them. Drag parts to move them. Hold Shift to select several.</p></div>;
  const d = PART[inst.partId]!;
  void partId;
  return <div className="scr pad ins"><h2>{sel.length > 1 ? `${sel.length} parts selected` : lb[inst.uid]}</h2><p>{d.summary}</p>
    <div className="qs"><button onClick={S.rotate}>Rotate</button><button onClick={S.duplicate}>Duplicate</button>{sel.length > 1 && <><button onClick={() => S.align('x')}>Align in a column</button><button onClick={() => S.align('z')}>Align in a row</button></>}<button className="dng" onClick={S.remove}>Delete</button><button onClick={() => S.go('components', d.id)}>Full details</button></div>
    {d.props?.map((p) => p.options ? (p.options.length === 2 && p.options[0] === 0 ? <label key={p.key} className="ck"><input id={`p-${p.key}`} type="checkbox" checked={!!inst.props[p.key]} onChange={(e) => S.prop(inst.uid, p.key, +e.target.checked)} />{p.label}</label>
      : <label key={p.key} className="num"><span>{p.label}</span><select id={`p-${p.key}`} value={inst.props[p.key]} onChange={(e) => S.prop(inst.uid, p.key, +e.target.value)}>{p.options.map((o) => <option key={o} value={o}>{o >= 1000 ? `${o / 1000} k` : `${o} `}{p.unit}</option>)}</select></label>)
      : <Num key={p.key} id={`p-${p.key}`} label={p.label} unit={p.unit} min={p.min} max={p.max} step={0.1} value={inst.props[p.key]!} on={(v) => { if (v >= p.min! && v <= p.max!) S.prop(inst.uid, p.key, v); }} />)}
    <h3>Pins</h3><table className="tb"><tbody>{d.pins.map((p) => { const w = bench.wires.filter((x) => (x.a.uid === inst.uid && x.a.pin === p.id) || (x.b.uid === inst.uid && x.b.pin === p.id)); return <tr key={p.id}><th>{p.label}</th><td>{w.length ? w.map((x) => refLabel(bench, x.a.uid === inst.uid && x.a.pin === p.id ? x.b : x.a)).join(', ') : <span className="dim">{p.required ? 'needs a wire' : 'free'}</span>}</td></tr>; })}</tbody></table>
    <p className={`trust ${d.trust}`}>{d.trustNote}</p></div>;
}

export function Checks() {
  const { check, bench } = useApp();
  const S = useApp.getState();
  const [why, setWhy] = useState(false);
  return <div className="scr">{!bench.parts.length ? <p className="pad dim">Add parts from the library, or open a starter project.</p> : !check.findings.length ? <p className="pad ok">No problems found. {bench.wires.length} wires checked.</p> : null}
    <ul className="fnd">{check.findings.map((f) => <li key={f.code + f.title} className={f.severity}><button onClick={() => S.set({ sel: f.uids, selWire: null })} disabled={!f.uids.length}><b>{SEV[f.severity]}</b><span><strong>{f.title}</strong><span>{f.detail}</span><em>{f.fix}</em></span></button></li>)}</ul>
    {check.supplies.length > 0 && <section className="pad"><h3>Power budget</h3>{check.supplies.map((s) => { const l = s.maxA * 1000; return <div key={s.label + s.net} className="pw"><span>{s.label}</span><span className="bar2"><i style={{ width: `${Math.min(100, (s.peak / l) * 100)}%` }} className={s.peak > l ? 'over' : ''} /><b style={{ width: `${Math.min(100, (s.typ / l) * 100)}%` }} /></span><span>{Math.round(s.typ)} mA, peak {Math.round(s.peak)} of {Math.round(l)}</span></div>; })}</section>}
    <div className="pad"><button className="lnk" onClick={() => setWhy(!why)} aria-expanded={why}>What the checker assumes</button>{why && <ul className="as">{ASSUMPTIONS.map((a) => <li key={a}>{a}</li>)}</ul>}</div></div>;
}

export function Wires() {
  const { bench, selWire } = useApp();
  const S = useApp.getState();
  const [a, setA] = useState(''), [b, setB] = useState('');
  const lb = useMemo(() => labels(bench), [bench]);
  const opts = bench.parts.map((p) => <optgroup key={p.uid} label={lb[p.uid]}>{PART[p.partId]!.pins.map((q) => <option key={q.id} value={`${p.uid}|${q.id}`}>{lb[p.uid]} {q.label}</option>)}</optgroup>);
  const ref = (s: string): PinRef => { const i = s.indexOf('|'); return { uid: s.slice(0, i), pin: s.slice(i + 1) }; };
  return <div className="col"><form className="ask wr" onSubmit={(e) => { e.preventDefault(); if (a && b) { S.connect(ref(a), ref(b)); setB(''); } }}><select id="wa" aria-label="From pin" value={a} onChange={(e) => setA(e.target.value)}><option value="">From pin</option>{opts}</select><select id="wb" aria-label="To pin" value={b} onChange={(e) => setB(e.target.value)}><option value="">To pin</option>{opts}</select><button disabled={!a || !b || a === b}>Connect</button></form>
    <div className="scr"><table className="tb wires"><tbody>{bench.wires.map((w) => <tr key={w.id} className={selWire === w.id ? 'on' : ''} onClick={() => S.set({ selWire: w.id, sel: [] })}><td>{refLabel(bench, w.a)}</td><td>{refLabel(bench, w.b)}</td><td><button aria-label={`Remove wire ${refLabel(bench, w.a)} to ${refLabel(bench, w.b)}`} onClick={(e) => { e.stopPropagation(); S.cut(w.id); }}>Remove</button></td></tr>)}</tbody></table>{!bench.wires.length && <p className="pad dim">No wires yet. Choose two pins above, or click them in 3D.</p>}</div></div>;
}

const SL: { k: keyof Env; label: string; unit: string; min: number; max: number; step: number; parts: string[] }[] = [
  { k: 'temperature', label: 'Air temperature', unit: '°C', min: -10, max: 60, step: 0.5, parts: ['dht22', 'bme280'] }, { k: 'humidity', label: 'Humidity', unit: '%', min: 0, max: 100, step: 1, parts: ['dht22', 'bme280'] }, { k: 'pressure', label: 'Air pressure', unit: 'hPa', min: 900, max: 1050, step: 1, parts: ['bme280'] },
  { k: 'distance', label: 'Distance to target', unit: 'cm', min: 1, max: 500, step: 1, parts: ['hc-sr04', 'hlk-ld2410c'] }, { k: 'load', label: 'Load on the cell', unit: 'kg', min: 0, max: 5, step: 0.05, parts: ['hx711'] }, { k: 'pot', label: 'Knob position', unit: '%', min: 0, max: 100, step: 1, parts: ['pot-10k'] },
  { k: 'tilt', label: 'Tilt (strong shaking above 45)', unit: '°', min: 0, max: 90, step: 1, parts: ['mpu6050'] }, { k: 'meterV', label: 'Mains voltage at the meter', unit: 'V', min: 180, max: 260, step: 0.1, parts: ['modbus-meter'] }, { k: 'meterA', label: 'Load current', unit: 'A', min: 0, max: 30, step: 0.05, parts: ['modbus-meter'] },
];
export function Surroundings() {
  const { env, bench } = useApp();
  const S = useApp.getState(), has = (ids: string[]) => bench.parts.some((p) => ids.includes(p.partId));
  const up = (k: keyof Env, v: number | boolean) => S.set({ env: { ...env, [k]: v } });
  const any = SL.some((s) => has(s.parts)) || has(['hlk-ld2410c', 'button']);
  return <div className="scr pad env">{!any && <p className="dim">Sensors on the bench get sliders here, so you can change what they measure.</p>}
    {has(['hlk-ld2410c']) && <label className="ck"><input id="e-presence" type="checkbox" checked={env.presence} onChange={(e) => up('presence', e.target.checked)} />A person is in the room</label>}
    {has(['button']) && <button className={env.button ? 'pri' : ''} onPointerDown={() => up('button', true)} onPointerUp={() => up('button', false)} onPointerLeave={() => env.button && up('button', false)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') up('button', true); }} onKeyUp={() => up('button', false)}>Hold to press the button</button>}
    {SL.filter((s) => has(s.parts)).map((s) => <label key={s.k} className="sl" htmlFor={`e-${s.k}`}><span>{s.label}<b>{String(env[s.k])} {s.unit}</b></span><input id={`e-${s.k}`} type="range" min={s.min} max={s.max} step={s.step} value={env[s.k] as number} onChange={(e) => up(s.k, +e.target.value)} /></label>)}
    {any && <p className="dim">Invented surroundings for practice, not measurements.</p>}</div>;
}

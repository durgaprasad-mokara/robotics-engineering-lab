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
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const S = useApp.getState();
  const list = PARTS.filter((p) => `${p.name} ${p.mpn} ${p.summary} ${p.category}`.toLowerCase().includes(q.toLowerCase().trim()));
  const cats = [...new Set(list.map((p) => p.category))];
  const toggleCat = (c: string) => setCollapsed((prev) => ({ ...prev, [c]: !prev[c] }));

  return (
    <div className="col">
      <div className="bar">
        <input
          id="part-search"
          type="search"
          placeholder={`Search ${PARTS.length} parts…`}
          aria-label="Search parts"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {q && <button className="wb-mini" onClick={() => setQ('')} title="Clear search" aria-label="Clear search">✕</button>}
      </div>
      <div className="scr">
        {cats.map((c) => {
          const items = list.filter((p) => p.category === c);
          const isOpen = q.trim().length > 0 || !collapsed[c];
          return (
            <section key={c} className="pal">
              <button type="button" className="pal-cat" onClick={() => toggleCat(c)} aria-expanded={isOpen}>
                <span>{isOpen ? '▾' : '▸'} {c}</span>
                <small>{items.length}</small>
              </button>
              {isOpen && items.map((p) => (
                <div
                  key={p.id}
                  className="prow"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-ev-part', p.id);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                >
                  <button
                    className="add"
                    onClick={() => { S.add(p.id); S.say(`${p.name} added to the bench.`); }}
                    title={`${p.summary} (Click to add or drag to 3D workspace)`}
                  >
                    <i style={{ background: p.color }} />
                    <span>
                      {p.name}
                      <small>{p.mpn}</small>
                    </span>
                  </button>
                  <button className="ib" aria-label={`Details of ${p.name}`} title="View component specs & datasheet" onClick={() => S.go('components', p.id)}>i</button>
                </div>
              ))}
            </section>
          );
        })}
        {!list.length && <p className="pad dim">No part matches “{q}”.</p>}
      </div>
    </div>
  );
}

const PIN_KIND: Record<string, string> = {
  power_in: 'Power In',
  power_out: 'Power Out',
  gnd: 'GND',
  io: 'GPIO',
  in: 'Input',
  out: 'Output',
  bus: 'Bus',
  passive: 'Passive',
  bridge: 'Bridge',
  rf: 'RF',
};

export function Inspector() {
  const { bench, sel, partId } = useApp();
  const S = useApp.getState(), lb = labels(bench);
  const inst = bench.parts.find((p) => p.uid === sel[0]);
  if (!inst) {
    return (
      <div className="pad wb-empty-ins">
        <h3>Selected Part Inspector</h3>
        <p>Click any component in the 3D workspace to inspect its pinout, operating voltage, properties, and live connections.</p>
        <p className="dim">Tip: Click one pin and then another to wire them. Drag parts to move them. Hold Shift to select multiple parts.</p>
      </div>
    );
  }
  const d = PART[inst.partId]!;
  void partId;
  return (
    <div className="scr pad ins">
      <div className="wb-ins-head">
        <div>
          <span className="wb-cat-pill">{d.category}</span>
          <h2>{sel.length > 1 ? `${sel.length} parts selected` : lb[inst.uid]}</h2>
          <small>{d.mfr} · {d.mpn}</small>
        </div>
      </div>
      <p style={{ marginTop: 8 }}>{d.summary}</p>
      <div className="qs">
        <button onClick={S.rotate} title="Rotate 90° (R)">Rotate</button>
        <button onClick={S.duplicate} title="Duplicate (Ctrl+D)">Duplicate</button>
        {sel.length > 1 && (
          <>
            <button onClick={() => S.align('x')}>Align Col</button>
            <button onClick={() => S.align('z')}>Align Row</button>
          </>
        )}
        <button className="dng" onClick={S.remove} title="Delete (Del)">Delete</button>
        <button className="pri" onClick={() => S.go('components', d.id)}>Full Details</button>
      </div>

      {d.props && d.props.length > 0 && (
        <>
          <h3>Parameters</h3>
          {d.props.map((p) => p.options ? (
            p.options.length === 2 && p.options[0] === 0 ? (
              <label key={p.key} className="ck">
                <input id={`p-${p.key}`} type="checkbox" checked={!!inst.props[p.key]} onChange={(e) => S.prop(inst.uid, p.key, +e.target.checked)} />
                {p.label}
              </label>
            ) : (
              <label key={p.key} className="num">
                <span>{p.label}</span>
                <select id={`p-${p.key}`} value={inst.props[p.key]} onChange={(e) => S.prop(inst.uid, p.key, +e.target.value)}>
                  {p.options.map((o) => <option key={o} value={o}>{o >= 1000 ? `${o / 1000} k` : `${o} `}{p.unit}</option>)}
                </select>
              </label>
            )
          ) : (
            <Num key={p.key} id={`p-${p.key}`} label={p.label} unit={p.unit} min={p.min} max={p.max} step={0.1} value={inst.props[p.key]!} on={(v) => { if (v >= p.min! && v <= p.max!) S.prop(inst.uid, p.key, v); }} />
          ))}
        </>
      )}

      <h3>Pinout &amp; Connections ({d.pins.length})</h3>
      <table className="tb">
        <tbody>
          {d.pins.map((p) => {
            const w = bench.wires.filter((x) => (x.a.uid === inst.uid && x.a.pin === p.id) || (x.b.uid === inst.uid && x.b.pin === p.id));
            return (
              <tr key={p.id}>
                <th>
                  <b>{p.label}</b>
                  <small>{PIN_KIND[p.kind] ?? p.kind}{p.vMax ? ` · ${p.vMax}V max` : ''}</small>
                </th>
                <td>
                  {w.length
                    ? w.map((x) => refLabel(bench, x.a.uid === inst.uid && x.a.pin === p.id ? x.b : x.a)).join(', ')
                    : <span className="dim">{p.required ? 'needs a wire' : 'free'}</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {d.specs.length > 0 && (
        <>
          <h3>Key Specifications</h3>
          <table className="tb">
            <tbody>
              {d.specs.slice(0, 6).map((s) => (
                <tr key={s.k}>
                  <th>{s.k}</th>
                  <td>{s.v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h3>Working Principle</h3>
      <p className="dim" style={{ fontSize: 13 }}>{d.working}</p>
      <p className="safe" style={{ fontSize: 13, marginTop: 8 }}><b>Safety:</b> {d.safety}</p>
      <p className={`trust ${d.trust}`}>{d.trustNote}</p>
    </div>
  );
}

export function ProjectSpecs() {
  const { bench, check, project } = useApp();
  const S = useApp.getState();
  const uniqueParts = [...new Set(bench.parts.map((p) => p.partId))].map((id) => PART[id]!);
  const totalPins = bench.parts.reduce((acc, p) => acc + (PART[p.partId]?.pins.length ?? 0), 0);

  return (
    <div className="scr pad ins">
      <h2>Project Specifications</h2>
      <p className="dim">{project.name} · Live bench telemetry &amp; electrical budget</p>
      <table className="tb">
        <tbody>
          <tr><th>Placed Components</th><td>{bench.parts.length}</td></tr>
          <tr><th>Unique Part Types</th><td>{uniqueParts.length}</td></tr>
          <tr><th>Total Connections</th><td>{bench.wires.length} wires</td></tr>
          <tr><th>Total Exposed Pins</th><td>{totalPins}</td></tr>
          <tr><th>Validation Status</th><td>{check.blocked ? 'Blocked (Danger)' : check.findings.length ? `${check.findings.length} finding(s)` : 'Clean'}</td></tr>
        </tbody>
      </table>

      {check.supplies.length > 0 && (
        <>
          <h3>Power Rails &amp; Current Budget</h3>
          {check.supplies.map((s) => {
            const l = s.maxA * 1000;
            return (
              <div key={s.label + s.net} className="pw" style={{ marginBottom: 8 }}>
                <span>{s.label}</span>
                <span className="bar2">
                  <i style={{ width: `${Math.min(100, (s.peak / l) * 100)}%` }} className={s.peak > l ? 'over' : ''} />
                  <b style={{ width: `${Math.min(100, (s.typ / l) * 100)}%` }} />
                </span>
                <span>{Math.round(s.typ)} mA typ · {Math.round(s.peak)} / {Math.round(l)} mA</span>
              </div>
            );
          })}
        </>
      )}

      <h3>Bill of Materials (BOM)</h3>
      {uniqueParts.length ? (
        <table className="tb">
          <thead><tr><th>Part</th><th>Qty</th><th>MPN</th></tr></thead>
          <tbody>
            {uniqueParts.map((d) => {
              const qty = bench.parts.filter((p) => p.partId === d.id).length;
              return (
                <tr key={d.id}>
                  <td><button className="lnk" onClick={() => S.go('components', d.id)}>{d.name}</button></td>
                  <td>{qty}</td>
                  <td className="dim">{d.mpn}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <p className="dim">No components placed yet.</p>}
    </div>
  );
}

export function ProjectDocs() {
  const { bench } = useApp();
  const S = useApp.getState();
  const uniqueParts = [...new Set(bench.parts.map((p) => p.partId))].map((id) => PART[id]!);

  return (
    <div className="scr pad ins">
      <h2>Project Documentation &amp; Datasheets</h2>
      <p className="dim">Reference sources and safety notes for components currently on the bench.</p>
      {!uniqueParts.length && <p className="dim">Add components to the bench to view their datasheets and documentation.</p>}
      {uniqueParts.map((d) => (
        <section key={d.id} className="wb-doc-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <strong>{d.name}</strong>
            <button className="wb-mini" onClick={() => S.go('components', d.id)}>Open Guide</button>
          </div>
          <small>{d.mfr} · {d.mpn}</small>
          <p style={{ fontSize: 13, marginTop: 6 }}>{d.definition}</p>
          {d.sources.length > 0 && (
            <ul style={{ fontSize: 13, marginBottom: 6 }}>
              {d.sources.map((src) => (
                <li key={src.url}>
                  <a href={src.url} target="_blank" rel="noreferrer">{src.label}</a>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

export function Checks() {
  const { check, bench } = useApp();
  const S = useApp.getState();
  const [why, setWhy] = useState(false);
  return (
    <div className="scr">
      {!bench.parts.length ? <p className="pad dim">Add parts from the library, or open a starter project.</p> : !check.findings.length ? <p className="pad ok">No problems found. {bench.wires.length} wires checked.</p> : null}
      <ul className="fnd">
        {check.findings.map((f) => (
          <li key={f.code + f.title} className={f.severity}>
            <button onClick={() => S.set({ sel: f.uids, selWire: null })} disabled={!f.uids.length}>
              <b>{SEV[f.severity]}</b>
              <span><strong>{f.title}</strong><span>{f.detail}</span><em>{f.fix}</em></span>
            </button>
          </li>
        ))}
      </ul>
      {check.supplies.length > 0 && (
        <section className="pad">
          <h3>Power budget</h3>
          {check.supplies.map((s) => {
            const l = s.maxA * 1000;
            return (
              <div key={s.label + s.net} className="pw">
                <span>{s.label}</span>
                <span className="bar2"><i style={{ width: `${Math.min(100, (s.peak / l) * 100)}%` }} className={s.peak > l ? 'over' : ''} /><b style={{ width: `${Math.min(100, (s.typ / l) * 100)}%` }} /></span>
                <span>{Math.round(s.typ)} mA, peak {Math.round(s.peak)} of {Math.round(l)}</span>
              </div>
            );
          })}
        </section>
      )}
      <div className="pad">
        <button className="lnk" onClick={() => setWhy(!why)} aria-expanded={why}>What the checker assumes</button>
        {why && <ul className="as">{ASSUMPTIONS.map((a) => <li key={a}>{a}</li>)}</ul>}
      </div>
    </div>
  );
}

export function Wires() {
  const { bench, selWire } = useApp();
  const S = useApp.getState();
  const [a, setA] = useState(''), [b, setB] = useState('');
  const lb = useMemo(() => labels(bench), [bench]);
  const opts = bench.parts.map((p) => <optgroup key={p.uid} label={lb[p.uid]}>{PART[p.partId]!.pins.map((q) => <option key={q.id} value={`${p.uid}|${q.id}`}>{lb[p.uid]} {q.label}</option>)}</optgroup>);
  const ref = (s: string): PinRef => { const i = s.indexOf('|'); return { uid: s.slice(0, i), pin: s.slice(i + 1) }; };

  const connectedKeys = new Set<string>();
  for (const w of bench.wires) {
    connectedKeys.add(`${w.a.uid}:${w.a.pin}`);
    connectedKeys.add(`${w.b.uid}:${w.b.pin}`);
  }
  const totalPins = bench.parts.reduce((acc, p) => acc + (PART[p.partId]?.pins.length ?? 0), 0);
  const freePins = Math.max(0, totalPins - connectedKeys.size);

  return (
    <div className="col">
      <div className="bar wb-wire-stats">
        <span>Total: <b>{bench.wires.length}</b></span>
        <span>Connected pins: <b>{connectedKeys.size}</b></span>
        <span>Unconnected pins: <b>{freePins}</b></span>
      </div>
      <form className="ask wr" onSubmit={(e) => { e.preventDefault(); if (a && b) { S.connect(ref(a), ref(b)); setB(''); } }}>
        <select id="wa" aria-label="From pin" value={a} onChange={(e) => setA(e.target.value)}><option value="">From pin</option>{opts}</select>
        <select id="wb" aria-label="To pin" value={b} onChange={(e) => setB(e.target.value)}><option value="">To pin</option>{opts}</select>
        <button disabled={!a || !b || a === b}>Connect</button>
      </form>
      <div className="scr">
        <table className="tb wires">
          <tbody>
            {bench.wires.map((w) => (
              <tr key={w.id} className={selWire === w.id ? 'on' : ''} onClick={() => S.set({ selWire: w.id, sel: [] })}>
                <td>{refLabel(bench, w.a)}</td>
                <td>{refLabel(bench, w.b)}</td>
                <td><button aria-label={`Remove wire ${refLabel(bench, w.a)} to ${refLabel(bench, w.b)}`} onClick={(e) => { e.stopPropagation(); S.cut(w.id); }}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!bench.wires.length && <p className="pad dim">No wires yet. Choose two pins above, or click them in 3D.</p>}
      </div>
    </div>
  );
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
  return (
    <div className="scr pad env">
      {!any && <p className="dim">Sensors on the bench get sliders here, so you can change what they measure.</p>}
      {has(['hlk-ld2410c']) && <label className="ck"><input id="e-presence" type="checkbox" checked={env.presence} onChange={(e) => up('presence', e.target.checked)} />A person is in the room</label>}
      {has(['button']) && <button className={env.button ? 'pri' : ''} onPointerDown={() => up('button', true)} onPointerUp={() => up('button', false)} onPointerLeave={() => env.button && up('button', false)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') up('button', true); }} onKeyUp={() => up('button', false)}>Hold to press the button</button>}
      {SL.filter((s) => has(s.parts)).map((s) => <label key={s.k} className="sl" htmlFor={`e-${s.k}`}><span>{s.label}<b>{String(env[s.k])} {s.unit}</b></span><input id={`e-${s.k}`} type="range" min={s.min} max={s.max} step={s.step} value={env[s.k] as number} onChange={(e) => up(s.k, +e.target.value)} /></label>)}
      {any && <p className="dim">Invented surroundings for practice, not measurements.</p>}
    </div>
  );
}

export function SimOutput() {
  const { status, live, bench, events } = useApp();
  const lb = useMemo(() => labels(bench), [bench]);
  const leds = Object.entries(live.leds);
  const relays = Object.entries(live.relays);
  const servos = Object.entries(live.servo);

  return (
    <div className="scr pad wb-sim-out">
      <div className="wb-out-grid">
        <div className="wb-out-card">
          <small>Simulation State</small>
          <b>{status === 'off' ? 'Stopped / Ready' : status === 'paused' ? 'Paused' : 'Running'}</b>
          <span>Elapsed: {(live.time / 1000).toFixed(2)} s</span>
        </div>
        <div className="wb-out-card">
          <small>Controller Board LED</small>
          <b>{live.board ? 'ON' : 'OFF'}</b>
          <span>LoRa / Packets: {live.packets}</span>
        </div>
        {leds.map(([u, ma]) => (
          <div key={u} className="wb-out-card">
            <small>{lb[u] ?? u} (LED)</small>
            <b>{ma > 0.2 ? 'LIT' : 'OFF'}</b>
            <span>{ma.toFixed(1)} mA</span>
          </div>
        ))}
        {relays.map(([u, on]) => (
          <div key={u} className="wb-out-card">
            <small>{lb[u] ?? u} (Relay)</small>
            <b>{on ? 'ENERGIZED' : 'OPEN'}</b>
          </div>
        ))}
        {servos.map(([u, deg]) => (
          <div key={u} className="wb-out-card">
            <small>{lb[u] ?? u} (Servo)</small>
            <b>{Math.round(deg)}°</b>
          </div>
        ))}
      </div>
      {live.oled.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <h3>OLED Display Buffer</h3>
          <pre className="ser" style={{ maxHeight: 90 }}>{live.oled.join('\n')}</pre>
        </div>
      )}
      {events.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <h3>Simulation Events</h3>
          <ul className="as">{events.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

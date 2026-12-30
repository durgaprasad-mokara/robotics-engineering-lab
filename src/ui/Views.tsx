'use client';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { airtime, bridge, divider, ledResistor, linkBudget, SENS, solar, type Bridge } from '@/engine/calc';
import { CircuitError, parseNetlist, solveOp, solveTran, type Netlist, type Op, type Tran } from '@/engine/circuit';
import { projectDoc } from '@/engine/export';
import { LANGS, LESSONS } from '@/engine/lessons';
import { PART, PARTS } from '@/engine/parts';
import { PRESETS } from '@/engine/presets';
import { TEMPLATES } from '@/engine/templates';
import { download } from '@/platform/download';
import { useApp } from '@/state/store';
import { DOCS } from '@/docs.gen';
import Assistant from './Assistant';
import { copy, Md, Num, Tabs } from './bits';
import ElectronicLibraryPanel from './ElectronicLibraryPanel';
import ProjectPlatform from './ProjectPlatform';
const Solo = lazy(() => import('./Scene').then((m) => ({ default: m.SoloModel })));
const TR = { datasheet: 'Ratings read in a datasheet', mixed: 'Ratings partly checked', unverified: 'Ratings not checked' };

export function Components() {
  const { partId } = useApp(), S = useApp.getState(), d = PART[partId]!;
  const [libMode, setLibMode] = useState<'bench' | 'electronic'>('bench');
  const [q, setQ] = useState(''), [cat, setCat] = useState('All'), [tab, setTab] = useState<'about' | 'pins' | 'specs' | 'use' | 'ask'>('about');
  const top = useRef<HTMLDivElement>(null);
  const list = PARTS.filter((p) => (cat === 'All' || p.category === cat) && `${p.name} ${p.mpn} ${p.mfr} ${p.summary}`.toLowerCase().includes(q.toLowerCase().trim()));
  const rel = TEMPLATES.filter((t) => t.bench.parts.some((p) => p.partId === d.id));
  if (libMode === 'electronic') {
    return (
      <div className="page">
        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setLibMode('bench')}>3D Bench Parts ({PARTS.length})</button>
          <button type="button" className="pri" onClick={() => setLibMode('electronic')}>Electronic Components &amp; Sensors Library</button>
        </div>
        <ElectronicLibraryPanel />
      </div>
    );
  }
  return <div className="split"><aside><div className="bar"><button type="button" className="pri" style={{ width: '100%' }} onClick={() => setLibMode('electronic')}>Open Electronic &amp; Sensor Library →</button><input id="lib-q" type="search" placeholder={`Search ${PARTS.length} parts`} aria-label="Search components" value={q} onChange={(e) => setQ(e.target.value)} /><select id="lib-c" aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}>{['All', ...new Set(PARTS.map((p) => p.category))].map((c) => <option key={c}>{c}</option>)}</select></div>
    <ul className="lst">{list.map((p) => <li key={p.id}><button aria-current={p.id === d.id} onClick={() => { S.set({ partId: p.id }); top.current?.scrollIntoView({ block: 'start' }); }}><i style={{ background: p.color }} /><span>{p.name}<small>{p.summary}</small></span></button></li>)}{!list.length && <li className="pad dim">No part matches.</li>}</ul></aside>
    <article ref={top}><header className="ph"><div><h1>{d.name}</h1><p>{d.mfr} · {d.mpn}</p></div><button className="pri" onClick={() => { S.add(d.id); S.go('bench'); }}>Add to bench</button></header>
      <div className="solo"><Suspense fallback={<p className="pad dim">Loading the model…</p>}><Solo id={d.id} /></Suspense><p className="legal">Illustrative model. {d.dimsNote}</p></div>
      <p className={`trust ${d.trust}`}><b>{TR[d.trust]}.</b> {d.trustNote}</p>
      <Tabs label="Component information" items={[['about', 'About'], ['pins', `Pinout ${d.pins.length}`], ['specs', 'Ratings'], ['use', 'Use and faults'], ['ask', 'Ask']]} value={tab} on={setTab} />
      <div className="body">{tab === 'about' && <><h2>What it is</h2><p>{d.definition}</p><h2>How it works</h2><p>{d.working}</p><div className="two"><div><h2>Advantages</h2><ul>{d.advantages.map((x) => <li key={x}>{x}</li>)}</ul></div><div><h2>Limits</h2><ul>{d.limits.map((x) => <li key={x}>{x}</li>)}</ul></div></div><h2>Safety</h2><p className="safe">{d.safety}</p></>}
        {tab === 'pins' && <div className="scroll"><table className="tb stack"><thead><tr><th>Pin</th><th>Type</th><th>Limit</th><th>Notes</th></tr></thead><tbody>{d.pins.map((p) => <tr key={p.id}><td><b>{p.label}</b></td><td>{{ power_in: 'Power in', power_out: 'Power out', gnd: 'Ground', io: p.inputOnly ? 'Input only' : 'Input or output', in: 'Input', out: 'Output', bus: 'RS-485 bus', passive: 'Terminal', bridge: 'Bridge', rf: 'Antenna' }[p.kind]}</td><td>{p.range ? `${p.range[0]} to ${p.range[1]} V` : p.vMax ? `${p.vMax} V max` : ''}</td><td>{[p.gpio !== undefined && `GPIO${p.gpio}`, p.adc && `ADC${p.adc}`, p.strap && `Strapping: ${p.strap}`, p.note].filter(Boolean).join('. ')}</td></tr>)}</tbody></table></div>}
        {tab === 'specs' && <><table className="tb"><tbody>{d.specs.map((s) => <tr key={s.k}><th>{s.k}</th><td>{s.v}</td><td>{s.src !== undefined ? <a href={d.sources[s.src]!.url} target="_blank" rel="noreferrer">Source {s.src + 1}</a> : <span className="dim">Not checked</span>}</td></tr>)}</tbody></table>{d.sources.length > 0 && <><h2>Sources</h2><ol>{d.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ol></>}</>}
        {tab === 'use' && <><h2>Where it is used</h2><ul>{d.uses.map((x) => <li key={x}>{x}</li>)}</ul><h2>Troubleshooting</h2><dl>{d.faults.map((f) => <div key={f.symptom}><dt>{f.symptom}</dt><dd>{f.check}</dd></div>)}</dl><h2>Exercise</h2><p>{d.exercise}</p>{rel.length > 0 && <><h2>Projects that use it</h2><div className="qs">{rel.map((t) => <button key={t.id} onClick={() => S.load(t.id)}>{t.name}</button>)}</div></>}</>}
        {tab === 'ask' && <div className="askbox"><Assistant partId={d.id} /></div>}</div></article></div>;
}

const COL = ['#ff7a3d', '#5aa9ff', '#6fd08c', '#f2c14e', '#c48bff'];
const eng = (v: number, u: string) => { const a = Math.abs(v); if (a < 1e-12) return `0 ${u}`; const [k, p] = a >= 1e3 ? [1e3, 'k'] : a >= 1 ? [1, ''] : a >= 1e-3 ? [1e-3, 'm'] : a >= 1e-6 ? [1e-6, 'µ'] : [1e-9, 'n']; return `${+(v / k).toPrecision(4)} ${p}${u}`; };
function Plot({ r, names }: { r: Tran; names: string[] }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(600), [x, setX] = useState<number | null>(null);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e!.contentRect.width)); o.observe(box.current!); return () => o.disconnect(); }, []);
  const H = 300, L = 54, B = 30, T = 10, ys = names.map((n) => r.v[n]!), lo = Math.min(...ys.flatMap((y) => [y.reduce((a, b) => Math.min(a, b))])), hi = Math.max(...ys.map((y) => y.reduce((a, b) => Math.max(a, b)))), pad = (hi - lo) * 0.06 || 1, y0 = lo - pad, y1 = hi + pad, tm = r.time.at(-1)!;
  const X = (t: number) => L + (t / tm) * (w - L - 12), Y = (v: number) => T + ((y1 - v) / (y1 - y0)) * (H - T - B), step = Math.max(1, Math.floor(r.time.length / 900));
  const raw = (y1 - y0) / 5, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].find((k) => k * mag >= raw)! * mag, ticks: number[] = [];
  for (let v = Math.ceil(y0 / st) * st; v <= y1; v += st) ticks.push(Math.abs(v) < st / 1e6 ? 0 : v);
  const i = x === null ? null : Math.max(0, Math.min(r.time.length - 1, Math.round((((x - L) / (w - L - 12)) * tm) / (r.time[1]! || 1))));
  return <div ref={box}><div className="key">{names.map((n, k) => <span key={n}><i style={{ background: COL[k % 5] }} />{n}{i !== null && <b>{eng(r.v[n]![i]!, 'V')}</b>}</span>)}{i !== null && <span className="dim">at {eng(r.time[i]!, 's')}</span>}</div>
    <svg width={w} height={H} role="img" aria-label={`Voltage against time for ${names.join(', ')}`} onPointerMove={(e) => setX(e.clientX - e.currentTarget.getBoundingClientRect().left)} onPointerLeave={() => setX(null)}>
      {ticks.map((v) => <g key={v}><line x1={L} x2={w - 12} y1={Y(v)} y2={Y(v)} stroke={v === 0 ? '#5b6c86' : '#26344a'} /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{+v.toPrecision(3)} V</text></g>)}
      {[0, 0.25, 0.5, 0.75, 1].map((f) => <text key={f} x={X(f * tm)} y={H - 8} textAnchor={f === 1 ? 'end' : f ? 'middle' : 'start'}>{eng(f * tm, 's')}</text>)}
      {names.map((n, k) => <path key={n} fill="none" stroke={COL[k % 5]} strokeWidth="2" strokeLinejoin="round" d={r.time.map((t, j) => (j % step && j !== r.time.length - 1 ? '' : `${j ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(r.v[n]![j]!).toFixed(1)}`)).join('')} />)}
      {i !== null && <line x1={X(r.time[i]!)} x2={X(r.time[i]!)} y1={T} y2={H - B} stroke="#c9d6e8" strokeDasharray="3 3" />}</svg></div>;
}
export function Circuits() {
  const [id, setId] = useState('rect'), [txt, setTxt] = useState(PRESETS.find((p) => p.id === 'rect')!.netlist);
  const res = useMemo((): { net?: Netlist; op?: Op; tr?: Tran; err?: string } => { try { const net = parseNetlist(txt); return net.analysis.t === 'op' ? { net, op: solveOp(net.els) } : { net, tr: solveTran(net.els, net.analysis.step, net.analysis.stop) }; } catch (e) { return { err: e instanceof CircuitError ? e.message : 'The netlist could not be solved.' }; } }, [txt]);
  const names = res.tr ? (res.net!.plot.filter((n) => res.tr!.v[n]).length ? res.net!.plot.filter((n) => res.tr!.v[n]) : Object.keys(res.tr.v)).slice(0, 5) : [];
  const p = PRESETS.find((x) => x.id === id)!;
  return <div className="page"><header className="ph"><div><h1>Circuit solver</h1><p>Edit the netlist. The result updates as you type.</p></div></header>
    <div className="cir"><section><label className="num"><span>Example</span><select id="preset" value={id} onChange={(e) => { setId(e.target.value); setTxt(PRESETS.find((x) => x.id === e.target.value)!.netlist); }}>{PRESETS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label><p>{p.about}</p>
      <textarea id="netlist" className="net" spellCheck={false} aria-label="Netlist" value={txt} onChange={(e) => setTxt(e.target.value)} rows={12} />
      <details><summary>Netlist format</summary><pre className="scroll">{`R1 a b 4.7k      resistor
C1 a 0 100n      capacitor
L1 a b 1m        inductor
V1 a 0 5         DC source
V1 a 0 SIN(0 12 50)
V1 a 0 PULSE(0 5 0 1u 1u 1m 2m)
D1 a k           diode, or: D1 a k LED
Q1 c b e BF=200  NPN transistor
M1 d g s VTO=1.5 KP=2   N-MOSFET
.op              DC voltages
.tran 1u 5m      step, stop time
.plot in out     nodes to draw`}</pre></details></section>
      <section>{res.err ? <p className="note bad" role="alert">{res.err}</p> : res.tr ? <Plot r={res.tr} names={names} /> : <><h2>Node voltages</h2><table className="tb"><tbody>{Object.entries(res.op!.v).filter(([k]) => k !== '0').map(([k, v]) => <tr key={k}><th>{k}</th><td>{eng(v, 'V')}</td></tr>)}</tbody></table><h2>Currents</h2><table className="tb"><tbody>{Object.entries(res.op!.i).map(([k, v]) => <tr key={k}><th>{k}</th><td>{eng(v, 'A')}</td></tr>)}</tbody></table><p className="dim">A source that delivers power shows a negative current, as in SPICE.</p></>}
        <p className="dim">Ideal component models at 27 °C. No tolerance, heating, breakdown or parasitics. Automated tests compare these examples with ngspice: node voltages agree within 2 mV for DC, and the RMS error of time plots is under 1 % of the waveform’s span.</p></section></div></div>;
}

const R = ({ rows }: { rows: [string, string, boolean?][] }) => <dl className="res">{rows.map(([k, v, hi]) => <div key={k} className={hi ? 'hi' : ''}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
const f = (n: number, d = 2) => (Number.isFinite(n) ? n.toLocaleString('en-IN', { maximumFractionDigits: d }) : 'Check the inputs');
export function Calculators() {
  const [v, set] = useState({ tx: 14, tg: 2, rg: 6, ls: 1, km: 2, fd: 20, sf: 9, by: 20, gf: 2, ue: 500, ex: 5, gn: 128, wh: 5, sun: 5, eff: 0.7, dy: 3, vb: 3.7, dod: 0.8, vs: 3.3, vf: 1.8, ma: 8, vi: 5, r1: 1000, r2: 2000 });
  const [br, setBr] = useState<Bridge>('full');
  const N = (k: keyof typeof v, label: string, unit?: string) => <Num id={`c-${k}`} label={label} unit={unit} value={v[k]} on={(x) => set({ ...v, [k]: x })} />;
  const l = linkBudget({ txDbm: v.tx, txGain: v.tg, rxGain: v.rg, loss: v.ls, km: v.km, mhz: 865, sens: SENS[v.sf] ?? NaN, fade: v.fd }), at = airtime(v.sf, 125, v.by), b = bridge({ type: br, gf: v.gf, ue: v.ue, vex: v.ex, gain: v.gn, vref: v.ex, bits: 24 }), s = solar({ wh: v.wh, sun: v.sun, eff: v.eff, days: v.dy, vbat: v.vb, dod: v.dod }), le = ledResistor(v.vs, v.vf, v.ma), d = divider(v.vi, v.r1, v.r2);
  return <div className="page"><header className="ph"><div><h1>Calculators</h1><p>Change any value. Results update at once.</p></div></header><div className="calc">
    <section><h2>LoRa link and airtime, 865 MHz</h2><div className="in">{N('tx', 'Transmit power', 'dBm')}{N('tg', 'Node antenna gain', 'dBi')}{N('rg', 'Gateway antenna gain', 'dBi')}{N('ls', 'Cable loss', 'dB')}{N('km', 'Distance', 'km')}{N('fd', 'Obstacles and fading', 'dB')}<label className="num"><span>Spreading factor</span><select id="c-sf" value={v.sf} onChange={(e) => set({ ...v, sf: +e.target.value })}>{[7, 8, 9, 10, 11, 12].map((x) => <option key={x}>{x}</option>)}</select></label>{N('by', 'Message', 'bytes')}</div>
      <R rows={[['Link margin', `${f(l.margin, 1)} dB`, true], ['Radiated power', `${f(l.eirp, 1)} dBm EIRP, ${f(l.erp, 1)} dBm ERP`], ['Signal at gateway', `${f(l.rx, 1)} dBm`], ['Airtime', `${f(at, 0)} ms`], ['Shortest interval at 1 % duty', `${f(at / 10, 1)} s`]]} />
      <p className="dim">Aim for 10 dB of margin or more. Free-space loss only: real ground adds much more. LoRaWAN’s IN865 plan lists 30 dBm EIRP, but India’s 2021 rules for 865 – 868 MHz list lower limits (for example 25 mW ERP with 1 % duty cycle) for some device classes. Check your class with WPC.</p></section>
    <section><h2>Strain gauge bridge</h2><Tabs label="Bridge type" items={[['quarter', 'Quarter'], ['half', 'Half'], ['full', 'Full']]} value={br} on={setBr} /><div className="in">{N('ue', 'Strain', 'µε')}{N('gf', 'Gauge factor')}{N('ex', 'Excitation', 'V')}{N('gn', 'Amplifier gain')}</div><R rows={[['Bridge output', `${f(b.mV, 3)} mV`, true], ['Sensitivity', `${f(b.mVV, 3)} mV/V`], ['After amplifier', b.saturated ? 'Over range: lower the gain' : `${f(b.amp, 3)} V`], ['24-bit ADC reading', b.saturated ? 'Over range' : f(b.counts, 0)]]} /><p className="dim">Half and full are bending arrangements. For learning only, not structural certification.</p></section>
    <section><h2>Solar and battery size</h2><div className="in">{N('wh', 'Energy each day', 'Wh')}{N('sun', 'Peak sun hours', 'h')}{N('eff', 'System efficiency', '0–1')}{N('dy', 'Days without sun')}{N('vb', 'Battery voltage', 'V')}{N('dod', 'Usable share of battery', '0–1')}</div><R rows={[['Panel', `${f(s.panel, 1)} W`, true], ['Battery', `${f(s.ah, 1)} Ah`, true], ['Charger rating', `${f(s.charge, 1)} A`]]} /></section>
    <section><h2>LED resistor</h2><div className="in">{N('vs', 'Supply', 'V')}{N('vf', 'LED voltage', 'V')}{N('ma', 'Wanted current', 'mA')}</div><R rows={[['Use', `${f(le.std, 0)} Ω`, true], ['Exact value', `${f(le.r, 1)} Ω`], ['Actual current', `${f(le.mA, 1)} mA`], ['Heat in resistor', `${f(le.mW, 0)} mW`]]} /></section>
    <section><h2>Voltage divider</h2><div className="in">{N('vi', 'Input', 'V')}{N('r1', 'R1, top', 'Ω')}{N('r2', 'R2, to ground', 'Ω')}</div><R rows={[['Output', `${f(d.vout, 3)} V`, true], ['Safe for ESP32 (3.6 V)', d.vout <= 3.6 ? 'Yes' : 'No'], ['Current', `${f(d.mA, 2)} mA`], ['Heat', `${f(d.p1 + d.p2, 1)} mW`]]} /></section></div></div>;
}

export function Academy() {
  const { progress, lang } = useApp(), S = useApp.getState();
  const next = LESSONS.find((l) => !progress.done[l.day])?.day ?? 30;
  const [day, setDay] = useState(next), [ans, setAns] = useState<Record<number, number>>({}), touched = useRef(false);
  useEffect(() => { if (!touched.current) setDay(next); }, [next]);
  const l = LESSONS[day - 1]!, n = Object.keys(progress.done).length, full = l.quiz && Object.keys(ans).length === l.quiz.length;
  const pick = (d: number) => { touched.current = true; setDay(d); setAns({}); };
  const [ask, setAsk] = useState(false);
  return <div className="split"><aside><div className="pad"><b>{n} of 30 days complete</b><div className="bar2"><b style={{ width: `${(n / 30) * 100}%` }} /></div><p className="dim">3 hours a day. Next: day {next}.</p></div><ol className="lst days">{LESSONS.map((x) => <li key={x.day}><button aria-current={x.day === day} onClick={() => pick(x.day)}><i className={progress.done[x.day] ? 'dn' : ''}>{x.day}</i><span>{x.title}{progress.done[x.day] ? <small>Completed</small> : null}</span></button></li>)}</ol></aside>
    <article className="les"><header className="ph"><div><h1>Day {l.day}: {l.title}</h1></div></header>
      <ul className="goals">{l.goals.map((g) => <li key={g}>{g}</li>)}</ul>
      {l.text ? <><Tabs label="Lesson language" items={LANGS.map((x) => [x.id, x.name])} value={lang} on={(x) => S.set({ lang: x })} /><div lang={lang} className="txt">{l.text[lang].map((p) => <p key={p}>{p}</p>)}</div>{lang !== 'en' && <p className="dim">AI translation. It still needs a review by a fluent engineer.</p>}</>
        : <p>The written lesson for this day is not ready yet. Use the goals and the practical below, and ask the assistant to teach the theory in your language.</p>}
      <div className="qs"><button className={l.text ? '' : 'pri'} onClick={() => { setAsk(!ask); if (!ask && !useApp.getState().chat.length) S.say('Try: “Teach me day ' + l.day + ', ' + l.title + '”'); }}>{ask ? 'Hide the assistant' : 'Ask the assistant to teach this'}</button>{l.project && <button className="pri" onClick={() => S.load(l.project!)}>Open the practical on the bench</button>}{l.parts?.map((p) => <button key={p} onClick={() => S.go('components', p)}>{PART[p]!.name}</button>)}</div>
      {ask && <div className="askbox"><Assistant /></div>}
      <h2>Practical</h2><p>{l.practical}</p><h2>Assignment</h2><p>{l.assess}</p>
      {l.quiz && <><h2>Quiz</h2>{l.quiz.map((q, i) => <fieldset key={q.q}><legend>{q.q}</legend>{q.a.map((a, k) => <label key={a} className={ans[i] === undefined ? '' : k === q.ok ? 'yes' : ans[i] === k ? 'no' : ''}><input type="radio" id={`q${day}-${i}-${k}`} name={`q${day}-${i}`} checked={ans[i] === k} disabled={ans[i] !== undefined} onChange={() => { const z = { ...ans, [i]: k }; setAns(z); if (Object.keys(z).length === l.quiz!.length) S.quiz(day, l.quiz!.filter((w, j) => z[j] === w.ok).length); }} />{a}</label>)}{ans[i] !== undefined && <p role="status">{ans[i] === q.ok ? 'Correct. ' : 'Not quite. '}{q.why}</p>}</fieldset>)}{full && <p><b>Score {l.quiz.filter((q, i) => ans[i] === q.ok).length} of {l.quiz.length}.</b> <button className="lnk" onClick={() => setAns({})}>Try again</button></p>}</>}
      <footer className="fin">{progress.done[l.day] ? <><span>Completed {new Date(progress.done[l.day]!).toLocaleDateString()}</span><button onClick={() => S.complete(l.day, false)}>Mark as not done</button></> : <button className="pri" onClick={() => { S.complete(l.day, true); S.say(`Day ${l.day} marked complete.`); }}>I have finished this day</button>}{day < 30 && <button onClick={() => pick(day + 1)}>Go to day {day + 1}</button>}</footer></article></div>;
}

export function Projects() {
  const { projects, project, bench, code, dirty, storage, check } = useApp(), S = useApp.getState();
  const [del, setDel] = useState('');
  const [mode, setMode] = useState<'platform' | 'saved'>('platform');
  const doc = () => projectDoc(project.name, bench, code, new Date().toLocaleDateString('en-CA'), project.template);
  const nm = project.name.replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-') || 'project';
  return <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
    <div className="bar">
      <Tabs label="Projects view" items={[['platform', '3D Project Platform (177)'], ['saved', 'Saved & Starter Bench Projects']]} value={mode} on={setMode} />
    </div>
    {mode === 'platform' ? <div style={{ flex: 1, minHeight: 0 }}><ProjectPlatform /></div> : (
      <div className="page" style={{ flex: 1, overflow: 'auto' }}><header className="ph"><div><h1>Projects</h1><p>{{ loading: 'Loading your saved projects…', account: 'Saved privately to your account on this page.', browser: 'Saved in this browser only.', memory: 'Not saved between visits.', error: 'Saved projects could not be loaded. Reload the page to try again.' }[storage]}</p></div><button onClick={S.blank}>New empty bench</button></header>
        <section className="now"><h2>On the bench now</h2><div className="qs"><input id="pname" aria-label="Project name" value={project.name} maxLength={80} onChange={(e) => S.set({ project: { ...project, name: e.target.value }, dirty: true })} /><button className="pri" onClick={() => void S.save()} disabled={storage === 'loading' || storage === 'error'}>{dirty ? 'Save changes' : 'Save'}</button><button onClick={() => S.go('bench')}>Open bench</button></div>
          <p>{bench.parts.length} parts, {bench.wires.length} wires, {check.findings.filter((x) => x.severity === 'danger' || x.severity === 'error').length} problems to fix.</p>
          <div className="qs"><button onClick={async () => { if (!(await download(`${nm}.md`, doc()))) S.say('Saving files is not available here. Use Copy document.'); }}>Export document</button><button onClick={async () => S.say((await copy(doc())) ? 'Document copied as Markdown.' : 'Copying was blocked.')}>Copy document</button><button onClick={async () => { if (!(await download(`${nm}.json`, JSON.stringify({ name: project.name, bench, code }, null, 2)))) S.say('Saving files is not available here.'); }}>Export project file</button><span className="dim">The document has the parts list, wiring, checks, firmware and test steps.</span></div></section>
        {projects.length > 0 && <><h2>Saved</h2><ul className="sv">{projects.map((p) => <li key={p.id}><span><b>{p.name}</b><small>{p.bench.parts.length} parts · {new Date(p.updated).toLocaleString()}</small></span><button onClick={() => S.open(p)}>Open</button>{del === p.id ? <button className="dng" onClick={() => { void S.removeProject(p.id); setDel(''); }}>Delete for good</button> : <button onClick={() => setDel(p.id)}>Delete</button>}</li>)}</ul></>}
        <h2>Starter projects</h2><p className="dim">Each one passes the wiring check, and its generated firmware was compiled with the real ESP32 toolchain.</p>
        <ul className="tpl">{TEMPLATES.map((t) => <li key={t.id}><div><b>{t.name}</b><p>{t.problem}</p><small>{[...new Set(t.bench.parts.map((p) => p.partId))].filter((p) => p !== 'esp32-devkit-v1' && p !== 'resistor').map((p) => PART[p]!.name).join(', ')}</small></div><button onClick={() => S.load(t.id)}>Open</button></li>)}</ul></div>
    )}
  </div>;
}

export function Blueprint() {
  const [i, setI] = useState(0), top = useRef<HTMLDivElement>(null);
  return <div className="split"><aside><ol className="lst">{DOCS.map((d, k) => <li key={d.id}><button aria-current={k === i} onClick={() => { setI(k); top.current?.scrollTo(0, 0); top.current?.scrollIntoView({ block: 'nearest' }); }}><span>{d.title}</span></button></li>)}</ol></aside><article ref={top} className="doc"><Md text={DOCS[i]!.body} /></article></div>;
}

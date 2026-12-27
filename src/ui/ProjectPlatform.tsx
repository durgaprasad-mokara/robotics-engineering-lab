'use client';
import { useEffect, useRef, useState } from 'react';
import {
  acknowledgePumpFault,
  createInitialPumpState,
  DEFAULT_PUMP_CONFIG,
  levelPctToEchoUs,
  stepWaterPump,
} from '@/engine/deltav/waterPump';
import { PROJECT_CATEGORIES, PROJECT_LIBRARY, type ProjectEntry } from '@/engine/projectsCatalog';
import { download } from '@/platform/download';
import { useApp } from '@/state/store';
import Assistant from './Assistant';
import WaterTank3D from './deltav/WaterTank3D';

type RightTab =
  | 'overview'
  | 'components'
  | 'pinout'
  | 'wiring'
  | 'circuit'
  | 'code'
  | 'specs'
  | 'working'
  | 'troubleshooting'
  | 'datasheet'
  | 'ai';

const TABS: Array<[RightTab, string]> = [
  ['overview', 'Overview'],
  ['components', 'Components'],
  ['pinout', 'Pinout'],
  ['wiring', 'Wiring Diagram'],
  ['circuit', 'Circuit Diagram'],
  ['code', 'Code'],
  ['specs', 'Specifications'],
  ['working', 'Working Principle'],
  ['troubleshooting', 'Troubleshooting'],
  ['datasheet', 'Datasheet'],
  ['ai', 'AI Assistant'],
];

export default function ProjectPlatform() {
  const { lang } = useApp();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string>('esp32-water-pump');
  const [rightTab, setRightTab] = useState<RightTab>('overview');

  // 3D Controls
  const [exploded, setExploded] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [selected3d, setSelected3d] = useState<string | null>(null);
  const [hiddenIds, setHiddenIds] = useState<Record<string, boolean>>({});
  const [resetKey, setResetKey] = useState(0);
  const centerRef = useRef<HTMLDivElement>(null);

  // Simulation State (RUN / PAUSE / STEP / STOP / RESET / RESTART)
  const [simState, setSimState] = useState<'stopped' | 'running' | 'paused'>('stopped');
  const [pump, setPump] = useState(() => createInitialPumpState(22));
  const [sensorOk, setSensorOk] = useState(true);

  const project: ProjectEntry = PROJECT_LIBRARY.find((p) => p.id === selectedId) ?? PROJECT_LIBRARY[0]!;
  const [code, setCode] = useState(project.code);
  useEffect(() => { setCode(project.code); setSelected3d(null); }, [project.id, project.code]);

  // Lesson completion persistence
  const [doneLessons, setDoneLessons] = useState<Record<string, boolean>>(() => {
    if (typeof localStorage === 'undefined') return {};
    try { return JSON.parse(localStorage.getItem('ev_proj_lessons') || '{}'); } catch { return {}; }
  });
  const toggleLesson = (no: string) => {
    const key = `${project.id}:${no}`;
    const next = { ...doneLessons };
    if (next[key]) delete next[key]; else next[key] = true;
    setDoneLessons(next);
    if (typeof localStorage !== 'undefined') try { localStorage.setItem('ev_proj_lessons', JSON.stringify(next)); } catch { /* ignore */ }
  };

  const stepOnce = () => {
    setPump((prev) =>
      stepWaterPump(prev, {
        dtMs: 1000,
        echoUs: levelPctToEchoUs(prev.waterLevelPct, DEFAULT_PUMP_CONFIG.emptyCm, DEFAULT_PUMP_CONFIG.fullCm),
        sensorConnected: sensorOk,
        wifiConnected: true,
        highHighCutoff: false,
        outflowLpm: 2,
        inflowLpm: 12,
      }, DEFAULT_PUMP_CONFIG),
    );
  };

  useEffect(() => {
    if (simState !== 'running') return;
    const t = setInterval(stepOnce, 1000);
    return () => clearInterval(t);
  }, [simState, sensorOk]);

  const filteredProjects = PROJECT_LIBRARY.filter((p) => {
    const matchesCat = catFilter === 'all' || p.category === catFilter;
    const q = search.trim().toLowerCase();
    const matchesQ = !q || p.title[lang].toLowerCase().includes(q) || p.title.en.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  const completedLessonCount = project.lessons.filter((l) => doneLessons[`${project.id}:${l.no}`]).length;
  const activeComp = project.components.find((c) => c.id === selected3d) ?? project.components[0];

  const aiProjectContext = `You are the AI Engineering Assistant for the project "${project.title[lang]}".
Answer in ${lang === 'te' ? 'Telugu (తెలుగు)' : lang === 'hi' ? 'Hindi (हिन्दी)' : 'English'}.
Objective: ${project.objective}
Components: ${project.components.map((c) => `${c.name} (${c.model}, ${c.voltage})`).join(', ')}
Pinout: ${project.pinout.map((p) => `${p.esp32} -> ${p.component}`).join('; ')}
Never invent hardware specs or pinouts.`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* Main 3-column workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: '250px minmax(0, 1fr) 360px', flex: 1, minHeight: 0 }}>
        {/* LEFT: Searchable Project Library */}
        <aside style={{ borderRight: '1px solid var(--ln)', background: 'var(--p1)', overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
          <div className="pad" style={{ borderBottom: '1px solid var(--ln)' }}>
            <b>Project Library ({PROJECT_LIBRARY.length})</b>
            <input
              type="search"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', marginTop: 6 }}
            />
            <select
              aria-label="Category"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              style={{ width: '100%', marginTop: 6 }}
            >
              <option value="all">All Categories (A–J)</option>
              {PROJECT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.code}. {c.name[lang]}</option>
              ))}
            </select>
          </div>
          <ol className="lst" style={{ flex: 1, overflow: 'auto' }}>
            {filteredProjects.map((p) => (
              <li key={p.id}>
                <button aria-current={p.id === project.id} onClick={() => setSelectedId(p.id)}>
                  <span>
                    {p.featured ? '★ ' : ''}{p.title[lang]}
                    <small>{p.difficulty} · {p.estimatedTime}</small>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </aside>

        {/* CENTER: 3D Workspace + Simulation Controls + Live Monitor */}
        <section ref={centerRef} style={{ display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'auto', padding: 12, gap: 10 }}>
          <div className="dv-toolbar" style={{ borderRadius: 6, border: '1px solid var(--ln)' }}>
            <b>{project.title[lang]}</b>
            <span className="dv-tag">{project.difficulty}</span>
            <span className="dv-tag open">{completedLessonCount}/10 Lessons</span>
            <span className="sp" />
            <button onClick={() => setExploded(!exploded)}>{exploded ? 'Assemble' : 'Exploded View'}</button>
            <button onClick={() => setShowLabels(!showLabels)}>{showLabels ? 'Hide Labels' : 'Show Labels'}</button>
            <button onClick={() => setResetKey((k) => k + 1)}>Reset Camera</button>
            <button onClick={() => void centerRef.current?.requestFullscreen?.()}>Fullscreen</button>
          </div>

          <WaterTank3D
            levelPct={pump.waterLevelPct}
            pumping={pump.pumping}
            relayOn={pump.relayPinHigh}
            sensorConnected={sensorOk && pump.fault === 'NONE'}
            fault={pump.fault}
            exploded={exploded}
            showLabels={showLabels}
            selectedId={selected3d}
            hiddenIds={hiddenIds}
            resetKey={resetKey}
            onSelect={(id) => { setSelected3d(id); setRightTab('components'); }}
          />

          {/* Show/Hide Individual Components */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 12 }}>
            <span className="dim">Visibility:</span>
            {['tank', 'sensor', 'pump', 'relay', 'esp32', 'psu'].map((cid) => (
              <label key={cid} className="ck">
                <input
                  type="checkbox"
                  checked={!hiddenIds[cid]}
                  onChange={() => setHiddenIds({ ...hiddenIds, [cid]: !hiddenIds[cid] })}
                />
                <span>{cid.toUpperCase()}</span>
              </label>
            ))}
          </div>

          {/* Simulation Controls: RUN / PAUSE / STEP / STOP / RESET / RESTART */}
          <div className="dv-sim-bar" style={{ padding: 8, border: '1px solid var(--ln)', borderRadius: 6, background: 'var(--p1)' }}>
            <button className="pri" onClick={() => setSimState('running')} disabled={simState === 'running'}>RUN</button>
            <button onClick={() => setSimState('paused')} disabled={simState !== 'running'}>PAUSE</button>
            <button onClick={stepOnce}>STEP</button>
            <button onClick={() => setSimState('stopped')}>STOP</button>
            <button onClick={() => { setSimState('stopped'); setPump(createInitialPumpState(22)); setSensorOk(true); }}>RESET</button>
            <button onClick={() => { setPump(createInitialPumpState(22)); setSensorOk(true); setSimState('running'); }}>RESTART</button>
            <span className="sp" />
            <label className="ck">
              <input type="checkbox" checked={!sensorOk} onChange={(e) => setSensorOk(!e.target.checked)} />
              Fault: Sensor Disconnect
            </label>
            {pump.fault !== 'NONE' && (
              <button className="pri" onClick={() => setPump((p) => acknowledgePumpFault(p))}>Ack Fault</button>
            )}
          </div>

          {/* Live Monitoring Dashboard + Serial Monitor */}
          <div className="dv-bottom-grid">
            <div style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6, background: '#0b1322', fontSize: 12 }}>
              <b>Live Monitoring Dashboard (Simulated)</b>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 6 }}>
                <span>Water Level: <b>{pump.waterLevelPct}%</b></span>
                <span>Distance: <b>{pump.measuredDistanceCm ?? '--'} cm</b></span>
                <span>Pump State: <b style={{ color: pump.pumping ? '#22c55e' : '#f8fafc' }}>{pump.pumping ? 'ON' : 'OFF'}</b></span>
                <span>Relay GPIO27: <b>{pump.relayPinHigh ? 'HIGH' : 'LOW'}</b></span>
                <span>Wi-Fi IP: <b>{pump.ipAddress}</b></span>
                <span>Fault: <b style={{ color: pump.fault !== 'NONE' ? '#ef4444' : '#86efac' }}>{pump.fault}</b></span>
              </div>
            </div>
            <pre className="ser" style={{ maxHeight: 120, borderRadius: 6, border: '1px solid var(--ln)' }}>
              {pump.serialLog.slice(-6).join('\n')}
            </pre>
          </div>
        </section>

        {/* RIGHT: 10-Tab Information Panel + AI Assistant */}
        <aside style={{ borderLeft: '1px solid var(--ln)', background: 'var(--p1)', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="bar" style={{ flexWrap: 'wrap', gap: 4 }}>
            {TABS.map(([k, label]) => (
              <button key={k} aria-current={rightTab === k ? 'page' : undefined} onClick={() => setRightTab(k)} style={{ fontSize: 12, padding: '4px 7px' }}>
                {label}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflow: 'auto', padding: 12 }}>
            {rightTab === 'overview' && (
              <>
                <h3>{project.title[lang]}</h3>
                <p><b>Objective:</b> {project.objective}</p>
                <p><b>Problem:</b> {project.problem}</p>
                <b>Applications</b>
                <ul>{project.applications.map((a) => <li key={a}>{a}</li>)}</ul>
              </>
            )}

            {rightTab === 'components' && (
              <>
                <h3>Components ({project.components.length})</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 10 }}>
                  {project.components.map((c) => (
                    <button key={c.id} className={activeComp?.id === c.id ? 'pri' : ''} onClick={() => setSelected3d(c.id)} style={{ fontSize: 12 }}>
                      {c.name}
                    </button>
                  ))}
                </div>
                {activeComp && (
                  <div style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
                    <b>{activeComp.name}</b>
                    <p className="dim" style={{ margin: '4px 0' }}>Model: {activeComp.model}</p>
                    <p style={{ margin: '4px 0' }}>Voltage: {activeComp.voltage} · Current: {activeComp.current}</p>
                    <p style={{ margin: '4px 0' }}>{activeComp.purpose}</p>
                  </div>
                )}
              </>
            )}

            {rightTab === 'pinout' && (
              <table>
                <thead><tr><th>ESP32</th><th>Component</th><th>Note</th></tr></thead>
                <tbody>{project.pinout.map((r) => <tr key={r.esp32}><td><b>{r.esp32}</b></td><td>{r.component}</td><td>{r.note}</td></tr>)}</tbody>
              </table>
            )}

            {rightTab === 'wiring' && (
              <>
                <h3>Step-by-Step Wiring</h3>
                <ol>{project.wiringSteps.map((s) => <li key={s}>{s}</li>)}</ol>
              </>
            )}

            {rightTab === 'circuit' && (
              <>
                <h3>Circuit Block Flow</h3>
                <p>12V/5V Regulated Supply → ESP32 DevKit (GPIO 18/19 → JSN-SR04T via 1kΩ/2kΩ divider) → GPIO 27 → 5V Relay Module → 12V DC Water Pump.</p>
                <p className="note warn">Browser simulation is an educational model only; physical mains pumps require contactor, MCB/RCCB, and qualified installation.</p>
              </>
            )}

            {rightTab === 'code' && (
              <>
                <div className="dv-hero-actions" style={{ marginBottom: 8 }}>
                  <button className="pri" onClick={() => download(`${project.id}.ino`, code)}>Download .ino</button>
                  <button onClick={() => void navigator.clipboard?.writeText(code)}>Copy</button>
                  <button onClick={() => setCode(project.code)}>Reset</button>
                </div>
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  style={{ width: '100%', minHeight: 340, fontFamily: 'var(--m)', fontSize: 12, background: '#0b1322', color: '#e2e8f0', padding: 8, borderRadius: 6 }}
                />
              </>
            )}

            {rightTab === 'specs' && (
              <ul>{project.specs.map((s) => <li key={s}>{s}</li>)}</ul>
            )}

            {rightTab === 'working' && (
              <p>{project.workingPrinciple}</p>
            )}

            {rightTab === 'troubleshooting' && (
              <div>
                {project.troubleshooting.map((trItem, idx) => (
                  <div key={idx} style={{ marginBottom: 10, padding: 8, border: '1px solid var(--ln)', borderRadius: 6 }}>
                    <b>{trItem.symptom}</b>
                    <p style={{ margin: '2px 0' }}>Cause: {trItem.cause}</p>
                    <p className="dim" style={{ margin: 0 }}>Fix: {trItem.fix}</p>
                  </div>
                ))}
              </div>
            )}

            {rightTab === 'datasheet' && (
              <ul>
                {project.datasheets.map((d) => (
                  <li key={d.name}><b>{d.name}:</b> {d.ref}</li>
                ))}
              </ul>
            )}

            {rightTab === 'ai' && <Assistant systemOverride={aiProjectContext} />}
          </div>
        </aside>
      </div>

      {/* BOTTOM: Horizontal Project Lessons Carousel */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '8px 12px', borderTop: '1px solid var(--ln)', background: '#0b1322', flex: 'none' }}>
        {project.lessons.map((l) => {
          const done = !!doneLessons[`${project.id}:${l.no}`];
          return (
            <div
              key={l.no}
              style={{
                minWidth: 185,
                padding: '6px 10px',
                borderRadius: 6,
                border: done ? '1px solid #16a34a' : '1px solid var(--ln)',
                background: 'var(--p1)',
                fontSize: 12,
              }}
            >
              <label className="ck" style={{ fontWeight: 700 }}>
                <input type="checkbox" checked={done} onChange={() => toggleLesson(l.no)} />
                <span>{l.no} {l.title}</span>
              </label>
              <p className="dim" style={{ margin: '4px 0 0', fontSize: 11 }}>{l.summary}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

'use client';
import { useMemo, useState } from 'react';
import {
  COMPONENT_GROUPS,
  ELECTRONIC_COMPONENTS_LIBRARY,
  SENSOR_CATEGORIES_9,
  SENSORS_LIBRARY,
  type ComponentGroupId,
  type SensorCategory9,
} from '@/engine/electronicLibrary';
import { useApp } from '@/state/store';

export default function ElectronicLibraryPanel({ initialMode = 'components' }: { initialMode?: 'components' | 'sensors' }) {
  const S = useApp.getState();
  const [mode, setMode] = useState<'components' | 'sensors'>(initialMode);

  // Component Library state
  const [compSearch, setCompSearch] = useState('');
  const [compGroup, setCompGroup] = useState<ComponentGroupId | 'ALL'>('ALL');
  const [selectedCompId, setSelectedCompId] = useState<string>(ELECTRONIC_COMPONENTS_LIBRARY[0]!.id);
  const [compTab, setCompTab] = useState<'overview' | 'working' | 'specs' | 'use' | 'learn'>('overview');
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  // Sensor Library state
  const [sensSearch, setSensSearch] = useState('');
  const [sensCat, setSensCat] = useState<SensorCategory9 | 'ALL'>('ALL');
  const [sensIface, setSensIface] = useState('ALL');
  const [selectedSensId, setSelectedSensId] = useState<string>(SENSORS_LIBRARY[0]!.id);

  const filteredComps = useMemo(() => {
    const q = compSearch.trim().toLowerCase();
    return ELECTRONIC_COMPONENTS_LIBRARY.filter(
      (c) =>
        (compGroup === 'ALL' || c.group === compGroup) &&
        (!q || c.name.toLowerCase().includes(q) || c.oneLine.toLowerCase().includes(q)),
    );
  }, [compSearch, compGroup]);

  const activeComp = ELECTRONIC_COMPONENTS_LIBRARY.find((c) => c.id === selectedCompId) ?? ELECTRONIC_COMPONENTS_LIBRARY[0]!;

  const filteredSensors = useMemo(() => {
    const q = sensSearch.trim().toLowerCase();
    return SENSORS_LIBRARY.filter(
      (s) =>
        (sensCat === 'ALL' || s.category === sensCat) &&
        (sensIface === 'ALL' || s.interfaces.some((i) => i.toLowerCase().includes(sensIface.toLowerCase()))) &&
        (!q || s.name.toLowerCase().includes(q) || s.workingPrinciple.toLowerCase().includes(q)),
    );
  }, [sensSearch, sensCat, sensIface]);

  const activeSens = SENSORS_LIBRARY.find((s) => s.id === selectedSensId) ?? SENSORS_LIBRARY[0]!;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className={mode === 'components' ? 'pri' : ''} onClick={() => setMode('components')}>
          Electronic Components Library ({ELECTRONIC_COMPONENTS_LIBRARY.length})
        </button>
        <button type="button" className={mode === 'sensors' ? 'pri' : ''} onClick={() => setMode('sensors')}>
          Sensors &amp; Instrumentation ({SENSORS_LIBRARY.length})
        </button>
      </div>

      {mode === 'components' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Filters */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="search"
              value={compSearch}
              onChange={(e) => setCompSearch(e.target.value)}
              placeholder="Search components (Resistor, MOSFET, 555, Buck, Relay…)"
              style={{ flex: '1 1 240px' }}
            />
            <select value={compGroup} onChange={(e) => setCompGroup(e.target.value as any)}>
              <option value="ALL">All 7 Categories (A–G)</option>
              {COMPONENT_GROUPS.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
          </div>

          {/* Visual Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
            {filteredComps.map((c) => {
              const active = c.id === activeComp.id;
              return (
                <div
                  key={c.id}
                  className="mb-card"
                  style={{
                    cursor: 'pointer',
                    borderColor: active ? 'var(--or)' : 'var(--ln)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    padding: 12,
                  }}
                  onClick={() => { setSelectedCompId(c.id); setQuizChoice(null); }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <small className="dim">{c.groupLabel.split('.')[0]}</small>
                    <svg
                      viewBox="0 0 80 44"
                      width="60"
                      height="32"
                      style={{ color: 'var(--bl)' }}
                      dangerouslySetInnerHTML={{ __html: c.symbolSvg }}
                    />
                  </div>
                  <strong style={{ fontSize: 14 }}>{c.name}</strong>
                  <small className="dim" style={{ fontSize: 12 }}>{c.oneLine}</small>
                  <button type="button" className={active ? 'pri' : ''} style={{ marginTop: 'auto', minHeight: 28, fontSize: 12 }}>
                    View Details →
                  </button>
                </div>
              );
            })}
          </div>

          {/* 8-Section Component Detail Panel */}
          <section className="mb-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <svg
                  viewBox="0 0 80 44"
                  width="76"
                  height="42"
                  style={{ color: 'var(--or)', background: '#09101d', borderRadius: 6, padding: 4, border: '1px solid var(--ln)' }}
                  dangerouslySetInnerHTML={{ __html: activeComp.symbolSvg }}
                />
                <div>
                  <small className="dim">{activeComp.groupLabel}</small>
                  <h2 style={{ margin: 0 }}>{activeComp.name}</h2>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {activeComp.relatedBenchPartId && (
                  <button type="button" className="pri" onClick={() => S.go('components', activeComp.relatedBenchPartId)}>
                    Open 3D Bench Model
                  </button>
                )}
                {activeComp.relatedCourseId && (
                  <button type="button" onClick={() => S.go('courses')}>Open Related Course</button>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '12px 0' }}>
              {(
                [
                  ['overview', '1. Overview & Diagram'],
                  ['working', '2. Working Principle'],
                  ['specs', '3. Technical Specs'],
                  ['use', '4. Applications & How to Use'],
                  ['learn', '5. Learning & Quiz'],
                ] as const
              ).map(([tId, lbl]) => (
                <button key={tId} type="button" className={compTab === tId ? 'pri' : ''} onClick={() => setCompTab(tId)}>{lbl}</button>
              ))}
            </div>

            {compTab === 'overview' && (
              <div className="mb-grid-2">
                <div className="mb-subcard">
                  <h3>Definition</h3>
                  <p>{activeComp.definition}</p>
                  <h3>Diagram Caption</h3>
                  <p className="dim">{activeComp.diagramCaption}</p>
                </div>
                <div className="mb-subcard" style={{ display: 'grid', placeItems: 'center' }}>
                  <svg viewBox="0 0 80 44" width="180" height="100" style={{ color: 'var(--bl)' }} dangerouslySetInnerHTML={{ __html: activeComp.symbolSvg }} />
                  <small className="dim">IEC/IEEE Schematic Symbol</small>
                </div>
              </div>
            )}

            {compTab === 'working' && (
              <div className="mb-subcard">
                <h3>Working Principle &amp; Internal Structure</h3>
                <p>{activeComp.workingPrinciple}</p>
                <p className="dim">{activeComp.internalStructure}</p>
              </div>
            )}

            {compTab === 'specs' && (
              <table className="tb">
                <tbody>
                  {activeComp.specs.map((s) => (
                    <tr key={s.k}><th>{s.k}</th><td>{s.v}</td></tr>
                  ))}
                </tbody>
              </table>
            )}

            {compTab === 'use' && (
              <div className="mb-grid-2">
                <div className="mb-subcard">
                  <h3>Practical Applications</h3>
                  <ul>{activeComp.applications.map((a) => <li key={a}>{a}</li>)}</ul>
                  <h3>Connection &amp; Testing</h3>
                  <p>{activeComp.howToUse.connection}</p>
                  <p className="dim">{activeComp.howToUse.testing} (Tools: {activeComp.howToUse.tools})</p>
                </div>
                <div className="mb-subcard">
                  <h3>Common Mistakes</h3>
                  <p>{activeComp.howToUse.mistakes}</p>
                  <h3>Safety Precautions</h3>
                  <div className="note warn">{activeComp.howToUse.safety}</div>
                </div>
              </div>
            )}

            {compTab === 'learn' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="mb-subcard">
                  <strong>Beginner:</strong> {activeComp.learning.beginner}<br />
                  <strong>Intermediate:</strong> {activeComp.learning.intermediate}<br />
                  <strong>Advanced:</strong> {activeComp.learning.advanced}<br />
                  <strong>Experiment:</strong> {activeComp.learning.experiment}
                </div>
                <div className="mb-subcard">
                  <strong>Quick Check: {activeComp.learning.quiz.q}</strong>
                  {activeComp.learning.quiz.options.map((opt, idx) => (
                    <label key={opt} className={quizChoice === null ? '' : idx === activeComp.learning.quiz.answer ? 'yes' : quizChoice === idx ? 'no' : ''}>
                      <input type="radio" name={`ec-q-${activeComp.id}`} checked={quizChoice === idx} onChange={() => setQuizChoice(idx)} />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input type="search" value={sensSearch} onChange={(e) => setSensSearch(e.target.value)} placeholder="Search sensors (PT100, Radar, Ultrasonic, Hall…)" style={{ flex: '1 1 220px' }} />
            <select value={sensCat} onChange={(e) => setSensCat(e.target.value as any)}>
              <option value="ALL">All 9 Sensor Categories</option>
              {SENSOR_CATEGORIES_9.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={sensIface} onChange={(e) => setSensIface(e.target.value)}>
              <option value="ALL">All Interfaces</option>
              <option value="4–20 mA">4–20 mA</option>
              <option value="0–10 V">0–10 V</option>
              <option value="I2C">I2C</option>
              <option value="SPI">SPI</option>
              <option value="UART">UART</option>
              <option value="RS485">RS485</option>
              <option value="Modbus">Modbus RTU / TCP</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 10 }}>
            {filteredSensors.map((s) => (
              <div
                key={s.id}
                className="mb-card"
                style={{ cursor: 'pointer', borderColor: s.id === activeSens.id ? 'var(--or)' : 'var(--ln)', padding: 12 }}
                onClick={() => setSelectedSensId(s.id)}
              >
                <small className="dim">{s.category}</small>
                <div style={{ fontWeight: 600, margin: '4px 0' }}>{s.name}</div>
                <small className="dim">{s.interfaces.join(' · ')}</small>
              </div>
            ))}
          </div>

          <section className="mb-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <small className="dim">{activeSens.category}</small>
                <h2 style={{ margin: 0 }}>{activeSens.name}</h2>
              </div>
              {activeSens.relatedBenchPartId && (
                <button type="button" className="pri" onClick={() => S.go('components', activeSens.relatedBenchPartId)}>
                  Open 3D Bench Model
                </button>
              )}
            </div>
            <table className="tb" style={{ marginTop: 10 }}>
              <tbody>
                <tr><th>Working Principle</th><td>{activeSens.workingPrinciple}</td></tr>
                <tr><th>Measurement Type &amp; Range</th><td>{activeSens.measurementType} · {activeSens.range}</td></tr>
                <tr><th>Accuracy &amp; Resolution</th><td>{activeSens.accuracy} · {activeSens.resolution}</td></tr>
                <tr><th>Operating Voltage</th><td>{activeSens.operatingVoltage}</td></tr>
                <tr><th>Supported Interfaces</th><td>{activeSens.outputSignal}</td></tr>
                <tr><th>Pinout &amp; Installation</th><td>{activeSens.pinout} {activeSens.installation}</td></tr>
                <tr><th>Calibration</th><td>{activeSens.calibration}</td></tr>
                <tr><th>Troubleshooting</th><td>{activeSens.troubleshooting}</td></tr>
                <tr><th>Safety</th><td>{activeSens.safety}</td></tr>
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
}

'use client';
import { useEffect, useMemo, useState } from 'react';
import {
  acknowledgePumpFault,
  createInitialPumpState,
  DEFAULT_PUMP_CONFIG,
  generateWaterPumpIno,
  levelPctToEchoUs,
  PUMP_LESSONS,
  PUMP_WIRING_TABLE,
  type PumpConfig,
  type PumpTestCaseResult,
  runPumpTestSuite,
  stepWaterPump,
} from '@/engine/deltav/waterPump';
import { download } from '@/platform/download';
import { useDeltaV } from '@/state/deltavStore';
import WaterTank3D from './WaterTank3D';

type Tab = 'sim' | 'code' | 'wiring' | 'lessons' | 'tests';

export default function WaterPumpProject() {
  const { setPage } = useDeltaV();
  const [tab, setTab] = useState<Tab>('sim');
  const [cfg, setCfg] = useState<PumpConfig>(DEFAULT_PUMP_CONFIG);
  const [state, setState] = useState(() => createInitialPumpState(30));
  const [simRunning, setSimRunning] = useState(true);

  // Fault & environment controls
  const [sensorConnected, setSensorConnected] = useState(true);
  const [invalidEcho, setInvalidEcho] = useState(false);
  const [wifiConnected, setWifiConnected] = useState(true);
  const [highHighCutoff, setHighHighCutoff] = useState(false);
  const [outflowLpm, setOutflowLpm] = useState(3);

  // Code editor
  const generatedIno = useMemo(() => generateWaterPumpIno(cfg), [cfg]);
  const [code, setCode] = useState(generatedIno);
  const [codeEdited, setCodeEdited] = useState(false);
  useEffect(() => { if (!codeEdited) setCode(generatedIno); }, [generatedIno, codeEdited]);

  // Lessons & tests
  const [lessonDay, setLessonDay] = useState(1);
  const [quizChoice, setQuizChoice] = useState<Record<number, number>>({});
  const [testResults, setTestResults] = useState<PumpTestCaseResult[] | null>(null);

  // Non-blocking 1s simulation tick
  useEffect(() => {
    if (!simRunning) return;
    const t = setInterval(() => {
      setState((prev) => {
        const echoUs = invalidEcho ? 30000 : levelPctToEchoUs(prev.waterLevelPct, cfg.emptyCm, cfg.fullCm);
        return stepWaterPump(prev, {
          dtMs: 1000,
          echoUs,
          sensorConnected,
          wifiConnected,
          highHighCutoff,
          outflowLpm,
          inflowLpm: 12,
        }, cfg);
      });
    }, 1000);
    return () => clearInterval(t);
  }, [simRunning, invalidEcho, sensorConnected, wifiConnected, highHighCutoff, outflowLpm, cfg]);

  const curLesson = PUMP_LESSONS[lessonDay - 1] ?? PUMP_LESSONS[0]!;

  return (
    <div className="page" style={{ maxWidth: 1260, margin: '0 auto' }}>
      <header className="ph">
        <div>
          <p className="dim">GridLab → IoT &amp; Embedded Systems Projects</p>
          <h1>Smart Water Tank Automation – ESP32 Automatic Water Pump Controller</h1>
        </div>
        <div className="dv-hero-actions">
          <button onClick={() => setPage('home')}>← GridLab Home</button>
        </div>
      </header>

      <div className="bar" style={{ marginBottom: 14, borderRadius: 6, border: '1px solid var(--ln)' }}>
        <button aria-current={tab === 'sim' ? 'page' : undefined} onClick={() => setTab('sim')}>3D Lab &amp; Wi-Fi Dashboard</button>
        <button aria-current={tab === 'code' ? 'page' : undefined} onClick={() => setTab('code')}>Arduino Code (.ino)</button>
        <button aria-current={tab === 'wiring' ? 'page' : undefined} onClick={() => setTab('wiring')}>Wiring &amp; Hardware</button>
        <button aria-current={tab === 'lessons' ? 'page' : undefined} onClick={() => setTab('lessons')}>15-Day Lessons</button>
        <button aria-current={tab === 'tests' ? 'page' : undefined} onClick={() => setTab('tests')}>Validation Tests (12)</button>
      </div>

      {tab === 'sim' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <WaterTank3D
              levelPct={state.waterLevelPct}
              pumping={state.pumping}
              relayOn={cfg.relayActiveHigh ? state.relayPinHigh : !state.relayPinHigh}
              sensorConnected={sensorConnected && !invalidEcho}
              fault={state.fault}
            />

            <div className="dv-sim-bar" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6, background: 'var(--p1)' }}>
              <button className="pri" onClick={() => setSimRunning(!simRunning)}>
                {simRunning ? '⏸ Pause Sim' : '▶ Start Sim'}
              </button>
              <button onClick={() => { setState(createInitialPumpState(30)); setSensorConnected(true); setInvalidEcho(false); setHighHighCutoff(false); }}>
                ↺ Reset Sim
              </button>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                Tank Level ({state.waterLevelPct}%):
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={state.waterLevelPct}
                  onChange={(e) => setState((p) => ({ ...p, waterLevelPct: Number(e.target.value) }))}
                />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                Drain ({outflowLpm} L/m):
                <input type="range" min={0} max={10} value={outflowLpm} onChange={(e) => setOutflowLpm(Number(e.target.value))} />
              </label>
            </div>

            <div style={{ padding: 12, border: '1px solid var(--ln)', borderRadius: 6, background: 'var(--p1)' }}>
              <b>Fault Injection &amp; Safety Interlocks</b>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
                <label className="ck"><input type="checkbox" checked={!sensorConnected} onChange={(e) => setSensorConnected(!e.target.checked)} />Disconnect Sensor</label>
                <label className="ck"><input type="checkbox" checked={invalidEcho} onChange={(e) => setInvalidEcho(e.target.checked)} />Invalid Echo (30,000 µs)</label>
                <label className="ck"><input type="checkbox" checked={!wifiConnected} onChange={(e) => setWifiConnected(!e.target.checked)} />Disconnect Wi-Fi</label>
                <label className="ck"><input type="checkbox" checked={highHighCutoff} onChange={(e) => setHighHighCutoff(e.target.checked)} />High-High Float Cutoff</label>
                {state.fault !== 'NONE' && (
                  <button className="pri" onClick={() => setState((p) => acknowledgePumpFault(p))}>Acknowledge Fault</button>
                )}
              </div>
            </div>

            <div style={{ padding: 12, border: '1px solid var(--ln)', borderRadius: 6, background: 'var(--p1)' }}>
              <b>Calibration (JSN-SR04T)</b>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 8 }}>
                <label>EMPTY_CM<input type="number" value={cfg.emptyCm} onChange={(e) => setCfg({ ...cfg, emptyCm: Number(e.target.value) })} /></label>
                <label>FULL_CM<input type="number" value={cfg.fullCm} onChange={(e) => setCfg({ ...cfg, fullCm: Number(e.target.value) })} /></label>
                <label>LOW %<input type="number" value={cfg.lowThresholdPct} onChange={(e) => setCfg({ ...cfg, lowThresholdPct: Number(e.target.value) })} /></label>
                <label>HIGH %<input type="number" value={cfg.highThresholdPct} onChange={(e) => setCfg({ ...cfg, highThresholdPct: Number(e.target.value) })} /></label>
              </div>
              <label className="ck" style={{ marginTop: 8 }}>
                <input type="checkbox" checked={cfg.relayActiveHigh} onChange={(e) => setCfg({ ...cfg, relayActiveHigh: e.target.checked })} />
                Relay Polarity: {cfg.relayActiveHigh ? 'Active-HIGH (HIGH = Pump ON)' : 'Active-LOW (LOW = Pump ON)'}
              </label>
            </div>
          </div>

          {/* RIGHT: Live Wi-Fi Web Dashboard + Serial Monitor */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ padding: 14, border: '1px solid #3b82f6', borderRadius: 8, background: '#0b1322' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <b>Live Wi-Fi Web Dashboard (Port 80)</b>
                <span className={state.wifiConnected ? 'dv-tag open' : 'dv-tag lock'}>
                  {state.wifiConnected ? `Wi-Fi: ${state.ipAddress}` : 'Wi-Fi Disconnected'}
                </span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#38bdf8' }}>
                {state.calculatedLevelPct !== null ? `${state.calculatedLevelPct}%` : 'FAULT'}
              </div>
              <div className="bar2" style={{ height: 14, margin: '6px 0 10px' }}>
                <b style={{ width: `${state.calculatedLevelPct ?? 0}%`, background: state.pumping ? '#22c55e' : '#38bdf8' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 13 }}>
                <span>Pump: <b style={{ color: state.pumping ? '#22c55e' : '#f8fafc' }}>{state.pumping ? 'ON (Running)' : 'OFF'}</b></span>
                <span>Relay (GPIO 27): <b>{state.relayPinHigh ? 'HIGH' : 'LOW'}</b></span>
                <span>Distance: <b>{state.measuredDistanceCm !== null ? `${state.measuredDistanceCm} cm` : 'Timeout'}</b></span>
                <span>Mode: <b>{state.mode}</b></span>
              </div>
              {state.fault !== 'NONE' && (
                <p className="note warn" style={{ marginTop: 8, fontSize: 12 }}>
                  <b>{state.fault}:</b> {state.faultMessage}
                </p>
              )}
              <div className="dv-hero-actions" style={{ marginTop: 10 }}>
                <button onClick={() => setState((p) => ({ ...p, mode: 'MANUAL_STOP', pumping: false }))}>
                  POST /pump/stop
                </button>
                <button className="pri" onClick={() => setState((p) => ({ ...acknowledgePumpFault(p), mode: 'AUTO' }))}>
                  POST /pump/auto
                </button>
              </div>
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', border: '1px solid var(--ln)', borderRadius: 6, overflow: 'hidden' }}>
              <div className="bar"><b>Serial Monitor (115200 baud)</b></div>
              <pre className="ser" style={{ minHeight: 220 }}>{state.serialLog.join('\n')}</pre>
            </div>
          </div>
        </div>
      )}

      {tab === 'code' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="dv-hero-actions">
            <button className="pri" onClick={() => download('esp32_water_pump_controller.ino', code)}>
              Download .ino
            </button>
            <button onClick={() => void navigator.clipboard?.writeText(code)}>Copy Code</button>
            <button onClick={() => { setCode(generatedIno); setCodeEdited(false); }}>Reset to Generated</button>
          </div>
          <p className="dim" style={{ margin: 0, fontSize: 13 }}>
            Hardware Compilation: Open the downloaded <code>.ino</code> in Arduino IDE (ESP32 Core 3.x), select <b>DOIT ESP32 DEVKIT V1</b>, and upload over USB. Simulation does not flash physical hardware.
          </p>
          <textarea
            value={code}
            onChange={(e) => { setCode(e.target.value); setCodeEdited(true); }}
            style={{ width: '100%', minHeight: 460, fontFamily: 'var(--m)', fontSize: 13, background: '#0b1322', color: '#e2e8f0', padding: 12, borderRadius: 6, border: '1px solid var(--ln)' }}
          />
        </div>
      )}

      {tab === 'wiring' && (
        <div>
          <h2>ESP32 Pin Configuration</h2>
          <table>
            <thead><tr><th>ESP32 Pin</th><th>Connected Component</th><th>Engineering Note</th></tr></thead>
            <tbody>
              {PUMP_WIRING_TABLE.map((r) => (
                <tr key={r.esp32}><td><b>{r.esp32}</b></td><td>{r.component}</td><td>{r.note}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="note warn" style={{ marginTop: 12 }}>
            <b>Important Hardware Safety:</b> Use a 12V DC pump for initial testing. Never connect 5V ECHO directly to ESP32 GPIO 19 (use a 1kΩ + 2kΩ voltage divider). Any future 230V AC pump requires a properly rated contactor, MCB/RCCB protection, earthing, and qualified installation.
          </p>
        </div>
      )}

      {tab === 'lessons' && (
        <div className="split" style={{ minHeight: 460 }}>
          <aside>
            <ol className="lst days">
              {PUMP_LESSONS.map((l) => (
                <li key={l.day}>
                  <button aria-current={l.day === lessonDay} onClick={() => setLessonDay(l.day)}>
                    <i>{l.day}</i>
                    <span>{l.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </aside>
          <article className="les">
            <h1>Day {curLesson.day}: {curLesson.title}</h1>
            <h2>Theory</h2>
            <p>{curLesson.theory}</p>
            <h2>Practical Task</h2>
            <p>{curLesson.practicalTask}</p>
            <h2>Quick Quiz</h2>
            <fieldset>
              <legend>{curLesson.quizQuestion}</legend>
              {curLesson.quizOptions.map((opt, idx) => {
                const chosen = quizChoice[curLesson.day];
                const cls = chosen === undefined ? '' : idx === curLesson.correctIndex ? 'yes' : chosen === idx ? 'no' : '';
                return (
                  <label key={opt} className={cls}>
                    <input type="radio" name={`pl-${curLesson.day}`} checked={chosen === idx} onChange={() => setQuizChoice({ ...quizChoice, [curLesson.day]: idx })} />
                    {opt}
                  </label>
                );
              })}
            </fieldset>
          </article>
        </div>
      )}

      {tab === 'tests' && (
        <div>
          <div className="dv-hero-actions" style={{ marginBottom: 12 }}>
            <button className="pri" onClick={() => setTestResults(runPumpTestSuite())}>Run All 12 Validation Tests</button>
          </div>
          {testResults && (
            <table>
              <thead><tr><th>#</th><th>Test Case</th><th>Status</th><th>Expected</th><th>Actual</th></tr></thead>
              <tbody>
                {testResults.map((t) => (
                  <tr key={t.id}>
                    <td>{t.id}</td>
                    <td><b>{t.name}</b></td>
                    <td><span className={`dv-tag ${t.passed ? 'open' : 'lock'}`}>{t.passed ? 'PASS' : 'FAIL'}</span></td>
                    <td>{t.expected}</td>
                    <td>{t.actual}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

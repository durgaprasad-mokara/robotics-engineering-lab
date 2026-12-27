'use client';
import Editor from '@monaco-editor/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BOARD_PROFILES,
  createStarterEmbeddedProjects,
  EMBEDDED_LESSONS,
  generateEmbeddedFromPrompt,
  validateEmbeddedCode,
  type BoardId,
  type EmbeddedProject,
  type GeneratedPackage,
} from '@/engine/embeddedStudio';
import { download } from '@/platform/download';
import { useApp } from '@/state/store';
import { copy } from './bits';

type StudioTab = 'home' | 'generator' | 'ide' | 'hardware' | 'devices' | 'learn' | 'projects';

const SAMPLE_PROMPTS = [
  'Create an automatic water-level controller using ESP32',
  'Build a motor speed control system using ESP32',
  'Connect an RS485 Modbus energy meter to Raspberry Pi',
  'What is PWM? Explain with Arduino code',
];

export default function EmbeddedStudioView() {
  const { progress } = useApp();
  const S = useApp.getState();

  const [tab, setTab] = useState<StudioTab>('home');
  const [projects, setProjects] = useState<EmbeddedProject[]>(() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('ev_embedded_projects') : null;
      if (raw) {
        const parsed = JSON.parse(raw) as EmbeddedProject[];
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch { /* ignore */ }
    return createStarterEmbeddedProjects();
  });
  const [activeProjId, setActiveProjId] = useState<string>(projects[0]?.id ?? 'emb-p1');
  const activeProj = projects.find((p) => p.id === activeProjId) ?? projects[0]!;
  const [activeFileIdx, setActiveFileIdx] = useState(0);

  // AI Topic-to-Code Generator state
  const [prompt, setPrompt] = useState(SAMPLE_PROMPTS[0]!);
  const [genBoard, setGenBoard] = useState<BoardId | 'auto'>('auto');
  const [pkg, setPkg] = useState<GeneratedPackage>(() => generateEmbeddedFromPrompt(SAMPLE_PROMPTS[0]!, 'esp32-devkit-v1'));

  // Device Manager (Web Serial) state
  const [port, setPort] = useState<any>(null);
  const [baud, setBaud] = useState(115200);
  const [devLog, setDevLog] = useState('');
  const [devErr, setDevErr] = useState('');
  const [confirmUpload, setConfirmUpload] = useState(false);
  const serialStop = useRef(false);

  // Learning Path state
  const activeLesson = EMBEDDED_LESSONS.find((l) => l.id === progress.lastEmbeddedLesson) ?? EMBEDDED_LESSONS[0]!;
  const [quizAns, setQuizAns] = useState<Record<number, number>>({});
  const [quizDone, setQuizDone] = useState(false);

  // Project rename/delete state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    try { localStorage.setItem('ev_embedded_projects', JSON.stringify(projects)); } catch { /* ignore */ }
  }, [projects]);

  useEffect(() => { setQuizAns({}); setQuizDone(false); }, [activeLesson.id]);

  const activeFile = activeProj.files[activeFileIdx] ?? activeProj.files[0]!;
  const activeBoard = BOARD_PROFILES.find((b) => b.id === activeProj.boardId) ?? BOARD_PROFILES[0]!;
  const findings = useMemo(() => validateEmbeddedCode(activeFile?.content ?? '', activeProj.boardId), [activeFile?.content, activeProj.boardId]);

  const updateActiveFile = (content: string) => {
    setProjects((prev) => prev.map((p) => {
      if (p.id !== activeProj.id) return p;
      const files = p.files.map((f, i) => (i === activeFileIdx ? { ...f, content } : f));
      return { ...p, files, updated: Date.now() };
    }));
  };

  const runGenerator = (customPrompt?: string) => {
    const q = (customPrompt ?? prompt).trim() || SAMPLE_PROMPTS[0]!;
    const result = generateEmbeddedFromPrompt(q, genBoard === 'auto' ? undefined : genBoard);
    setPkg(result);
    S.say(`Generated ${result.title} for ${result.boardId}.`);
  };

  const loadGeneratedIntoIde = () => {
    const id = `emb-${Date.now().toString(36)}`;
    const next: EmbeddedProject = {
      id,
      name: pkg.title,
      boardId: pkg.boardId,
      stage: 'Coding',
      files: pkg.files,
      updated: Date.now(),
    };
    setProjects((prev) => [next, ...prev]);
    setActiveProjId(id);
    setActiveFileIdx(0);
    setTab('ide');
    S.say('Loaded generated project into Code IDE.');
  };

  const connectSerial = async () => {
    setDevErr('');
    const nav = typeof navigator === 'undefined' ? null : (navigator as any).serial;
    if (!nav) { setDevErr('Web Serial is not supported in this browser. Use Chrome or Edge on desktop.'); return; }
    try {
      const p = await nav.requestPort();
      await p.open({ baudRate: baud });
      setPort(p);
      serialStop.current = false;
      const dec = new TextDecoder();
      while (p.readable && !serialStop.current) {
        const rd = p.readable.getReader();
        try {
          for (;;) {
            const { value, done } = await rd.read();
            if (done) break;
            setDevLog((prev) => (prev + dec.decode(value, { stream: true })).slice(-15000));
          }
        } catch {
          setDevErr('Device disconnected.');
          break;
        } finally {
          rd.releaseLock();
        }
      }
      setPort(null);
    } catch (e: any) {
      setDevErr(e?.name === 'NotFoundError' ? 'No serial port selected.' : 'Could not open serial port.');
    }
  };

  const disconnectSerial = async () => {
    serialStop.current = true;
    try { await port?.close(); } catch { /* ignore */ }
    setPort(null);
  };

  const doneMap = progress.embeddedDone ?? {};
  const quizMap = progress.embeddedQuiz ?? {};
  const doneCount = EMBEDDED_LESSONS.filter((l) => doneMap[l.id]).length;

  return (
    <div className="page rob-wrap">
      <header className="ph">
        <div>
          <h1>Embedded Systems Studio</h1>
          <p className="dim">Topic → AI Design → Multi-File Code → Validation → Simulation → Physical Device</p>
        </div>
        <div className="qs">
          {([
            ['home', 'Studio Home'],
            ['generator', 'AI Topic-to-Code'],
            ['ide', 'Code IDE'],
            ['hardware', 'Boards & Simulator'],
            ['devices', 'Device Manager'],
            ['learn', `Learning (${doneCount}/${EMBEDDED_LESSONS.length})`],
            ['projects', `Projects (${projects.length})`],
          ] as [StudioTab, string][]).map(([k, label]) => (
            <button key={k} className={tab === k ? 'pri' : ''} onClick={() => setTab(k)}>{label}</button>
          ))}
        </div>
      </header>

      {tab === 'home' && (
        <div>
          <section className="rob-card">
            <h2 style={{ marginTop: 0 }}>AI Topic-to-Code Studio</h2>
            <p className="dim">Enter any embedded systems concept or project requirement to generate architecture, pin mapping, code, and validation checks.</p>
            <form className="ask" style={{ padding: '6px 0', border: 0 }} onSubmit={(e) => { e.preventDefault(); runGenerator(); setTab('generator'); }}>
              <input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g., Create an automatic water-level controller using ESP32" aria-label="Embedded topic or project prompt" />
              <button className="pri">Generate Project →</button>
            </form>
            <div className="qs">
              {SAMPLE_PROMPTS.map((sp) => (
                <button key={sp} onClick={() => { setPrompt(sp); runGenerator(sp); setTab('generator'); }}>{sp}</button>
              ))}
            </div>
          </section>

          <section className="dv-stats-bar">
            <div className="dv-stat"><b>{BOARD_PROFILES.length} Boards</b><span>ESP32, Arduino, STM32, Pico, RPi 5</span></div>
            <div className="dv-stat"><b>{projects.length} Projects</b><span>Saved Embedded Workspaces</span></div>
            <div className="dv-stat"><b>{doneCount} / {EMBEDDED_LESSONS.length}</b><span>Learning Path Modules</span></div>
            <div className="dv-stat"><b>{activeBoard.name}</b><span>Active IDE Target ({activeBoard.logicV})</span></div>
          </section>

          <div className="two">
            <section className="rob-card">
              <h3>Active Project: {activeProj.name}</h3>
              <p className="dim">Board: {activeBoard.name} · Stage: {activeProj.stage} · Files: {activeProj.files.map((f) => f.path).join(', ')}</p>
              <div className="qs">
                <button className="pri" onClick={() => setTab('ide')}>Open in Code IDE</button>
                <button onClick={() => S.go('bench')}>Open 3D Bench Simulator</button>
              </div>
            </section>
            <section className="rob-card">
              <h3>Recommended Next Lesson</h3>
              <p><b>{activeLesson.title}</b> ({activeLesson.level})</p>
              <p className="dim">{activeLesson.definition}</p>
              <button className="pri" onClick={() => setTab('learn')}>Continue Learning →</button>
            </section>
          </div>
        </div>
      )}

      {tab === 'generator' && (
        <div>
          <section className="rob-card">
            <form className="ask" style={{ padding: 0, border: 0 }} onSubmit={(e) => { e.preventDefault(); runGenerator(); }}>
              <input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Describe your embedded topic or hardware project…" aria-label="Project prompt" />
              <select aria-label="Target Board" value={genBoard} onChange={(e) => setGenBoard(e.target.value as BoardId | 'auto')} style={{ maxWidth: 200 }}>
                <option value="auto">Auto-Select Board</option>
                {BOARD_PROFILES.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <button className="pri">Generate</button>
              <button type="button" onClick={loadGeneratedIntoIde}>Load into Code IDE →</button>
            </form>
          </section>

          <div className="two">
            <section className="rob-card">
              <h3>A. Requirement Analysis — {pkg.title}</h3>
              <ul>{pkg.requirementAnalysis.map((r) => <li key={r}>{r}</li>)}</ul>
              <h3>B. Hardware &amp; Pin Mapping</h3>
              <table className="tb">
                <thead><tr><th>Signal</th><th>Pin</th><th>Notes</th></tr></thead>
                <tbody>{pkg.pinMapping.map((m) => <tr key={m.signal}><th>{m.signal}</th><td>{m.pin}</td><td className="dim">{m.notes}</td></tr>)}</tbody>
              </table>
              <p className="dim" style={{ fontSize: 13 }}><b>Power Budget:</b> {pkg.powerBudget}</p>
            </section>

            <section className="rob-card">
              <h3>C. Generated Files ({pkg.files.map((f) => f.path).join(', ')})</h3>
              <pre className="ser" style={{ maxHeight: 260 }}>{pkg.files[0]?.content}</pre>
              <h3 style={{ marginTop: 10 }}>D. Line-by-Line Explanation</h3>
              <ul>{pkg.lineByLine.map((l) => <li key={l}>{l}</li>)}</ul>
            </section>
          </div>

          <div className="two">
            <section className="rob-card">
              <h3>E. Build &amp; Execution</h3>
              <pre className="ser">{pkg.buildCommands.join('\n')}</pre>
              <p style={{ marginTop: 8 }}><b>Expected Serial Output:</b></p>
              <pre className="ser">{pkg.expectedSerial}</pre>
            </section>
            <section className="rob-card">
              <h3>F. Troubleshooting &amp; Safety</h3>
              <ul>{pkg.troubleshooting.map((t) => <li key={t}>{t}</li>)}</ul>
              <p className="safe">{pkg.safety.join(' ')}</p>
            </section>
          </div>
        </div>
      )}

      {tab === 'ide' && (
        <div className="emb-ide">
          <aside className="rob-sidebar">
            <div className="bar">
              <strong style={{ fontSize: 12 }}>PROJECT EXPLORER</strong>
            </div>
            <div className="pad" style={{ borderBottom: '1px solid var(--ln)' }}>
              <label style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>Target Board</label>
              <select
                aria-label="IDE Target Board"
                value={activeProj.boardId}
                onChange={(e) => setProjects((prev) => prev.map((p) => (p.id === activeProj.id ? { ...p, boardId: e.target.value as BoardId } : p)))}
                style={{ width: '100%' }}
              >
                {BOARD_PROFILES.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.logicV})</option>)}
              </select>
            </div>
            <div className="scr" style={{ padding: 8 }}>
              <div className="rob-mod-title">Files</div>
              {activeProj.files.map((f, idx) => (
                <button key={f.path} className={`rob-lsn-btn ${idx === activeFileIdx ? 'on' : ''}`} onClick={() => setActiveFileIdx(idx)}>
                  {f.path}
                </button>
              ))}
              <button
                className="wb-mini"
                style={{ marginTop: 6, width: '100%' }}
                onClick={() => {
                  const path = `src/helper_${activeProj.files.length}.h`;
                  setProjects((prev) => prev.map((p) => (p.id === activeProj.id ? { ...p, files: [...p.files, { path, language: 'cpp', content: '// Helper header\n#pragma once\n' }] } : p)));
                  setActiveFileIdx(activeProj.files.length);
                }}
              >
                + Add Header File
              </button>
              <div className="rob-mod-title" style={{ marginTop: 14 }}>Board Specs</div>
              <p className="dim" style={{ fontSize: 12 }}>{activeBoard.arch} · {activeBoard.processor} · {activeBoard.flash} · {activeBoard.ram}</p>
            </div>
          </aside>

          <section className="rob-card" style={{ margin: 0, display: 'flex', flexDirection: 'column', minHeight: 540 }}>
            <div className="bar" style={{ padding: '6px 0' }}>
              <strong>{activeProj.name} — {activeFile?.path}</strong>
              <span className="sp" />
              <button className="wb-mini" onClick={async () => S.say((await copy(activeFile?.content ?? '')) ? 'Copied code.' : 'Copy blocked.')}>Copy</button>
              <button className="wb-mini" onClick={() => void download(activeFile?.path.split('/').pop() || 'main.cpp', activeFile?.content ?? '')}>Download</button>
              <button className="pri wb-mini" onClick={() => setTab('devices')}>Device / Upload →</button>
            </div>
            <div style={{ flex: 1, minHeight: 340, border: '1px solid var(--ln)', borderRadius: 6, overflow: 'hidden' }}>
              <Editor
                language={activeFile?.language === 'python' ? 'python' : activeFile?.language === 'ini' ? 'ini' : 'cpp'}
                theme="vs-dark"
                value={activeFile?.content ?? ''}
                onChange={(v) => updateActiveFile(v ?? '')}
                options={{ minimap: { enabled: false }, fontSize: 13.5, automaticLayout: true, scrollBeyondLastLine: false, tabSize: 2 }}
              />
            </div>
            <div style={{ marginTop: 10 }}>
              <h3 style={{ marginBottom: 6 }}>Static Validation &amp; Pin Checks ({activeBoard.name})</h3>
              {findings.map((f, i) => (
                <p key={i} className={`note ${f.severity === 'error' ? 'bad' : f.severity === 'warning' ? 'warn' : ''}`} style={{ borderRadius: 4, marginBottom: 4 }}>
                  <b>{f.severity.toUpperCase()}:</b> {f.message}
                </p>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'hardware' && (
        <div>
          <section className="rob-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ margin: 0 }}>Hardware Profiles &amp; Virtual Circuit Simulator</h2>
              <p className="dim" style={{ margin: 0 }}>Compare MCU electrical specs or open the interactive 3D Bench to wire LEDs, resistors, sensors, and relays.</p>
            </div>
            <button className="pri" onClick={() => S.go('bench')}>Open 3D Hardware Simulator →</button>
          </section>
          <div className="dv-lab-grid">
            {BOARD_PROFILES.map((b) => (
              <div key={b.id} className="dv-lab-card">
                <div className="dv-lab-top">
                  <h3>{b.name}</h3>
                  <span className="dv-tag open">{b.logicV}</span>
                </div>
                <small>{b.arch} · {b.processor}</small>
                <p style={{ fontSize: 12 }}><b>GPIO:</b> {b.gpioCount} · <b>ADC:</b> {b.adcChannels} · <b>PWM:</b> {b.pwmChannels}</p>
                <p style={{ fontSize: 12 }}><b>Memory:</b> {b.flash} Flash / {b.ram}</p>
                <p style={{ fontSize: 12 }}><b>Interfaces:</b> {b.interfaces.join(', ')}</p>
                <p className="dim" style={{ fontSize: 12 }}>{b.notes}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'devices' && (
        <div className="two">
          <section className="rob-card">
            <h3>Physical Device Connection (Web Serial)</h3>
            <p className="dim">Connect a physical ESP32, Arduino, or STM32 over USB to inspect live Serial output. Browser apps cannot flash firmware directly without a local toolchain (PlatformIO / Arduino IDE).</p>
            <div className="qs">
              <label>Baud: <select value={baud} disabled={!!port} onChange={(e) => setBaud(+e.target.value)} style={{ width: 'auto' }}>{[9600, 57600, 115200, 921600].map((b) => <option key={b}>{b}</option>)}</select></label>
              {port ? <button className="dng" onClick={() => void disconnectSerial()}>Disconnect</button> : <button className="pri" onClick={() => void connectSerial()}>Connect USB Device</button>}
              <button onClick={() => setConfirmUpload(true)}>Firmware Upload Guide</button>
            </div>
            {devErr && <p className="note warn">{devErr}</p>}
            {confirmUpload && (
              <div className="rob-card" style={{ background: '#172033', marginTop: 10 }}>
                <strong>Confirm Local Firmware Upload ({activeBoard.name})</strong>
                <p className="dim" style={{ fontSize: 13 }}>Download your source code from the Code IDE and flash using your local toolchain (`pio run -t upload` or Arduino IDE) after verifying wiring and power limits.</p>
                <div className="qs">
                  <button className="pri" onClick={() => { void download(activeFile?.path.split('/').pop() || 'main.cpp', activeFile?.content ?? ''); setConfirmUpload(false); }}>Download Source &amp; Close</button>
                  <button onClick={() => setConfirmUpload(false)}>Cancel</button>
                </div>
              </div>
            )}
          </section>
          <section className="rob-card">
            <h3>Live Device Serial Monitor</h3>
            <pre className="ser" style={{ minHeight: 220, maxHeight: 340 }}>{devLog || 'Connect a USB board to view live hardware serial logs.'}</pre>
            <button className="wb-mini" style={{ marginTop: 8 }} disabled={!devLog} onClick={() => setDevLog('')}>Clear Monitor</button>
          </section>
        </div>
      )}

      {tab === 'learn' && (
        <div className="rob-split">
          <aside className="rob-sidebar">
            <div className="bar"><strong style={{ fontSize: 12 }}>EMBEDDED LEARNING PATH</strong></div>
            <div className="scr" style={{ padding: 8 }}>
              {EMBEDDED_LESSONS.map((l) => (
                <button key={l.id} className={`rob-lsn-btn ${l.id === activeLesson.id ? 'on' : ''}`} onClick={() => S.setLastEmbeddedLesson(l.id)}>
                  <span>{doneMap[l.id] ? '✓ ' : ''}{l.title}</span>
                  <small>{l.level}</small>
                </button>
              ))}
            </div>
          </aside>
          <article className="rob-main">
            <div className="rob-card">
              <div className="ph">
                <div>
                  <span className="wb-cat-pill">{activeLesson.level}</span>
                  <h2 style={{ margin: '4px 0' }}>{activeLesson.title}</h2>
                </div>
                <button className={doneMap[activeLesson.id] ? 'ok' : 'pri'} onClick={() => S.toggleEmbeddedLesson(activeLesson.id)}>
                  {doneMap[activeLesson.id] ? '✓ Completed' : 'Mark Complete'}
                </button>
              </div>
              <p><b>Definition:</b> {activeLesson.definition}</p>
              <p><b>Beginner Explanation:</b> {activeLesson.beginnerExplanation}</p>
              <p><b>Engineering Explanation:</b> {activeLesson.engineeringExplanation}</p>
              {activeLesson.code && <pre className="ser">{activeLesson.code}</pre>}
              {activeLesson.expectedOutput && <p style={{ marginTop: 8 }}><b>Expected Output:</b> {activeLesson.expectedOutput}</p>}
              <h3>Troubleshooting</h3>
              <ul>{activeLesson.troubleshooting.map((t) => <li key={t}>{t}</li>)}</ul>
              <h3>5-Question Check {quizMap[activeLesson.id] !== undefined && <span className="dv-tag open">Best: {quizMap[activeLesson.id]}%</span>}</h3>
              {activeLesson.mcqs.map((m, idx) => (
                <fieldset key={idx}>
                  <legend>{idx + 1}. {m.q}</legend>
                  {m.options.map((opt, oi) => (
                    <label key={oi} className={quizDone ? (oi === m.correct ? 'yes' : quizAns[idx] === oi ? 'no' : '') : ''}>
                      <input type="radio" name={`emb-q-${activeLesson.id}-${idx}`} checked={quizAns[idx] === oi} onChange={() => setQuizAns((p) => ({ ...p, [idx]: oi }))} />
                      <span>{opt}</span>
                    </label>
                  ))}
                  {quizDone && <p className="dim" style={{ fontSize: 13 }}>{m.why}</p>}
                </fieldset>
              ))}
              <button
                className="pri"
                style={{ marginTop: 10 }}
                onClick={() => {
                  let c = 0;
                  activeLesson.mcqs.forEach((m, i) => { if (quizAns[i] === m.correct) c++; });
                  setQuizDone(true);
                  S.recordEmbeddedQuiz(activeLesson.id, Math.round((c / activeLesson.mcqs.length) * 100));
                }}
              >
                Submit Quiz
              </button>
            </div>
          </article>
        </div>
      )}

      {tab === 'projects' && (
        <div>
          <div className="qs" style={{ marginBottom: 14 }}>
            <button
              className="pri"
              onClick={() => {
                const id = `emb-${Date.now().toString(36)}`;
                const g = generateEmbeddedFromPrompt('ESP32 GPIO starter', 'esp32-devkit-v1');
                setProjects((prev) => [{ id, name: `New Project ${prev.length + 1}`, boardId: 'esp32-devkit-v1', stage: 'Idea', files: g.files, updated: Date.now() }, ...prev]);
                setActiveProjId(id);
                setTab('ide');
              }}
            >
              + Create New Embedded Project
            </button>
          </div>
          <div className="dv-lab-grid">
            {projects.map((p) => (
              <div key={p.id} className="dv-lab-card">
                <div className="dv-lab-top">
                  <h3>{p.name}</h3>
                  <span className={`dv-tag ${p.id === activeProj.id ? 'open' : ''}`}>{p.stage}</span>
                </div>
                <small>{p.boardId} · {p.files.length} file(s)</small>
                <div className="qs">
                  <button className="pri" onClick={() => { setActiveProjId(p.id); setActiveFileIdx(0); setTab('ide'); }}>Open IDE</button>
                  <button onClick={() => {
                    const copyProj: EmbeddedProject = { ...structuredClone(p), id: `emb-${Date.now().toString(36)}`, name: `${p.name} (Copy)`, updated: Date.now() };
                    setProjects((prev) => [copyProj, ...prev]);
                  }}>Duplicate</button>
                  <button onClick={() => void download(`${p.name.replace(/\s+/g, '_')}.json`, JSON.stringify(p, null, 2))}>Export</button>
                  {projects.length > 1 && (confirmDeleteId === p.id
                    ? <button className="dng" onClick={() => { setProjects((prev) => prev.filter((x) => x.id !== p.id)); setConfirmDeleteId(null); }}>Confirm Delete</button>
                    : <button className="dng" onClick={() => setConfirmDeleteId(p.id)}>Delete</button>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

'use client';
import { useMemo, useState } from 'react';
import { generateModbusClientCode, type CodeTarget } from '@/engine/modbus/codegen';
import { MODBUS_CURRICULUM } from '@/engine/modbus/curriculum';
import { exportProjectJson, importProjectJson } from '@/engine/modbus/projects';
import type {
  ConnectionStatus,
  ConnectionTransportKind,
  DecodedReading,
  ModbusProject,
  ModbusSectionId,
  PacketCapture,
} from '@/engine/modbus/types';
import { download } from '@/platform/download';
import { copy } from '../bits';

interface Props {
  section: ModbusSectionId;
  projects: ModbusProject[];
  project: ModbusProject;
  transportKind: ConnectionTransportKind;
  connStatus: ConnectionStatus;
  isPolling: boolean;
  readings: Record<string, DecodedReading>;
  history: DecodedReading[];
  packets: PacketCapture[];
  onGoSection: (s: ModbusSectionId) => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string) => void;
  onRenameProject: (name: string) => void;
  onDuplicateProject: () => void;
  onArchiveProject: () => void;
  onDeleteProject: (id: string) => void;
  onImportProject: (p: ModbusProject) => void;
  onUpdateProject: (patch: Partial<ModbusProject>) => void;
  onReadAllOnce: () => Promise<void>;
  onTogglePolling: () => void;
}

const AI_QUICK_PROMPTS = [
  'Why is my Modbus device not responding?',
  'What is the difference between FC03 and FC04?',
  'Why am I receiving a CRC error?',
  'How do I convert 40101 into a protocol address?',
  'Is my byte order (ABCD/CDAB) correct?',
];

export default function ModbusMonitorPanel({
  section,
  projects,
  project,
  transportKind,
  connStatus,
  isPolling,
  readings,
  history,
  packets,
  onGoSection,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDuplicateProject,
  onArchiveProject,
  onDeleteProject,
  onImportProject,
  onUpdateProject,
  onReadAllOnce,
  onTogglePolling,
}: Props) {
  const [newProjName, setNewProjName] = useState('');
  const [renameVal, setRenameVal] = useState(project.name);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [codeTarget, setCodeTarget] = useState<CodeTarget>('python');
  const [aiInput, setAiInput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const isConnected = connStatus === 'connected' || connStatus === 'reading';
  const readingList = project.registers.map((r) => readings[r.id]).filter(Boolean) as DecodedReading[];

  const generatedCode = useMemo(() => generateModbusClientCode(project, codeTarget), [project, codeTarget]);

  const exportReadingsCsv = () => {
    const header = 'timestamp,slave_id,parameter,ref,offset,quality,raw_hex,decoded,engineering,unit,error\n';
    const rows = history.map((r) =>
      [
        new Date(r.timestamp).toISOString(),
        r.slaveId,
        `"${r.parameter.replace(/"/g, '""')}"`,
        r.registerReference,
        r.protocolAddress,
        r.quality,
        r.rawHex,
        r.decodedValue ?? '',
        r.engineeringValue ?? '',
        r.unit,
        `"${(r.errorMessage ?? '').replace(/"/g, '""')}"`,
      ].join(','),
    );
    download(`${project.name.replace(/\s+/g, '_')}_readings.csv`, header + rows.join('\n'));
  };

  const exportReadingsJson = () => {
    download(`${project.name.replace(/\s+/g, '_')}_readings.json`, JSON.stringify(history, null, 2));
  };

  const askModbusAi = async (customQ?: string) => {
    const q = (customQ ?? aiInput).trim();
    if (!q || aiBusy) return;
    setAiInput('');
    const nextHist = [...project.aiHistory, { role: 'user' as const, content: q, at: Date.now() }];
    onUpdateProject({ aiHistory: nextHist });
    setAiBusy(true);

    const ctxSummary = JSON.stringify({
      projectName: project.name,
      deviceName: project.deviceName,
      verificationStatus: project.verificationStatus,
      protocol: project.protocol,
      transport: transportKind,
      connectionStatus: connStatus,
      serial: project.serial,
      slaveId: project.slaveId,
      addressConvention: project.addressConvention,
      registers: project.registers.slice(0, 12),
      latestReadings: readingList.slice(0, 12),
      recentErrors: packets.filter((p) => p.status !== 'ok').slice(0, 5),
    });

    let answer = '';
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system:
            'You are an Industrial Modbus Engineering Assistant. Use ONLY the provided project context and official Modbus specifications. Distinguish verified facts from assumptions. NEVER invent register addresses, device specs, or fake live readings. Never suggest unconfirmed write commands.',
          context: ctxSummary,
          messages: nextHist.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      if (res.ok && res.body) {
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          answer += dec.decode(value, { stream: true });
        }
      }
    } catch { /* fallback below */ }

    if (!answer.trim()) {
      const low = q.toLowerCase();
      if (low.includes('not responding') || low.includes('timeout')) {
        answer = `**Troubleshooting No Response (Current status: ${connStatus.toUpperCase()})**\n1. Confirm physical interface: USB-to-RS485 A/B polarity (try swapping A & B if needed).\n2. Verify serial framing matches your device manual (currently **${project.serial.baudRate} bps ${project.serial.dataBits}${project.serial.parity[0]!.toUpperCase()}${project.serial.stopBits}**).\n3. Confirm Slave ID **${project.slaveId}** is correct and no duplicate IDs exist on the bus.`;
      } else if (low.includes('fc03') || low.includes('fc04')) {
        answer = `**FC03 vs FC04:**\n- **FC03 (0x03)**: Read Holding Registers (4xxxx, Read/Write configuration & parameters).\n- **FC04 (0x04)**: Read Input Registers (3xxxx, Read-Only sensor measurements).\nYour active device profile (**${project.deviceName}**) uses ${project.registers[0]?.functionCode === 0x04 ? 'FC04' : 'FC03'} for its first register.`;
      } else if (low.includes('crc')) {
        answer = `**CRC-16/MODBUS Errors:**\nA CRC mismatch means corrupted bytes arrived on the serial line. Check:\n1. Baud rate, parity, and stop bits match the slave.\n2. Twisted-pair RS485 cable and 120Ω termination at bus ends only.\n3. Galvanic isolation / common reference ground.`;
      } else if (low.includes('40101') || low.includes('address')) {
        answer = `**Address Conversion:**\nIn 1-based Modicon notation, Holding Register **40101** = \`40101 − 40001 = 100\` (0x0064) zero-based protocol offset. Your project is currently set to **${project.addressConvention}**.`;
      } else {
        answer = `**Active Project Context (${project.name}):**\n- Protocol: **${project.protocol.toUpperCase()}** | Slave ID: **${project.slaveId}** | Status: **${connStatus.toUpperCase()}**\n- Serial: **${project.serial.baudRate} ${project.serial.dataBits}${project.serial.parity[0]!.toUpperCase()}${project.serial.stopBits}**\n- Registers mapped: **${project.registers.length}** (${project.verificationStatus}).\nConnect to hardware or open Packet Analyzer to inspect raw TX/RX frames.`;
      }
    }

    onUpdateProject({ aiHistory: [...nextHist, { role: 'assistant', content: answer, at: Date.now() }] });
    setAiBusy(false);
  };

  // Numeric SVG Trend Chart for Live Data Dashboard
  const numericParams = project.registers.filter((r) => r.dataType !== 'ASCII' && r.dataType !== 'BOOL').slice(0, 4);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* MODBUS HOME DASHBOARD */}
      {section === 'modbus_home' && (
        <>
          <section className="mb-kpi-grid">
            <div className="mb-kpi"><b>{projects.filter((p) => !p.archived).length}</b><span>Saved Modbus Projects</span></div>
            <div className="mb-kpi"><b>{isConnected ? 1 : 0}</b><span>Connected Devices</span></div>
            <div className="mb-kpi"><b>{project.registers.length}</b><span>Configured Registers</span></div>
            <div className="mb-kpi"><b style={{ color: 'var(--ok)' }}>{packets.filter((p) => p.status === 'ok').length}</b><span>Successful Reads</span></div>
            <div className="mb-kpi"><b style={{ color: 'var(--red)' }}>{packets.filter((p) => p.status !== 'ok').length}</b><span>Communication Errors</span></div>
          </section>

          <div className="mb-grid-2">
            <section className="mb-card">
              <h2 style={{ margin: '0 0 8px' }}>Latest Device Readings {transportKind === 'simulated' && <span className="mb-badge warn">SIMULATED</span>}</h2>
              {readingList.length === 0 ? (
                <p className="dim">No live readings yet. Connect a device (or [SIMULATED] bus) and click Read Once in Register Monitor.</p>
              ) : (
                <table className="tb">
                  <thead><tr><th>Parameter</th><th>Value</th><th>Quality</th><th>Time</th></tr></thead>
                  <tbody>
                    {readingList.slice(0, 6).map((r) => (
                      <tr key={r.registerId}>
                        <td>{r.parameter}</td>
                        <td><strong>{r.engineeringValue !== null ? `${r.engineeringValue} ${r.unit}` : '—'}</strong></td>
                        <td><span className={`mb-badge ${r.quality === 'valid' ? 'ok' : 'bad'}`}>{r.quality}</span></td>
                        <td><small className="dim">{new Date(r.timestamp).toLocaleTimeString()}</small></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <button type="button" className="pri" onClick={() => onGoSection('usb_connection')}>Connect USB Device</button>
                <button type="button" onClick={() => onGoSection('register_monitor')}>Open Register Monitor</button>
              </div>
            </section>

            <section className="mb-card">
              <h2 style={{ margin: '0 0 8px' }}>Recent Projects &amp; Recommended Learning</h2>
              <ul className="lst">
                {projects.slice(0, 4).map((p) => (
                  <li key={p.id}>
                    <button type="button" aria-current={p.id === project.id ? 'true' : undefined} onClick={() => onSelectProject(p.id)}>
                      <span style={{ flex: 1 }}>
                        <strong>{p.name}</strong>
                        <small className="dim">{p.protocol.toUpperCase()} · Slave {p.slaveId} · {p.registers.length} registers</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <h3 style={{ marginTop: 12 }}>Recommended Modbus Lessons</h3>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {MODBUS_CURRICULUM.slice(0, 4).map((l) => (
                  <button key={l.id} type="button" onClick={() => onGoSection('learning_assessments')}>{l.title}</button>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      {/* REGISTER MONITOR & LIVE DATA DASHBOARD */}
      {(section === 'register_monitor' || section === 'live_dashboard') && (
        <section className="mb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: 0 }}>
                {section === 'live_dashboard' ? 'Live Data Dashboard' : 'Live Register Monitor'}
                {transportKind === 'simulated' && <span className="mb-badge warn" style={{ marginLeft: 8 }}>SIMULATED</span>}
              </h2>
              <small className="dim">Serialized bus polling ({project.serial.pollingIntervalMs} ms) — never sends overlapping requests.</small>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="pri" disabled={!isConnected} onClick={onReadAllOnce}>Read Once</button>
              <button type="button" className={isPolling ? 'dng' : ''} disabled={!isConnected} onClick={onTogglePolling}>
                {isPolling ? 'Stop Polling' : 'Start Polling'}
              </button>
              <button type="button" onClick={exportReadingsCsv} disabled={history.length === 0}>Export CSV</button>
              <button type="button" onClick={exportReadingsJson} disabled={history.length === 0}>Export JSON</button>
            </div>
          </div>

          {/* Numeric Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 10, marginBottom: 14 }}>
            {project.registers.map((reg) => {
              const r = readings[reg.id];
              return (
                <div key={reg.id} className="mb-subcard">
                  <small className="dim">{reg.parameter} (Offset {reg.protocolOffset})</small>
                  <div style={{ fontSize: 22, fontWeight: 700, margin: '4px 0', color: r?.quality === 'valid' ? 'var(--ok)' : 'var(--dim)' }}>
                    {r ? (r.engineeringValue !== null ? `${r.engineeringValue} ${reg.unit}` : r.quality.toUpperCase()) : '—'}
                  </div>
                  <small className="dim">
                    {r ? `Raw: ${r.rawHex || '—'} · ${new Date(r.timestamp).toLocaleTimeString()}` : 'Not yet read'}
                  </small>
                </div>
              );
            })}
          </div>

          {/* Live Trend Charts */}
          {section === 'live_dashboard' && numericParams.length > 0 && (
            <div className="mb-grid-2" style={{ marginBottom: 14 }}>
              {numericParams.map((reg) => {
                const pts = history
                  .filter((h) => h.registerId === reg.id && typeof h.engineeringValue === 'number')
                  .slice(-24)
                  .map((h) => Number(h.engineeringValue));
                const min = pts.length ? Math.min(...pts) : 0;
                const max = pts.length ? Math.max(...pts) : 1;
                const span = max - min || 1;
                const poly = pts
                  .map((v, i) => {
                    const x = pts.length <= 1 ? 150 : (i / (pts.length - 1)) * 280 + 10;
                    const y = 70 - ((v - min) / span) * 55;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <div key={reg.id} className="mb-subcard">
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>{reg.parameter}</strong>
                      <small className="dim">{pts.length} samples</small>
                    </div>
                    <svg viewBox="0 0 300 80" style={{ width: '100%', height: 80, background: '#09101d', borderRadius: 6, marginTop: 6 }}>
                      {pts.length >= 2 ? (
                        <polyline fill="none" stroke="#5aa9ff" strokeWidth="2.2" points={poly} />
                      ) : (
                        <text x="150" y="45" textAnchor="middle" fill="#9fb0c6" fontSize="11">Poll at least 2 samples for trend</text>
                      )}
                    </svg>
                  </div>
                );
              })}
            </div>
          )}

          {/* Register Monitor Table */}
          <div className="scroll">
            <table className="tb">
              <thead>
                <tr>
                  <th>Offset</th>
                  <th>Parameter</th>
                  <th>Raw Hex</th>
                  <th>Decoded</th>
                  <th>Engineering Value</th>
                  <th>Unit</th>
                  <th>Timestamp</th>
                  <th>Slave</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {project.registers.map((reg) => {
                  const r = readings[reg.id];
                  return (
                    <tr key={reg.id}>
                      <td><code>{reg.protocolOffset}</code></td>
                      <td>{reg.parameter}</td>
                      <td><code>{r?.rawHex || '—'}</code></td>
                      <td>{r?.decodedValue !== null && r?.decodedValue !== undefined ? String(r.decodedValue) : '—'}</td>
                      <td><strong>{r?.engineeringValue !== null && r?.engineeringValue !== undefined ? String(r.engineeringValue) : '—'}</strong></td>
                      <td>{reg.unit || '—'}</td>
                      <td>{r ? new Date(r.timestamp).toLocaleTimeString() : '—'}</td>
                      <td>{project.slaveId}</td>
                      <td>
                        <span className={`mb-badge ${r?.quality === 'valid' ? 'ok' : !r ? '' : 'bad'}`}>
                          {r ? r.quality.toUpperCase() : 'IDLE'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* PROJECT WORKSPACE & CODE GENERATOR */}
      {section === 'project_workspace' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="mb-card">
            <h2 style={{ margin: '0 0 10px' }}>Persistent Modbus Project Workspace</h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <input value={newProjName} onChange={(e) => setNewProjName(e.target.value)} placeholder="New project name…" />
              <button type="button" className="pri" onClick={() => { onCreateProject(newProjName); setNewProjName(''); }}>Create Project</button>
              <input value={renameVal} onChange={(e) => setRenameVal(e.target.value)} placeholder="Rename active…" />
              <button type="button" onClick={() => onRenameProject(renameVal)}>Rename</button>
              <button type="button" onClick={onDuplicateProject}>Duplicate</button>
              <button type="button" onClick={onArchiveProject}>{project.archived ? 'Unarchive' : 'Archive'}</button>
              <button type="button" onClick={() => download(`${project.name.replace(/\s+/g, '_')}.modbus.json`, exportProjectJson(project))}>Export JSON</button>
              <label style={{ display: 'inline-flex', alignItems: 'center', cursor: 'pointer' }}>
                <span className="mb-btn-like">Import JSON</span>
                <input
                  type="file"
                  accept=".json"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const txt = await f.text();
                    onImportProject(importProjectJson(txt));
                  }}
                />
              </label>
            </div>

            <ul className="sv">
              {projects.map((p) => (
                <li key={p.id}>
                  <span>
                    <strong>{p.name}</strong> {p.id === project.id && <span className="mb-badge ok">Active</span>} {p.archived && <span className="mb-badge">Archived</span>}
                    <small className="dim">{p.deviceName} · {p.protocol.toUpperCase()} · Slave {p.slaveId} · {p.registers.length} registers</small>
                  </span>
                  <button type="button" onClick={() => onSelectProject(p.id)}>Open</button>
                  {projects.length > 1 && (
                    confirmDeleteId === p.id ? (
                      <>
                        <button type="button" className="dng" onClick={() => { onDeleteProject(p.id); setConfirmDeleteId(null); }}>Confirm Delete</button>
                        <button type="button" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
                      </>
                    ) : (
                      <button type="button" className="dng" onClick={() => setConfirmDeleteId(p.id)}>Delete</button>
                    )
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="mb-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0 }}>Hardware Code Generator (Grounded in Active Project)</h2>
                <small className="dim">{generatedCode.dependencies} — {generatedCode.explanation}</small>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(
                  [
                    ['python', 'Python'],
                    ['arduino', 'Arduino C++'],
                    ['esp32', 'ESP32'],
                    ['raspberry_pi', 'Raspberry Pi'],
                    ['modbus_tcp', 'Modbus TCP'],
                  ] as Array<[CodeTarget, string]>
                ).map(([t, lbl]) => (
                  <button key={t} type="button" className={codeTarget === t ? 'pri' : ''} onClick={() => setCodeTarget(t)}>{lbl}</button>
                ))}
              </div>
            </div>
            <pre className="ser" style={{ borderRadius: 6, marginTop: 10, maxHeight: 380 }}>{generatedCode.code}</pre>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button type="button" className="pri" onClick={() => download(generatedCode.filename, generatedCode.code)}>Download {generatedCode.filename}</button>
              <button type="button" onClick={() => copy(generatedCode.code)}>Copy Code</button>
            </div>
          </section>
        </div>
      )}

      {/* AI MODBUS ENGINEERING ASSISTANT */}
      {section === 'ai_assistant' && (
        <section className="mb-card">
          <h2 style={{ margin: '0 0 6px' }}>AI Modbus Engineering Assistant</h2>
          <p className="dim">Context-aware assistant for {project.name} ({project.protocol.toUpperCase()} · Slave {project.slaveId} · {connStatus.toUpperCase()}). Never invents register addresses.</p>
          <div className="qs">
            {AI_QUICK_PROMPTS.map((q) => (
              <button key={q} type="button" onClick={() => askModbusAi(q)}>{q}</button>
            ))}
          </div>
          <div className="mb-subcard" style={{ maxHeight: 340, overflow: 'auto', marginBottom: 10 }}>
            {project.aiHistory.length === 0 ? (
              <p className="dim">Ask a question about your serial settings, CRC errors, register offsets, byte ordering, or captured frames.</p>
            ) : (
              project.aiHistory.map((m, i) => (
                <div key={i} className={`msg ${m.role === 'user' ? 'user' : ''}`} style={{ borderRadius: 6, marginBottom: 6 }}>
                  <strong>{m.role === 'user' ? 'Engineer' : 'Modbus AI'}:</strong>
                  <div style={{ whiteSpace: 'pre-wrap', marginTop: 4 }}>{m.content}</div>
                </div>
              ))
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && askModbusAi()}
              placeholder="Ask about wiring, FC03/04, CRC errors, byte order, or register decoding…"
              style={{ flex: 1 }}
            />
            <button type="button" className="pri" disabled={aiBusy} onClick={() => askModbusAi()}>
              {aiBusy ? 'Analyzing…' : 'Ask AI'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

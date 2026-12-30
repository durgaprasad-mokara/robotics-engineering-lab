'use client';
import { useMemo, useState } from 'react';
import { decodeRegisters } from '@/engine/modbus/decoder';
import { getLg5310Registers } from '@/engine/modbus/lg5310';
import type {
  ByteWordOrder,
  ConnectionStatus,
  ConnectionTransportKind,
  DecodedReading,
  ModbusProject,
} from '@/engine/modbus/types';

interface Props {
  project: ModbusProject;
  transportKind: ConnectionTransportKind;
  connStatus: ConnectionStatus;
  isPolling: boolean;
  wordOrder: ByteWordOrder;
  readings: Record<string, DecodedReading>;
  history: DecodedReading[];
  onChangeWordOrder: (order: ByteWordOrder) => void;
  onLoadLg5310Profile: () => void;
  onPollLg5310Once: () => Promise<void>;
  onTogglePolling: () => void;
  onConnectSimulatedLg5310: () => Promise<void>;
  onGoUsbConnection: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

const KPI_IDS: Array<{ id: string; label: string; unit: string }> = [
  { id: 'lgp-wt', label: 'Total Active Power', unit: 'W' },
  { id: 'lgp-vart', label: 'Total Reactive Power', unit: 'var' },
  { id: 'lgp-vat', label: 'Total Apparent Power', unit: 'VA' },
  { id: 'lgp-pfa', label: 'Average Power Factor', unit: 'PF' },
  { id: 'lgp-vll', label: 'VLL Average', unit: 'V' },
  { id: 'lgp-vln', label: 'VLN Average', unit: 'V' },
  { id: 'lgp-it', label: 'Total Current', unit: 'A' },
  { id: 'lgp-hz', label: 'Frequency', unit: 'Hz' },
  { id: 'lgp-wh', label: 'Active Energy (Wh)', unit: 'Wh' },
  { id: 'lgp-lh', label: 'Load Hours Received', unit: 'hrs' },
];

const TREND_PARAMS: Array<{ id: string; label: string }> = [
  { id: 'lgp-vll', label: 'Voltage (VLL Avg)' },
  { id: 'lgp-it', label: 'Current (Total)' },
  { id: 'lgp-wt', label: 'Active Power (W)' },
  { id: 'lgp-vart', label: 'Reactive Power (var)' },
  { id: 'lgp-vat', label: 'Apparent Power (VA)' },
  { id: 'lgp-pfa', label: 'Power Factor' },
  { id: 'lgp-hz', label: 'Frequency (Hz)' },
  { id: 'lgp-wh', label: 'Energy (Wh)' },
];

export default function Lg5310Panel({
  project,
  transportKind,
  connStatus,
  isPolling,
  wordOrder,
  readings,
  history,
  onChangeWordOrder,
  onLoadLg5310Profile,
  onPollLg5310Once,
  onTogglePolling,
  onConnectSimulatedLg5310,
  onGoUsbConnection,
  onExportCsv,
  onExportJson,
}: Props) {
  const [subTab, setSubTab] = useState<'dashboard' | 'table' | 'endian' | 'setup' | 'diagnostics'>('dashboard');
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'register' | 'parameter'>('register');

  // Endianness tester raw words (from live Watts Total or sample 415.2 V)
  const sampleVll = readings['lgp-vll']?.rawRegisters;
  const [testW0, setTestW0] = useState<string>('43CF');
  const [testW1, setTestW1] = useState<string>('999A');

  const isConnected = connStatus === 'connected' || connStatus === 'reading';
  const regs = useMemo(() => getLg5310Registers(wordOrder), [wordOrder]);

  const fmtVal = (id: string) => {
    const r = readings[id];
    if (!r) return { text: 'UNAVAILABLE', quality: 'idle', time: '—' };
    if (r.quality !== 'valid' || r.engineeringValue === null) {
      return { text: r.quality.toUpperCase(), quality: 'bad', time: new Date(r.timestamp).toLocaleTimeString() };
    }
    const num = typeof r.engineeringValue === 'number' ? Number(r.engineeringValue.toFixed(3)) : r.engineeringValue;
    return { text: `${num} ${r.unit}`.trim(), quality: 'ok', time: new Date(r.timestamp).toLocaleTimeString() };
  };

  const filteredRegs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return regs
      .filter((r) => (groupFilter === 'All' || r.group === groupFilter))
      .filter((r) => !q || r.parameter.toLowerCase().includes(q) || String(r.registerReference).includes(q))
      .sort((a, b) => (sortBy === 'register' ? a.registerReference - b.registerReference : a.parameter.localeCompare(b.parameter)));
  }, [regs, groupFilter, search, sortBy]);

  const endianCompare = useMemo(() => {
    const w0 = parseInt(testW0, 16) || 0;
    const w1 = parseInt(testW1, 16) || 0;
    const orders: ByteWordOrder[] = ['ABCD', 'DCBA', 'BADC', 'CDAB'];
    return orders.map((ord) => {
      const dec = decodeRegisters(
        { ...regs[0]!, wordOrder: ord, byteOrder: ord === 'BADC' || ord === 'DCBA' ? 'BA' : 'AB' },
        [w0, w1],
        project.slaveId,
      );
      return { order: ord, dec };
    });
  }, [testW0, testW1, regs, project.slaveId]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Safety Banner */}
      <div className="note warn" style={{ borderRadius: 6 }}>
        <strong>Safety &amp; Electrical Precautions (ElMeasure LG+ 5310):</strong> Hazardous voltages exist at PT, CT, auxiliary (80–300 VAC/DC), and rear terminals. Only qualified personnel should install/service meter wiring after de-energizing circuits and shorting CT secondaries (S1–S2). Software operates in <strong>Read-Only (FC 03)</strong> monitoring mode.
      </div>

      {!isConnected && (
        <div className="mb-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, borderColor: 'var(--bl)' }}>
          <div>
            <strong>Meter Not Connected (Readings show UNAVAILABLE until connected)</strong>
            <small className="dim">Connect a physical LG+ 5310 via USB-to-RS485, or test the 31-register map using the explicitly-labeled Simulated LG+ 5310 slave.</small>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="pri" onClick={onGoUsbConnection}>Connect USB-to-RS485</button>
            <button type="button" onClick={onConnectSimulatedLg5310}>Test with Simulated LG+ 5310</button>
          </div>
        </div>
      )}

      {/* Header & Controls */}
      <section className="mb-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>ElMeasure Little Genius Plus (LG+ 5310)</h2>
            <span className="mb-badge ok">Official Map (31 Registers)</span>
            {transportKind === 'simulated' && <span className="mb-badge warn">SIMULATED</span>}
          </div>
          <small className="dim">
            Modbus RTU · RS485 Half-Duplex · FC 03 (Holding Registers 40101–40217) · {project.serial.baudRate} {project.serial.dataBits}{project.serial.parity[0]!.toUpperCase()}{project.serial.stopBits} · Slave ID {project.slaveId}
          </small>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={onLoadLg5310Profile}>Apply LG+ 5310 Profile</button>
          <button type="button" className="pri" disabled={!isConnected} onClick={onPollLg5310Once}>Read All (2 Blocks)</button>
          <button type="button" className={isPolling ? 'dng' : 'pri'} disabled={!isConnected} onClick={onTogglePolling}>
            {isPolling ? 'Stop Polling' : 'Start Continuous Poll'}
          </button>
          <button type="button" onClick={onExportCsv}>Excel CSV</button>
          <button type="button" onClick={onExportJson}>JSON</button>
        </div>
      </section>

      {/* Sub-Navigation */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {(
          [
            ['dashboard', 'Live 3-Phase Dashboard & Trends'],
            ['table', '31-Register Monitor Table'],
            ['endian', `Endianness Verifier (${wordOrder})`],
            ['setup', 'Front-Panel Setup & Specs'],
            ['diagnostics', 'LG+ 5310 Diagnostics'],
          ] as const
        ).map(([id, lbl]) => (
          <button key={id} type="button" className={subTab === id ? 'pri' : ''} onClick={() => setSubTab(id)}>{lbl}</button>
        ))}
      </div>

      {subTab === 'dashboard' && (
        <>
          {/* 10 Main KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 10 }}>
            {KPI_IDS.map((k) => {
              const v = fmtVal(k.id);
              return (
                <div key={k.id} className="mb-kpi">
                  <span>{k.label}</span>
                  <b style={{ color: v.quality === 'ok' ? 'var(--ok)' : v.quality === 'bad' ? 'var(--red)' : 'var(--dim)', fontSize: 19 }}>
                    {v.text}
                  </b>
                  <small className="dim">Updated: {v.time}</small>
                </div>
              );
            })}
          </div>

          {/* Three-Phase R / Y / B Monitoring */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {[
              { phase: 'R Phase', color: 'var(--red)', v: 'lgp-vr', vll: 'lgp-vry', i: 'lgp-ir', w: 'lgp-wr', varId: 'lgp-varr', va: 'lgp-var', pf: 'lgp-pfr' },
              { phase: 'Y Phase', color: 'var(--yel)', v: 'lgp-vy', vll: 'lgp-vyb', i: 'lgp-iy', w: 'lgp-wy', varId: 'lgp-vary', va: 'lgp-vay', pf: 'lgp-pfy' },
              { phase: 'B Phase', color: 'var(--bl)', v: 'lgp-vb', vll: 'lgp-vbr', i: 'lgp-ib', w: 'lgp-wb', varId: 'lgp-varb', va: 'lgp-vab', pf: 'lgp-pfb' },
            ].map((ph) => (
              <div key={ph.phase} className="mb-card" style={{ borderTop: `3px solid ${ph.color}` }}>
                <h3 style={{ margin: '0 0 8px', color: ph.color }}>{ph.phase}</h3>
                <dl className="res" style={{ margin: 0 }}>
                  <div><dt>Voltage (L-N)</dt><dd>{fmtVal(ph.v).text}</dd></div>
                  <div><dt>Voltage (L-L)</dt><dd>{fmtVal(ph.vll).text}</dd></div>
                  <div><dt>Current</dt><dd>{fmtVal(ph.i).text}</dd></div>
                  <div><dt>Active Power</dt><dd>{fmtVal(ph.w).text}</dd></div>
                  <div><dt>Reactive Power</dt><dd>{fmtVal(ph.varId).text}</dd></div>
                  <div><dt>Apparent Power</dt><dd>{fmtVal(ph.va).text}</dd></div>
                  <div><dt>Power Factor</dt><dd>{fmtVal(ph.pf).text}</dd></div>
                </dl>
              </div>
            ))}
          </div>

          {/* 8 Trend Graphs */}
          <div className="mb-grid-2">
            {TREND_PARAMS.map((tp) => {
              const pts = history
                .filter((h) => h.registerId === tp.id && typeof h.engineeringValue === 'number')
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
                <div key={tp.id} className="mb-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <strong>{tp.label}</strong>
                    <small className="dim">{pts.length} samples</small>
                  </div>
                  <svg viewBox="0 0 300 80" style={{ width: '100%', height: 76, background: '#09101d', borderRadius: 6 }}>
                    {pts.length >= 2 ? (
                      <polyline fill="none" stroke="#5aa9ff" strokeWidth="2.2" points={poly} />
                    ) : (
                      <text x="150" y="44" textAnchor="middle" fill="#9fb0c6" fontSize="11">Poll ≥ 2 samples for trend</text>
                    )}
                  </svg>
                </div>
              );
            })}
          </div>
        </>
      )}

      {subTab === 'table' && (
        <section className="mb-card">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search parameter or 401xx…" style={{ flex: 1, minWidth: 180 }} />
            <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
              <option value="All">All Groups</option>
              <option value="Power">Power</option>
              <option value="Power Factor">Power Factor</option>
              <option value="Apparent Power">Apparent Power</option>
              <option value="Voltage">Voltage</option>
              <option value="Current">Current</option>
              <option value="Frequency">Frequency</option>
              <option value="Energy">Energy</option>
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}>
              <option value="register">Sort by Register</option>
              <option value="parameter">Sort by Name</option>
            </select>
          </div>
          <div className="scroll">
            <table className="tb">
              <thead>
                <tr><th>Sl.No.</th><th>Parameter</th><th>Data type</th><th>Address</th><th>Offset</th><th>Raw Hex</th><th>Decoded Value</th><th>Unit</th><th>Status</th></tr>
              </thead>
              <tbody>
                {filteredRegs.map((reg, idx) => {
                  const r = readings[reg.id];
                  const slNo = regs.findIndex((x) => x.id === reg.id) + 1 || idx + 1;
                  return (
                    <tr key={reg.id}>
                      <td>{slNo}</td>
                      <td>{reg.parameter}</td>
                      <td>{reg.dataType === 'FLOAT32' ? 'float (FLOAT32)' : 'Unsigned long (UINT32)'}</td>
                      <td><code>{reg.registerReference}</code></td>
                      <td><code>{reg.protocolOffset}</code></td>
                      <td><code>{r?.rawHex || '—'}</code></td>
                      <td><strong>{r?.engineeringValue !== null && r?.engineeringValue !== undefined ? String(r.engineeringValue) : '—'}</strong></td>
                      <td>{reg.unit}</td>
                      <td><span className={`mb-badge ${r?.quality === 'valid' ? 'ok' : !r ? '' : 'bad'}`}>{r ? r.quality.toUpperCase() : 'UNAVAILABLE'}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {subTab === 'endian' && (
        <section className="mb-card">
          <h2 style={{ margin: '0 0 6px' }}>LG+ 5310 Endianness Verification Screen</h2>
          <p className="dim">Compare all 4 word/byte orders against your meter&apos;s front-panel LCD before saving.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 12 }}>
            <label><small className="dim">Word 0 (Hex)</small><input value={testW0} onChange={(e) => setTestW0(e.target.value)} style={{ width: 95, fontFamily: 'var(--m)' }} /></label>
            <label><small className="dim">Word 1 (Hex)</small><input value={testW1} onChange={(e) => setTestW1(e.target.value)} style={{ width: 95, fontFamily: 'var(--m)' }} /></label>
            {sampleVll && sampleVll.length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  setTestW0(sampleVll[0]!.toString(16).toUpperCase().padStart(4, '0'));
                  setTestW1(sampleVll[1]!.toString(16).toUpperCase().padStart(4, '0'));
                }}
              >
                Use Live VLL Words
              </button>
            )}
          </div>
          <div className="hx-row-4">
            {endianCompare.map((item) => (
              <div key={item.order} className="mb-subcard">
                <strong>{item.order}</strong>
                <div style={{ fontSize: 18, fontWeight: 700, margin: '6px 0', color: item.dec.quality === 'valid' ? 'var(--ok)' : 'var(--red)' }}>
                  {item.dec.engineeringValue !== null ? String(item.dec.engineeringValue) : 'INVALID / NaN'}
                </div>
                <button type="button" className={wordOrder === item.order ? 'pri' : ''} onClick={() => onChangeWordOrder(item.order)}>
                  {wordOrder === item.order ? '✓ Active Order' : `Select ${item.order}`}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {subTab === 'setup' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Front-Panel Setup Mode (Steps 1–28, Manual pp. 9–19)</h2>
            <p className="dim">
              Press <strong>UP + DOWN</strong> together to enter <code>SEt.CLr</code>. Default password is <code>1000</code> (UP×4 accepts). Press DOWN to step through parameters and UP to edit. Press DOWN continuously until <code>SAVE Y</code> to store.
            </p>
            <div className="scroll">
              <table className="tb">
                <thead><tr><th>#</th><th>Parameter</th><th>Default</th><th>Range / Options</th></tr></thead>
                <tbody>
                  <tr><td>1</td><td>Connection Mode (<code>ELEM</code>)</td><td>STAR</td><td>STAR / DELTA / 1.Phase</td></tr>
                  <tr><td>2</td><td>PT Primary (<code>P.PrI</code>)</td><td>415.0</td><td>100 V – 999 kV</td></tr>
                  <tr><td>3</td><td>PT Secondary (<code>P.SEC</code>)</td><td>415.0</td><td>50 V – 550 V (PTs required for Delta)</td></tr>
                  <tr><td>4</td><td>CT Primary (<code>C.PrI</code>)</td><td>5.000</td><td>0.5 A – 99 kA</td></tr>
                  <tr><td>5</td><td>CT Secondary (<code>C.SEC</code>)</td><td>5.000</td><td>0.5 A – 6 A</td></tr>
                  <tr><td>6</td><td>VA Selection (<code>UA.SL</code>)</td><td>UEC.H</td><td>Arith / UECt (Vector) / UEC.H (Vector Harmonics)</td></tr>
                  <tr><td>7</td><td>Reverse Lock (<code>rEU.L</code>)</td><td>no</td><td>YES / no (blocks accumulation on CT reverse)</td></tr>
                  <tr><td>8</td><td>Digital Output 1 &amp; 2 (<code>d1.Pr / d2.Pr</code>)</td><td>dSbL</td><td>Threshold 0.001 – 9999×10⁶, Delay 1–180 s (def 3.0 s)</td></tr>
                  <tr><td>9</td><td>Baud Rate (<code>bAUd</code>)</td><td>9600</td><td>2400 / 4800 / 9600 / 19.20k</td></tr>
                  <tr><td>10</td><td>Parity (<code>Prty</code>)</td><td>EUEn (Even)</td><td>Even / Odd / no (No parity)</td></tr>
                  <tr><td>11</td><td>Device ID (<code>dEV.Id</code>)</td><td>1.000</td><td>1 to 247</td></tr>
                  <tr><td>12</td><td>Password (<code>PWd</code>)</td><td>1000</td><td>1000 – 9999 (Factory reset only if forgotten)</td></tr>
                  <tr><td>13</td><td>Energy Format (<code>EnEr</code>) &amp; Selection (<code>E.SEL</code>)</td><td>rESL / Wh</td><td>rESL / COUN · Wh / VAh · POP 50–500 ms (def 250 ms)</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <div className="mb-grid-2">
            <section className="mb-card">
              <h3 style={{ marginTop: 0 }}>Counter-Mode Multiplication Factor (Sec. 10)</h3>
              <table className="tb">
                <thead><tr><th>Full Scale kW (√3·Vpri·Apri/1000)</th><th>Factor</th></tr></thead>
                <tbody>
                  <tr><td>0.4 – 4.0</td><td>0.01</td></tr>
                  <tr><td>4.01 – 40</td><td>0.1</td></tr>
                  <tr><td>40.1 – 400</td><td>1.0</td></tr>
                  <tr><td>400.1 – 4,000</td><td>10</td></tr>
                  <tr><td>4M – 40M / 40M – 400M / 400M – 4000M</td><td>100 / 1000 / 10000</td></tr>
                </tbody>
              </table>
            </section>

            <section className="mb-card">
              <h3 style={{ marginTop: 0 }}>Technical Specifications (Sec. 14, pp. 25–27)</h3>
              <dl className="res" style={{ margin: 0 }}>
                <div><dt>Accuracy</dt><dd>Class 1 (Default) IEC 61036 / Class 0.5 Opt.</dd></div>
                <div><dt>Input Voltage</dt><dd>50–520 VLL / 28–300 VLN @ 45–65 Hz (CAT III)</dd></div>
                <div><dt>Input Current</dt><dd>0.05 A – 5 A (20% overload, 0.2 VA/ph)</dd></div>
                <div><dt>Aux Supply</dt><dd>80–300 V AC/DC (5 VA Max, CAT II)</dd></div>
                <div><dt>RS485 Isolation</dt><dd>2000 VAC for 1 min · IP51 Front</dd></div>
                <div><dt>Bezel / Cutout</dt><dd>96×96 mm (55 mm depth) / 90×90 mm</dd></div>
              </dl>
            </section>
          </div>
        </div>
      )}

      {subTab === 'diagnostics' && (
        <section className="mb-card">
          <h2 style={{ margin: '0 0 8px' }}>LG+ 5310 RS485 Troubleshooting (Manual Section 14 / Page 28)</h2>
          <ul>
            <li><strong>If RS-485 communication does not work:</strong></li>
            <li>Verify host baud rate matches the meter&apos;s programmed baud rate (<code>2400 / 4800 / 9600 / 19200</code>).</li>
            <li>Confirm the Device ID (<code>1–247</code>) is unique on the RS485 bus and not duplicated.</li>
            <li>Check A/B communication wiring polarity and 2000 VAC isolated RS485 transceiver.</li>
            <li>Confirm <strong>8 data bits, 1 stop bit, Even parity</strong> (documented recommended setting; Odd/No parity also supported if configured on meter).</li>
            <li><strong>If kW or Power Factor is negative/wrong:</strong> Check CT polarity (S1/S2) and phase-to-voltage relationship (R, Y, B).</li>
          </ul>
        </section>
      )}
    </div>
  );
}

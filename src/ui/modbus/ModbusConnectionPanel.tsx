'use client';
import { useState } from 'react';
import { DEVICE_CATEGORIES, DEVICE_LIBRARY } from '@/engine/modbus/devices';
import { isWebSerialSupported } from '@/engine/modbus/transport';
import type {
  BaudRate,
  ConnectionStatus,
  ConnectionTransportKind,
  DeviceCategory,
  DeviceProfile,
  ModbusProject,
  ModbusSectionId,
  ParityMode,
  StopBitsMode,
} from '@/engine/modbus/types';

interface Props {
  section: ModbusSectionId;
  project: ModbusProject;
  transportKind: ConnectionTransportKind;
  connStatus: ConnectionStatus;
  connLabel: string;
  lastSuccessAt: number | null;
  connError: string;
  agentUrl: string;
  agentToken: string;
  onChangeTransportKind: (k: ConnectionTransportKind) => void;
  onChangeAgentCreds: (url: string, token: string) => void;
  onUpdateProject: (patch: Partial<ModbusProject>) => void;
  onConnect: () => Promise<void>;
  onDisconnect: () => Promise<void>;
  onReconnect: () => Promise<void>;
  onTestComm: () => Promise<void>;
  onLoadProfile: (profile: DeviceProfile) => void;
  onSaveConfig: () => void;
}

const BAUD_RATES: BaudRate[] = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200];

export default function ModbusConnectionPanel(props: Props) {
  const {
    section,
    project,
    transportKind,
    connStatus,
    connLabel,
    lastSuccessAt,
    connError,
    agentUrl,
    agentToken,
    onChangeTransportKind,
    onChangeAgentCreds,
    onUpdateProject,
    onConnect,
    onDisconnect,
    onReconnect,
    onTestComm,
    onLoadProfile,
    onSaveConfig,
  } = props;

  const [catFilter, setCatFilter] = useState<DeviceCategory | 'All'>('All');
  const [discoveredPorts, setDiscoveredPorts] = useState<Array<{ path: string; description: string }>>([]);
  const [portScanMsg, setPortScanMsg] = useState('');
  const webSerialOk = isWebSerialSupported();

  const refreshPorts = async () => {
    setPortScanMsg('');
    if (transportKind === 'local_agent') {
      try {
        const r = await fetch(`${agentUrl.replace(/\/$/, '')}/ports`, {
          headers: { Authorization: `Bearer ${agentToken}` },
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = await r.json();
        setDiscoveredPorts(d.ports ?? []);
        setPortScanMsg(`Found ${(d.ports ?? []).length} COM port(s) via Local Agent.`);
      } catch (e: any) {
        setPortScanMsg(`Local Agent port scan failed: ${e?.message ?? 'unreachable'}`);
      }
      return;
    }
    if (webSerialOk) {
      try {
        const authorized = await (navigator as any).serial.getPorts();
        setPortScanMsg(`${authorized.length} previously authorized Web Serial port(s). Click Connect to select a USB-to-RS485 adapter.`);
      } catch {
        setPortScanMsg('Click Connect to open the browser USB serial port selector.');
      }
    } else {
      setPortScanMsg('Web Serial API unavailable in this browser. Use Desktop Chrome/Edge or the Local Windows Modbus Agent.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* USB Device Connection & Transport Selection */}
      {(section === 'usb_connection' || section === 'serial_config' || section === 'slave_id' || section === 'device_config') && (
        <section className="mb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ margin: 0 }}>Hardware &amp; Bus Connection</h2>
              <small className="dim">
                Physical Path: Laptop USB → USB-to-RS485 Adapter → A/B Twisted Pair → Industrial Modbus Device
              </small>
            </div>
            <span className={`mb-badge ${connStatus === 'connected' ? 'ok' : connStatus === 'disconnected' ? '' : 'bad'}`}>
              {transportKind === 'simulated' ? 'SIMULATED · ' : ''}{connStatus.toUpperCase()}
            </span>
          </div>

          {!webSerialOk && (
            <div className="note warn" style={{ marginTop: 10, borderRadius: 6 }}>
              <strong>Browser / Mobile Compatibility Notice:</strong> Direct USB Serial access (Web Serial API) is only supported on desktop Chromium browsers (Chrome / Edge). On mobile, tablet, or unsupported browsers, use the <strong>Local Windows Modbus Agent</strong> or <strong>Modbus TCP/IP</strong> gateway.
            </div>
          )}

          <div className="mb-grid-2" style={{ marginTop: 12 }}>
            <div className="mb-subcard">
              <h3>1. Select Interface / Transport</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 8 }}>
                {(
                  [
                    ['web_serial', 'USB-to-RS485 (Web Serial)'],
                    ['local_agent', 'Local Windows Agent'],
                    ['modbus_tcp', 'Modbus TCP/IP (LAN)'],
                    ['simulated', 'Simulated Bus (Practice)'],
                  ] as Array<[ConnectionTransportKind, string]>
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={transportKind === k ? 'pri' : ''}
                    onClick={() => onChangeTransportKind(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {transportKind === 'local_agent' && (
                <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
                  <label>
                    <small className="dim">Local Agent URL</small>
                    <input value={agentUrl} onChange={(e) => onChangeAgentCreds(e.target.value, agentToken)} style={{ width: '100%' }} />
                  </label>
                  <label>
                    <small className="dim">Authorization Bearer Token (printed by scripts/modbus-agent.mjs)</small>
                    <input type="password" value={agentToken} onChange={(e) => onChangeAgentCreds(agentUrl, e.target.value)} placeholder="Paste token…" style={{ width: '100%' }} />
                  </label>
                  <label>
                    <small className="dim">COM Port (e.g. COM3)</small>
                    <input
                      value={project.serial.portLabel}
                      onChange={(e) => onUpdateProject({ serial: { ...project.serial, portLabel: e.target.value } })}
                      placeholder="COM3"
                      style={{ width: '100%' }}
                    />
                  </label>
                  {discoveredPorts.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {discoveredPorts.map((p) => (
                        <button key={p.path} type="button" onClick={() => onUpdateProject({ serial: { ...project.serial, portLabel: p.path } })}>
                          {p.path} ({p.description})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {transportKind === 'modbus_tcp' && (
                <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 8 }}>
                  <label>
                    <small className="dim">Device IP / Host (LAN)</small>
                    <input value={project.tcp.host} onChange={(e) => onUpdateProject({ tcp: { ...project.tcp, host: e.target.value } })} style={{ width: '100%' }} />
                  </label>
                  <label>
                    <small className="dim">Port</small>
                    <input type="number" value={project.tcp.port} onChange={(e) => onUpdateProject({ tcp: { ...project.tcp, port: Number(e.target.value) || 502 } })} style={{ width: '100%' }} />
                  </label>
                  <label>
                    <small className="dim">Unit ID</small>
                    <input type="number" min={1} max={247} value={project.tcp.unitId} onChange={(e) => onUpdateProject({ tcp: { ...project.tcp, unitId: Number(e.target.value) || 1 } })} style={{ width: '100%' }} />
                  </label>
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                <button type="button" className="pri" onClick={onConnect}>Connect</button>
                <button type="button" onClick={onDisconnect} disabled={connStatus === 'disconnected'}>Disconnect</button>
                <button type="button" onClick={refreshPorts}>Refresh Ports</button>
                <button type="button" onClick={onTestComm}>Test Communication</button>
                <button type="button" onClick={onReconnect}>Reconnect</button>
                <button type="button" onClick={onSaveConfig}>Save Config</button>
              </div>
              {portScanMsg && <small className="dim" style={{ marginTop: 8 }}>{portScanMsg}</small>}
            </div>

            <div className="mb-subcard">
              <h3>2. Connection Diagnostics Summary</h3>
              <dl className="res" style={{ margin: 0 }}>
                <div><dt>Selected Interface</dt><dd>{connLabel}</dd></div>
                <div><dt>Protocol</dt><dd>{project.protocol.toUpperCase()}</dd></div>
                <div><dt>Serial Framing</dt><dd>{project.serial.baudRate} bps · {project.serial.dataBits}{project.serial.parity[0]!.toUpperCase()}{project.serial.stopBits}</dd></div>
                <div><dt>Target Slave ID</dt><dd>{project.slaveId}</dd></div>
                <div><dt>Last Successful Comm</dt><dd>{lastSuccessAt ? new Date(lastSuccessAt).toLocaleTimeString() : 'Never'}</dd></div>
                <div><dt>Status</dt><dd>{connStatus}</dd></div>
              </dl>
              {connError && <div className="note bad" style={{ marginTop: 8, borderRadius: 5 }}>{connError}</div>}
            </div>
          </div>
        </section>
      )}

      {/* Serial & Slave ID Configuration */}
      {(section === 'serial_config' || section === 'slave_id' || section === 'usb_connection' || section === 'device_config') && (
        <section className="mb-card">
          <h2 style={{ margin: '0 0 6px' }}>Serial Communication &amp; Slave ID Configuration</h2>
          <p className="dim" style={{ marginBottom: 12 }}>
            These defaults (e.g. 9600 8E1, Slave ID 1) are example values — always verify against your instrument&apos;s manual before connecting.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
            <label>
              <small className="dim">Protocol</small>
              <select
                value={project.protocol}
                onChange={(e) => onUpdateProject({ protocol: e.target.value as ModbusProject['protocol'] })}
                style={{ width: '100%' }}
              >
                <option value="rtu">Modbus RTU (Binary)</option>
                <option value="ascii">Modbus ASCII (:CRLF)</option>
                <option value="tcp">Modbus TCP/IP (MBAP)</option>
              </select>
            </label>

            <label>
              <small className="dim">Connection Type</small>
              <select
                value={project.serial.connectionType}
                onChange={(e) => onUpdateProject({ serial: { ...project.serial, connectionType: e.target.value as any } })}
                style={{ width: '100%' }}
              >
                <option value="USB-to-RS485">USB-to-RS485</option>
                <option value="USB-to-RS232">USB-to-RS232</option>
                <option value="USB-CDC-Serial">USB CDC Serial</option>
                <option value="Local-Gateway">Local Gateway</option>
                <option value="Modbus-TCP">Modbus TCP/IP</option>
              </select>
            </label>

            <label>
              <small className="dim">Baud Rate</small>
              <select
                value={project.serial.baudRate}
                onChange={(e) => onUpdateProject({ serial: { ...project.serial, baudRate: Number(e.target.value) as BaudRate } })}
                style={{ width: '100%' }}
              >
                {BAUD_RATES.map((b) => <option key={b} value={b}>{b} bps</option>)}
              </select>
            </label>

            <label>
              <small className="dim">Data Bits</small>
              <select
                value={project.serial.dataBits}
                onChange={(e) => onUpdateProject({ serial: { ...project.serial, dataBits: Number(e.target.value) as 7 | 8 } })}
                style={{ width: '100%' }}
              >
                <option value={8}>8 (Required for RTU)</option>
                <option value={7}>7 (ASCII only)</option>
              </select>
            </label>

            <label>
              <small className="dim">Parity</small>
              <select
                value={project.serial.parity}
                onChange={(e) => onUpdateProject({ serial: { ...project.serial, parity: e.target.value as ParityMode } })}
                style={{ width: '100%' }}
              >
                <option value="even">Even (Modbus Standard)</option>
                <option value="none">None</option>
                <option value="odd">Odd</option>
              </select>
            </label>

            <label>
              <small className="dim">Stop Bits</small>
              <select
                value={project.serial.stopBits}
                onChange={(e) => onUpdateProject({ serial: { ...project.serial, stopBits: Number(e.target.value) as StopBitsMode } })}
                style={{ width: '100%' }}
              >
                <option value={1}>1 Stop Bit</option>
                <option value={2}>2 Stop Bits</option>
              </select>
            </label>

            <label>
              <small className="dim">Slave ID (1–247)</small>
              <input
                type="number"
                min={1}
                max={247}
                value={project.slaveId}
                onChange={(e) => onUpdateProject({ slaveId: Math.min(247, Math.max(1, Number(e.target.value) || 1)) })}
                style={{ width: '100%' }}
              />
            </label>

            <label>
              <small className="dim">Timeout (ms)</small>
              <input
                type="number"
                min={100}
                max={10000}
                step={50}
                value={project.serial.timeoutMs}
                onChange={(e) => onUpdateProject({ serial: { ...project.serial, timeoutMs: Number(e.target.value) || 1000 } })}
                style={{ width: '100%' }}
              />
            </label>

            <label>
              <small className="dim">Retry Count</small>
              <input
                type="number"
                min={0}
                max={5}
                value={project.serial.retries}
                onChange={(e) => onUpdateProject({ serial: { ...project.serial, retries: Number(e.target.value) || 0 } })}
                style={{ width: '100%' }}
              />
            </label>

            <label>
              <small className="dim">Polling Interval (ms)</small>
              <input
                type="number"
                min={200}
                max={60000}
                step={100}
                value={project.serial.pollingIntervalMs}
                onChange={(e) => onUpdateProject({ serial: { ...project.serial, pollingIntervalMs: Math.max(200, Number(e.target.value) || 1000) } })}
                style={{ width: '100%' }}
              />
            </label>
          </div>
        </section>
      )}

      {/* Industrial Device Library (10 Categories) */}
      {(section === 'device_library' || section === 'device_config') && (
        <section className="mb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: 0 }}>Industrial Device Library ({DEVICE_LIBRARY.length} Profiles)</h2>
              <small className="dim">Verified documentation profiles are separated from example templates and user-defined maps.</small>
            </div>
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value as any)}>
              <option value="All">All 10 Categories</option>
              {DEVICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
            {DEVICE_LIBRARY.filter((d) => catFilter === 'All' || d.category === catFilter).map((dev) => (
              <div key={dev.id} className="mb-subcard" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'center' }}>
                    <small className="dim">{dev.category}</small>
                    <span className={`mb-badge ${dev.verificationStatus === 'verified_doc' ? 'ok' : 'warn'}`}>
                      {dev.verificationStatus === 'verified_doc' ? 'Verified Doc' : dev.verificationStatus === 'example_template' ? 'Example Template' : 'User Defined'}
                    </span>
                  </div>
                  <h3 style={{ margin: '6px 0 4px', color: 'var(--ink)' }}>{dev.name}</h3>
                  <small className="dim">{dev.manufacturer} · {dev.model} · {dev.protocol.toUpperCase()} · Slave {dev.slaveId}</small>
                  <p style={{ fontSize: 13, marginTop: 6 }}>{dev.notes}</p>
                  <small className="dim">{dev.manualReference}</small>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                  <small className="dim">{dev.registers.length} registers</small>
                  <button type="button" className="pri" onClick={() => onLoadProfile(dev)}>Load Into Project</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

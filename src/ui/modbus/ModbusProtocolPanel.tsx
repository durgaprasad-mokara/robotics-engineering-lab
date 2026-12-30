'use client';
import { useMemo, useRef, useState } from 'react';
import { bytesToBinary, bytesToHex, hexToBytes } from '@/engine/modbus/crc';
import { decodeRegisters, requiredWordCount } from '@/engine/modbus/decoder';
import {
  buildAsciiRequest,
  buildRtuRequest,
  buildTcpRequest,
  explainRtuFrame,
  FUNCTION_CODE_META,
  resolveProtocolAddress,
} from '@/engine/modbus/protocol';
import type {
  AddressConvention,
  ByteWordOrder,
  FunctionCode,
  ModbusDataType,
  ModbusProject,
  ModbusSectionId,
  PacketCapture,
  RegisterDefinition,
  RegisterType,
} from '@/engine/modbus/types';

interface Props {
  section: ModbusSectionId;
  project: ModbusProject;
  isConnected: boolean;
  isSimulated: boolean;
  packets: PacketCapture[];
  onExecuteTransaction: (
    fc: FunctionCode,
    address: number,
    quantity: number,
    values?: number[],
    coilValues?: boolean[],
    slaveIdOverride?: number,
  ) => Promise<PacketCapture | null>;
  onUpdateProject: (patch: Partial<ModbusProject>) => void;
}

interface ScanRow {
  slaveId: number;
  status: 'Responded' | 'No response' | 'Exception' | 'CRC Error';
  detail: string;
  latencyMs: number;
}

export default function ModbusProtocolPanel({
  section,
  project,
  isConnected,
  isSimulated,
  packets,
  onExecuteTransaction,
  onUpdateProject,
}: Props) {
  // Function Code Engine state
  const [fc, setFc] = useState<FunctionCode>(0x03);
  const [refAddr, setRefAddr] = useState<number>(project.addressConvention === 'modbus_reference_1based' ? 40001 : 0);
  const [qty, setQty] = useState<number>(2);
  const [writeValStr, setWriteValStr] = useState<string>('230');
  const [confirmWriteOpen, setConfirmWriteOpen] = useState(false);
  const [lastTxCapture, setLastTxCapture] = useState<PacketCapture | null>(null);

  // Register Decoder / Byte Order Tester state
  const [testHex, setTestHex] = useState<string>('45 33 B8 00');
  const [testType, setTestType] = useState<ModbusDataType>('FLOAT32');
  const [testOrder, setTestOrder] = useState<ByteWordOrder>('ABCD');
  const [testScale, setTestScale] = useState<number>(1);
  const [testOffset, setTestOffset] = useState<number>(0);

  // Scanner state
  const [scanStart, setScanStart] = useState(1);
  const [scanEnd, setScanEnd] = useState(10);
  const [scanFc, setScanFc] = useState<0x03 | 0x04 | 0x01 | 0x02>(0x03);
  const [scanning, setScanning] = useState(false);
  const [scanRows, setScanRows] = useState<ScanRow[]>([]);
  const scanAbort = useRef(false);

  // Packet analyzer selected packet
  const [selectedPacketId, setSelectedPacketId] = useState<string>('');
  const [packetViewMode, setPacketViewMode] = useState<'hex' | 'binary'>('hex');

  const fcMeta = FUNCTION_CODE_META[fc];
  const addrRes = useMemo(
    () => resolveProtocolAddress(refAddr, fcMeta.registerType, project.addressConvention),
    [refAddr, fcMeta.registerType, project.addressConvention],
  );

  const previewFrame = useMemo(() => {
    try {
      const vals = writeValStr
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((x) => Number(x) || 0);
      const coils = vals.map((v) => v !== 0);
      const params = {
        slaveId: project.slaveId,
        functionCode: fc,
        address: addrRes.protocolAddress,
        quantity: qty,
        values: vals,
        coilValues: coils,
        transactionId: 1,
      };
      if (project.protocol === 'ascii') return buildAsciiRequest(params);
      if (project.protocol === 'tcp') return bytesToHex(buildTcpRequest(params));
      return bytesToHex(buildRtuRequest(params));
    } catch (e: any) {
      return `Invalid request: ${e?.message ?? 'error'}`;
    }
  }, [project.slaveId, project.protocol, fc, addrRes.protocolAddress, qty, writeValStr]);

  const executeFc = async () => {
    if (fcMeta.isWrite) {
      if (project.readOnlyMode) return;
      setConfirmWriteOpen(true);
      return;
    }
    const cap = await onExecuteTransaction(fc, addrRes.protocolAddress, qty);
    if (cap) setLastTxCapture(cap);
  };

  const confirmAndWrite = async () => {
    setConfirmWriteOpen(false);
    const vals = writeValStr
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((x) => Number(x) || 0);
    const coils = vals.map((v) => v !== 0);
    const cap = await onExecuteTransaction(fc, addrRes.protocolAddress, qty, vals, coils);
    if (cap) setLastTxCapture(cap);
  };

  // Decoder test calculation
  const decoderResult = useMemo(() => {
    const bytes = hexToBytes(testHex);
    const regs: number[] = [];
    for (let i = 0; i + 1 < bytes.length; i += 2) {
      regs.push(((bytes[i]! & 0xff) << 8) | (bytes[i + 1]! & 0xff));
    }
    const def: RegisterDefinition = {
      id: 'decoder-test',
      parameter: 'Decoder Test',
      registerReference: 40001,
      protocolOffset: 0,
      registerType: 'holding',
      functionCode: 0x03,
      dataType: testType,
      wordCount: requiredWordCount(testType, Math.max(1, regs.length)),
      byteOrder: testOrder === 'BADC' || testOrder === 'DCBA' ? 'BA' : 'AB',
      wordOrder: testOrder,
      scale: testScale,
      offset: testOffset,
      unit: '',
      access: 'R',
      description: 'Interactive decoder preview',
    };
    return decodeRegisters(def, regs, project.slaveId);
  }, [testHex, testType, testOrder, testScale, testOffset, project.slaveId]);

  const runScan = async () => {
    if (!isConnected) return;
    scanAbort.current = false;
    setScanning(true);
    setScanRows([]);
    const lo = Math.max(1, Math.min(247, scanStart));
    const hi = Math.max(lo, Math.min(247, scanEnd));
    for (let id = lo; id <= hi; id++) {
      if (scanAbort.current) break;
      const cap = await onExecuteTransaction(scanFc, 0, 1, undefined, undefined, id);
      if (cap) {
        const row: ScanRow = {
          slaveId: id,
          status:
            cap.status === 'ok'
              ? 'Responded'
              : cap.status === 'exception'
                ? 'Exception'
                : cap.status === 'crc_error'
                  ? 'CRC Error'
                  : 'No response',
          detail:
            cap.status === 'ok'
              ? `Valid (${cap.latencyMs} ms)`
              : cap.status === 'exception'
                ? `Responded with ${cap.exceptionName ?? 'Exception'}`
                : cap.error ?? 'Timeout',
          latencyMs: cap.latencyMs,
        };
        setScanRows((prev) => [...prev, row]);
      }
      // Controlled scan rate so we never flood the RS485 bus
      await new Promise((r) => setTimeout(r, 80));
    }
    setScanning(false);
  };

  const activePacket = packets.find((p) => p.id === selectedPacketId) ?? packets[0] ?? null;

  // Add register helper
  const addRegisterRow = () => {
    const nextOffset = project.registers.length > 0
      ? Math.max(...project.registers.map((r) => r.protocolOffset + r.wordCount))
      : 0;
    const reg: RegisterDefinition = {
      id: `reg-${Date.now().toString(36)}`,
      group: 'General',
      parameter: `Parameter ${project.registers.length + 1}`,
      registerReference: project.addressConvention === 'modbus_reference_1based' ? 40001 + nextOffset : nextOffset,
      protocolOffset: nextOffset,
      registerType: 'holding',
      functionCode: 0x03,
      dataType: 'UINT16',
      wordCount: 1,
      byteOrder: 'AB',
      wordOrder: 'ABCD',
      scale: 1,
      offset: 0,
      unit: '',
      access: 'R',
      description: 'User-defined register',
    };
    onUpdateProject({ registers: [...project.registers, reg] });
  };

  const updateReg = (id: string, patch: Partial<RegisterDefinition>) => {
    onUpdateProject({
      registers: project.registers.map((r) => {
        if (r.id !== id) return r;
        const merged = { ...r, ...patch };
        if (patch.dataType) merged.wordCount = requiredWordCount(patch.dataType, merged.wordCount);
        if (patch.registerReference !== undefined || patch.registerType !== undefined) {
          const conv = resolveProtocolAddress(merged.registerReference, merged.registerType, project.addressConvention);
          merged.protocolOffset = conv.protocolAddress;
        }
        return merged;
      }),
    });
  };

  const stats = useMemo(() => {
    let ok = 0;
    let timeout = 0;
    let crc = 0;
    let exc = 0;
    for (const p of packets) {
      if (p.status === 'ok') ok++;
      else if (p.status === 'timeout') timeout++;
      else if (p.status === 'crc_error') crc++;
      else if (p.status === 'exception') exc++;
    }
    return { total: packets.length, ok, timeout, crc, exc };
  }, [packets]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* FUNCTION CODES ENGINE */}
      {section === 'function_codes' && (
        <section className="mb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ margin: 0 }}>Modbus Function Code Engine</h2>
              <small className="dim">Spec-compliant request builder, address conversion, and read-only safety guard.</small>
            </div>
            <label className="ck" style={{ padding: '4px 10px', border: '1px solid var(--ln)', borderRadius: 6 }}>
              <input
                type="checkbox"
                checked={project.readOnlyMode}
                onChange={(e) => onUpdateProject({ readOnlyMode: e.target.checked })}
              />
              <span>Read-Only Mode (Safe Default)</span>
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginTop: 12 }}>
            <label>
              <small className="dim">Function Code</small>
              <select value={fc} onChange={(e) => setFc(Number(e.target.value) as FunctionCode)} style={{ width: '100%' }}>
                {(Object.keys(FUNCTION_CODE_META) as unknown as FunctionCode[]).map((code) => {
                  const m = FUNCTION_CODE_META[code];
                  return <option key={code} value={code}>{m.hex} — {m.name}</option>;
                })}
              </select>
            </label>
            <label>
              <small className="dim">Manual Ref / Start Address</small>
              <input type="number" min={0} max={499999} value={refAddr} onChange={(e) => setRefAddr(Number(e.target.value) || 0)} style={{ width: '100%' }} />
            </label>
            <label>
              <small className="dim">Quantity (max {fcMeta.maxQuantity})</small>
              <input type="number" min={1} max={fcMeta.maxQuantity} value={qty} onChange={(e) => setQty(Number(e.target.value) || 1)} style={{ width: '100%' }} />
            </label>
            {fcMeta.isWrite && (
              <label>
                <small className="dim">Write Value(s) (space/comma sep)</small>
                <input value={writeValStr} onChange={(e) => setWriteValStr(e.target.value)} style={{ width: '100%' }} />
              </label>
            )}
          </div>

          <div className="note" style={{ marginTop: 10, borderRadius: 6 }}>
            <strong>Address Conversion:</strong> {addrRes.explanation}
          </div>

          <div style={{ marginTop: 10 }}>
            <small className="dim">Constructed {project.protocol.toUpperCase()} Request Frame:</small>
            <pre className="ser" style={{ borderRadius: 6, marginTop: 4 }}>{previewFrame}</pre>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="pri"
              disabled={!isConnected || (fcMeta.isWrite && project.readOnlyMode)}
              onClick={executeFc}
            >
              {fcMeta.isWrite ? `Write (${fcMeta.hex}) — Requires Confirmation` : `Execute Read (${fcMeta.hex})`}
            </button>
            {!isConnected && <small className="dim">Connect USB-to-RS485, Local Agent, TCP, or Simulated Bus first.</small>}
            {fcMeta.isWrite && project.readOnlyMode && <small className="dim">Disable Read-Only Mode to permit write operations.</small>}
          </div>

          {confirmWriteOpen && (
            <div className="note bad" style={{ marginTop: 12, borderRadius: 6 }}>
              <strong>⚠ Confirm Industrial Write Operation</strong>
              <p style={{ margin: '6px 0' }}>
                Target: Slave ID <strong>{project.slaveId}</strong> · {fcMeta.name} ({fcMeta.hex}) · Protocol Offset <strong>{addrRes.protocolAddress}</strong> (Ref {addrRes.reference}) · Value: <strong>{writeValStr}</strong>.
                Verify that modifying this register will not cause unsafe equipment behavior.
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="pri" onClick={confirmAndWrite}>Confirm &amp; Send Write</button>
                <button type="button" onClick={() => setConfirmWriteOpen(false)}>Cancel</button>
              </div>
            </div>
          )}

          {lastTxCapture && (
            <div className="mb-subcard" style={{ marginTop: 12 }}>
              <h3 style={{ marginTop: 0 }}>Last Transaction Result ({lastTxCapture.status.toUpperCase()} · {lastTxCapture.latencyMs} ms)</h3>
              <div><small className="dim">TX:</small> <code>{bytesToHex(lastTxCapture.txBytes)}</code></div>
              <div><small className="dim">RX:</small> <code>{lastTxCapture.rxBytes.length ? bytesToHex(lastTxCapture.rxBytes) : '(No response)'}</code></div>
              {lastTxCapture.error && <div style={{ color: 'var(--red)', marginTop: 4 }}>{lastTxCapture.error}</div>}
            </div>
          )}
        </section>
      )}

      {/* REGISTER ADDRESS MAPPING */}
      {section === 'address_mapping' && (
        <section className="mb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: 0 }}>Register Address Mapping</h2>
              <small className="dim">Explicit manual reference vs 0-based protocol offset — never silently alters addresses.</small>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={project.addressConvention}
                onChange={(e) => {
                  const conv = e.target.value as AddressConvention;
                  onUpdateProject({
                    addressConvention: conv,
                    registers: project.registers.map((r) => ({
                      ...r,
                      protocolOffset: resolveProtocolAddress(r.registerReference, r.registerType, conv).protocolAddress,
                    })),
                  });
                }}
              >
                <option value="zero_based">0-Based Protocol Addressing</option>
                <option value="modbus_reference_1based">1-Based Modicon (40001 → 0)</option>
              </select>
              <button type="button" className="pri" onClick={addRegisterRow}>+ Add Register</button>
            </div>
          </div>

          <div className="scroll">
            <table className="tb">
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th>Ref</th>
                  <th>Offset</th>
                  <th>Type</th>
                  <th>FC</th>
                  <th>Data Type</th>
                  <th>Words</th>
                  <th>Byte</th>
                  <th>Word Order</th>
                  <th>Scale</th>
                  <th>Offset+</th>
                  <th>Unit</th>
                  <th>Access</th>
                  <th>Description</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {project.registers.map((r) => (
                  <tr key={r.id}>
                    <td><input value={r.parameter} onChange={(e) => updateReg(r.id, { parameter: e.target.value })} style={{ width: 145 }} /></td>
                    <td><input type="number" value={r.registerReference} onChange={(e) => updateReg(r.id, { registerReference: Number(e.target.value) || 0 })} style={{ width: 78 }} /></td>
                    <td><code>{r.protocolOffset}</code></td>
                    <td>
                      <select value={r.registerType} onChange={(e) => updateReg(r.id, { registerType: e.target.value as RegisterType })}>
                        <option value="holding">Holding</option>
                        <option value="input">Input</option>
                        <option value="coil">Coil</option>
                        <option value="discrete">Discrete</option>
                      </select>
                    </td>
                    <td>
                      <select value={r.functionCode} onChange={(e) => updateReg(r.id, { functionCode: Number(e.target.value) as FunctionCode })}>
                        <option value={0x03}>0x03</option>
                        <option value={0x04}>0x04</option>
                        <option value={0x01}>0x01</option>
                        <option value={0x02}>0x02</option>
                      </select>
                    </td>
                    <td>
                      <select value={r.dataType} onChange={(e) => updateReg(r.id, { dataType: e.target.value as ModbusDataType })}>
                        {(['BOOL', 'UINT16', 'INT16', 'UINT32', 'INT32', 'FLOAT32', 'UINT64', 'INT64', 'FLOAT64', 'ASCII', 'BITFIELD'] as ModbusDataType[]).map((dt) => (
                          <option key={dt} value={dt}>{dt}</option>
                        ))}
                      </select>
                    </td>
                    <td>{r.wordCount}</td>
                    <td>
                      <select value={r.byteOrder} onChange={(e) => updateReg(r.id, { byteOrder: e.target.value as any })}>
                        <option value="AB">AB</option>
                        <option value="BA">BA</option>
                      </select>
                    </td>
                    <td>
                      <select value={r.wordOrder} onChange={(e) => updateReg(r.id, { wordOrder: e.target.value as ByteWordOrder })}>
                        <option value="ABCD">ABCD</option>
                        <option value="BADC">BADC</option>
                        <option value="CDAB">CDAB</option>
                        <option value="DCBA">DCBA</option>
                      </select>
                    </td>
                    <td><input type="number" step="any" value={r.scale} onChange={(e) => updateReg(r.id, { scale: Number(e.target.value) })} style={{ width: 65 }} /></td>
                    <td><input type="number" step="any" value={r.offset} onChange={(e) => updateReg(r.id, { offset: Number(e.target.value) })} style={{ width: 60 }} /></td>
                    <td><input value={r.unit} onChange={(e) => updateReg(r.id, { unit: e.target.value })} style={{ width: 55 }} /></td>
                    <td>
                      <select value={r.access} onChange={(e) => updateReg(r.id, { access: e.target.value as 'R' | 'RW' })}>
                        <option value="R">R</option>
                        <option value="RW">RW</option>
                      </select>
                    </td>
                    <td><input value={r.description} onChange={(e) => updateReg(r.id, { description: e.target.value })} style={{ width: 150 }} /></td>
                    <td><button type="button" className="dng" onClick={() => onUpdateProject({ registers: project.registers.filter((x) => x.id !== r.id) })}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* REGISTER DECODER & DATA TYPES / BYTE ORDERING */}
      {(section === 'register_decoder' || section === 'data_types') && (
        <section className="mb-card">
          <h2 style={{ margin: '0 0 6px' }}>Advanced Register Decoder &amp; Byte/Word Ordering</h2>
          <p className="dim">Test raw hexadecimal register words across IEEE-754 FLOAT32/64, signed/unsigned integers, ASCII, and ABCD/BADC/CDAB/DCBA ordering.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginTop: 12 }}>
            <label>
              <small className="dim">Raw Hex Bytes (e.g. 45 33 B8 00)</small>
              <input value={testHex} onChange={(e) => setTestHex(e.target.value)} style={{ width: '100%' }} />
            </label>
            <label>
              <small className="dim">Data Type</small>
              <select value={testType} onChange={(e) => setTestType(e.target.value as ModbusDataType)} style={{ width: '100%' }}>
                {(['BOOL', 'UINT16', 'INT16', 'UINT32', 'INT32', 'FLOAT32', 'UINT64', 'INT64', 'FLOAT64', 'ASCII', 'BITFIELD'] as ModbusDataType[]).map((dt) => (
                  <option key={dt} value={dt}>{dt}</option>
                ))}
              </select>
            </label>
            <label>
              <small className="dim">Byte / Word Order</small>
              <select value={testOrder} onChange={(e) => setTestOrder(e.target.value as ByteWordOrder)} style={{ width: '100%' }}>
                <option value="ABCD">ABCD (Big-Endian)</option>
                <option value="BADC">BADC (Byte Swap)</option>
                <option value="CDAB">CDAB (Word Swap)</option>
                <option value="DCBA">DCBA (Little-Endian)</option>
              </select>
            </label>
            <label>
              <small className="dim">Scale</small>
              <input type="number" step="any" value={testScale} onChange={(e) => setTestScale(Number(e.target.value) || 1)} style={{ width: '100%' }} />
            </label>
            <label>
              <small className="dim">Offset</small>
              <input type="number" step="any" value={testOffset} onChange={(e) => setTestOffset(Number(e.target.value) || 0)} style={{ width: '100%' }} />
            </label>
          </div>

          <div className="mb-subcard" style={{ marginTop: 12 }}>
            <dl className="res" style={{ margin: 0 }}>
              <div><dt>Quality</dt><dd>{decoderResult.quality.toUpperCase()}</dd></div>
              <div><dt>Raw Hex</dt><dd><code>{decoderResult.rawHex || '—'}</code></dd></div>
              <div><dt>Raw Decimal Words</dt><dd>{decoderResult.rawDecimal || '—'}</dd></div>
              <div><dt>Decoded Value</dt><dd>{decoderResult.decodedValue !== null ? String(decoderResult.decodedValue) : 'UNDECODABLE'}</dd></div>
              <div className="hi"><dt>Engineering Value (Raw × Scale + Offset)</dt><dd>{decoderResult.engineeringValue !== null ? String(decoderResult.engineeringValue) : 'INVALID'}</dd></div>
            </dl>
            {decoderResult.errorMessage && <div className="note bad" style={{ marginTop: 8 }}>{decoderResult.errorMessage}</div>}
          </div>
        </section>
      )}

      {/* MODBUS DEVICE SCANNER */}
      {section === 'scanner' && (
        <section className="mb-card">
          <h2 style={{ margin: '0 0 6px' }}>Controlled Modbus Device Scanner</h2>
          <div className="note warn" style={{ borderRadius: 6, marginBottom: 12 }}>
            <strong>Opt-In Read-Only Scan:</strong> Scanning probes Slave IDs sequentially using controlled intervals. Some legacy devices may react unpredictably to unsupported addresses; a valid response confirms communication, not device identity.
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <label><small className="dim">Start Slave ID</small><input type="number" min={1} max={247} value={scanStart} onChange={(e) => setScanStart(Number(e.target.value) || 1)} style={{ width: 90 }} /></label>
            <label><small className="dim">End Slave ID</small><input type="number" min={1} max={247} value={scanEnd} onChange={(e) => setScanEnd(Number(e.target.value) || 10)} style={{ width: 90 }} /></label>
            <label>
              <small className="dim">Probe Function Code</small>
              <select value={scanFc} onChange={(e) => setScanFc(Number(e.target.value) as any)}>
                <option value={0x03}>0x03 Read Holding</option>
                <option value={0x04}>0x04 Read Input</option>
                <option value={0x01}>0x01 Read Coils</option>
                <option value={0x02}>0x02 Read Discrete</option>
              </select>
            </label>
            <button type="button" className="pri" disabled={!isConnected || scanning} onClick={runScan}>
              {scanning ? 'Scanning…' : 'Start Scan'}
            </button>
            {scanning && <button type="button" className="dng" onClick={() => { scanAbort.current = true; }}>Stop Scan</button>}
          </div>

          <table className="tb" style={{ marginTop: 14 }}>
            <thead>
              <tr><th>Slave ID</th><th>Status</th><th>Response Details</th><th>Latency</th></tr>
            </thead>
            <tbody>
              {scanRows.length === 0 ? (
                <tr><td colSpan={4} className="dim">No scan results yet. Connect a bus and click Start Scan.</td></tr>
              ) : (
                scanRows.map((r) => (
                  <tr key={r.slaveId}>
                    <td><strong>{r.slaveId}</strong></td>
                    <td><span className={`mb-badge ${r.status === 'Responded' ? 'ok' : r.status === 'No response' ? '' : 'warn'}`}>{r.status}</span></td>
                    <td>{r.detail}</td>
                    <td>{r.latencyMs} ms</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      )}

      {/* PACKET ANALYZER & DIAGNOSTICS */}
      {(section === 'packet_analyzer' || section === 'diagnostics') && (
        <section className="mb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ margin: 0 }}>
                {section === 'diagnostics' ? 'Communication Diagnostics' : 'Modbus Packet Analyzer'}
                {isSimulated && ' [SIMULATED]'}
              </h2>
              <small className="dim">Frames are only marked VALID after complete length and CRC-16/MBAP verification.</small>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className={packetViewMode === 'hex' ? 'pri' : ''} onClick={() => setPacketViewMode('hex')}>Hex View</button>
              <button type="button" className={packetViewMode === 'binary' ? 'pri' : ''} onClick={() => setPacketViewMode('binary')}>Binary View</button>
            </div>
          </div>

          <div className="mb-kpi-grid" style={{ marginTop: 12 }}>
            <div className="mb-kpi"><b>{stats.total}</b><span>Total Frames</span></div>
            <div className="mb-kpi"><b style={{ color: 'var(--ok)' }}>{stats.ok}</b><span>Valid</span></div>
            <div className="mb-kpi"><b style={{ color: 'var(--yel)' }}>{stats.timeout}</b><span>Timeouts</span></div>
            <div className="mb-kpi"><b style={{ color: 'var(--red)' }}>{stats.crc}</b><span>CRC Errors</span></div>
            <div className="mb-kpi"><b style={{ color: 'var(--or)' }}>{stats.exc}</b><span>Exceptions</span></div>
          </div>

          <div className="mb-grid-2" style={{ marginTop: 14 }}>
            <div className="mb-subcard" style={{ maxHeight: 340, overflow: 'auto' }}>
              <h3 style={{ marginTop: 0 }}>Captured Transactions</h3>
              {packets.length === 0 ? (
                <p className="dim">No captured frames yet. Execute a read in Function Codes or Register Monitor.</p>
              ) : (
                <ul className="lst">
                  {packets.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-current={activePacket?.id === p.id ? 'true' : undefined}
                        onClick={() => setSelectedPacketId(p.id)}
                      >
                        <span style={{ flex: 1 }}>
                          <strong>Slave {p.slaveId} · FC 0x{p.functionCode.toString(16).toUpperCase().padStart(2, '0')}</strong>
                          <small className="dim">{new Date(p.timestamp).toLocaleTimeString()} · {p.status.toUpperCase()} · {p.latencyMs} ms</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mb-subcard">
              <h3 style={{ marginTop: 0 }}>Frame Breakdown</h3>
              {!activePacket ? (
                <p className="dim">Select a captured frame to inspect TX/RX bytes and CRC-16 validation.</p>
              ) : (
                <>
                  <div>
                    <small className="dim">Transmitted (TX):</small>
                    <pre className="ser" style={{ borderRadius: 5, margin: '4px 0 8px' }}>
                      {packetViewMode === 'hex' ? bytesToHex(activePacket.txBytes) : bytesToBinary(activePacket.txBytes)}
                    </pre>
                  </div>
                  <div>
                    <small className="dim">Received (RX):</small>
                    <pre className="ser" style={{ borderRadius: 5, margin: '4px 0 8px' }}>
                      {activePacket.rxBytes.length === 0
                        ? '(No bytes received — Timeout)'
                        : packetViewMode === 'hex'
                          ? bytesToHex(activePacket.rxBytes)
                          : bytesToBinary(activePacket.rxBytes)}
                    </pre>
                  </div>
                  {activePacket.crcResult && (
                    <div className={`note ${activePacket.crcResult.valid ? '' : 'bad'}`} style={{ borderRadius: 5, marginBottom: 8 }}>
                      <strong>CRC-16/MODBUS:</strong>{' '}
                      Received <code>0x{activePacket.crcResult.receivedWord.toString(16).toUpperCase().padStart(4, '0')}</code> ·
                      Calculated <code>0x{activePacket.crcResult.calculatedWord.toString(16).toUpperCase().padStart(4, '0')}</code> ·{' '}
                      <strong>{activePacket.crcResult.valid ? 'VALID' : 'CRC MISMATCH'}</strong>
                    </div>
                  )}
                  {activePacket.protocol === 'rtu' && activePacket.rxBytes.length >= 4 && (
                    <table className="tb">
                      <thead><tr><th>Field</th><th>Hex</th><th>Meaning</th></tr></thead>
                      <tbody>
                        {explainRtuFrame(activePacket.rxBytes, 'rx').map((f, i) => (
                          <tr key={i}><td>{f.label}</td><td><code>{f.hex}</code></td><td>{f.meaning}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

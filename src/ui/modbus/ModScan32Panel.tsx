'use client';
import { useMemo, useState } from 'react';
import { decodeRegisters, requiredWordCount } from '@/engine/modbus/decoder';
import { resolveProtocolAddress } from '@/engine/modbus/protocol';
import type {
  ByteWordOrder,
  ConnectionStatus,
  ConnectionTransportKind,
  ModbusDataType,
  ModbusProject,
  PacketCapture,
  RegisterDefinition,
  RegisterType,
} from '@/engine/modbus/types';

export type ModScanPointType = 0x01 | 0x02 | 0x03 | 0x04;

export interface ModScanStats {
  totalPolls: number;
  validResponses: number;
  failedRequests: number;
  timeoutCount: number;
  crcErrors: number;
  totalLatencyMs: number;
  lastSuccessAt: number | null;
}

export interface ModScanPointConfig {
  address: number;
  length: number;
  pointType: ModScanPointType;
  dataType: ModbusDataType;
  wordOrder: ByteWordOrder;
  scale: number;
  offset: number;
  unit: string;
}

interface Props {
  project: ModbusProject;
  transportKind: ConnectionTransportKind;
  connStatus: ConnectionStatus;
  pollingState: 'stopped' | 'running' | 'paused';
  pointCfg: ModScanPointConfig;
  stats: ModScanStats;
  lastPacket: PacketCapture | null;
  scanHistory: Array<{ timestamp: number; status: string; summary: string }>;
  onChangePointCfg: (patch: Partial<ModScanPointConfig>) => void;
  onChangeSlaveId: (id: number) => void;
  onStartPolling: () => void;
  onStopPolling: () => void;
  onPauseResumePolling: () => void;
  onReadOnce: () => Promise<void>;
  onResetCounters: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

type DisplayFmt = 'bin' | 'dec' | 'int' | 'hex' | 'f32' | 'f64';

const POINT_TYPE_META: Record<ModScanPointType, { label: string; regType: RegisterType }> = {
  0x01: { label: '01: COIL STATUS', regType: 'coil' },
  0x02: { label: '02: INPUT STATUS', regType: 'discrete' },
  0x03: { label: '03: HOLDING REGISTER', regType: 'holding' },
  0x04: { label: '04: INPUT REGISTER', regType: 'input' },
};

export default function ModScan32Panel({
  project,
  transportKind,
  connStatus,
  pollingState,
  pointCfg,
  stats,
  lastPacket,
  scanHistory,
  onChangePointCfg,
  onChangeSlaveId,
  onStartPolling,
  onStopPolling,
  onPauseResumePolling,
  onReadOnce,
  onResetCounters,
  onExportCsv,
  onExportJson,
}: Props) {
  const [fmt, setFmt] = useState<DisplayFmt>('dec');
  const [showExtraStats, setShowExtraStats] = useState(false);

  const meta = POINT_TYPE_META[pointCfg.pointType];
  const isConnected = connStatus === 'connected' || connStatus === 'reading';
  const addrResolution = useMemo(
    () => resolveProtocolAddress(pointCfg.address, meta.regType, project.addressConvention),
    [pointCfg.address, meta.regType, project.addressConvention],
  );

  const selectFmt = (next: DisplayFmt) => {
    setFmt(next);
    const dtMap: Record<DisplayFmt, ModbusDataType> = {
      bin: 'UINT16',
      dec: pointCfg.pointType <= 2 ? 'BOOL' : 'UINT16',
      int: 'INT16',
      hex: 'UINT16',
      f32: 'FLOAT32',
      f64: 'FLOAT64',
    };
    onChangePointCfg({ dataType: dtMap[next] });
  };

  // Build exact ModScan32 monospace lines: "00001: <0>"
  const monitorLines = useMemo(() => {
    const lines: string[] = [];
    const isBit = pointCfg.pointType === 0x01 || pointCfg.pointType === 0x02;
    const step = isBit ? 1 : requiredWordCount(pointCfg.dataType, 1);

    if (!lastPacket || lastPacket.status !== 'ok') {
      const count = Math.min(pointCfg.length, 64);
      for (let i = 0; i < count; i++) {
        const refNum = pointCfg.address + i;
        lines.push(`${String(refNum).padStart(5, '0')}: <0>`);
      }
      return lines;
    }

    if (isBit) {
      for (let i = 0; i < pointCfg.length; i++) {
        const byte = lastPacket.dataBytes[Math.floor(i / 8)] ?? 0;
        const bit = ((byte >>> (i % 8)) & 1) === 1 ? 1 : 0;
        lines.push(`${String(pointCfg.address + i).padStart(5, '0')}: <${bit}>`);
      }
      return lines;
    }

    const words: number[] = [];
    for (let i = 0; i + 1 < lastPacket.dataBytes.length; i += 2) {
      words.push(((lastPacket.dataBytes[i]! & 0xff) << 8) | (lastPacket.dataBytes[i + 1]! & 0xff));
    }

    for (let i = 0; i < words.length; i += step) {
      const slice = words.slice(i, i + step);
      const refStr = String(pointCfg.address + i).padStart(5, '0');
      if (fmt === 'bin') {
        lines.push(`${refStr}: <${(slice[0] ?? 0).toString(2).padStart(16, '0')}>`);
        continue;
      }
      if (fmt === 'hex') {
        lines.push(`${refStr}: <0x${(slice[0] ?? 0).toString(16).toUpperCase().padStart(4, '0')}>`);
        continue;
      }
      const def: RegisterDefinition = {
        id: `ms-${i}`,
        parameter: `Point ${refStr}`,
        registerReference: pointCfg.address + i,
        protocolOffset: addrResolution.protocolAddress + i,
        registerType: meta.regType,
        functionCode: pointCfg.pointType,
        dataType: pointCfg.dataType,
        wordCount: step,
        byteOrder: pointCfg.wordOrder === 'BADC' || pointCfg.wordOrder === 'DCBA' ? 'BA' : 'AB',
        wordOrder: pointCfg.wordOrder,
        scale: pointCfg.scale,
        offset: pointCfg.offset,
        unit: pointCfg.unit,
        access: 'R',
        description: '',
      };
      const dec = decodeRegisters(def, slice, project.slaveId, lastPacket.timestamp);
      const valStr =
        dec.quality === 'valid' && dec.engineeringValue !== null
          ? `${dec.engineeringValue}${pointCfg.unit ? ` ${pointCfg.unit}` : ''}`
          : dec.quality.toUpperCase();
      lines.push(`${refStr}: <${valStr}>`);
    }
    return lines;
  }, [lastPacket, pointCfg, fmt, addrResolution.protocolAddress, meta.regType, project.slaveId]);

  const statusBanner = !isConnected
    ? '** Device NOT CONNECTED! **'
    : transportKind === 'simulated'
      ? `** SIMULATED BUS CONNECTED (${pollingState.toUpperCase()}) **`
      : `** CONNECTED — ${pollingState.toUpperCase()} **`;

  const successRate = stats.totalPolls > 0 ? ((stats.validResponses / stats.totalPolls) * 100).toFixed(1) : '0.0';
  const avgLatency = stats.validResponses > 0 ? Math.round(stats.totalLatencyMs / stats.validResponses) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* ModScan32 Format Toolbar Row */}
      <div className="mb-card" style={{ padding: '6px 12px', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <span className="dim" style={{ fontSize: 12, marginRight: 4 }}>Format:</span>
        {(
          [
            ['bin', '011 Bin'],
            ['dec', '10 Dec'],
            ['int', '±Int16'],
            ['hex', '0x Hex'],
            ['f32', '32 Float'],
            ['f64', '64 Double'],
          ] as Array<[DisplayFmt, string]>
        ).map(([id, lbl]) => (
          <button key={id} type="button" className={fmt === id ? 'pri' : ''} style={{ minHeight: 28, padding: '2px 9px', fontSize: 12.5 }} onClick={() => selectFmt(id)}>
            {lbl}
          </button>
        ))}

        <button
          type="button"
          style={{ minHeight: 28, padding: '2px 9px', fontSize: 12.5 }}
          onClick={() => onChangePointCfg({ wordOrder: pointCfg.wordOrder === 'ABCD' ? 'CDAB' : 'ABCD' })}
          title="Toggle 32-bit Word Order (ABCD vs CDAB)"
        >
          Order: {pointCfg.wordOrder}
        </button>

        <span style={{ flex: 1 }} />
        <button type="button" className="pri" style={{ minHeight: 28, padding: '2px 10px', fontSize: 12.5 }} disabled={!isConnected} onClick={onReadOnce}>Poll Once</button>
        {pollingState === 'stopped' ? (
          <button type="button" className="pri" style={{ minHeight: 28, padding: '2px 10px', fontSize: 12.5 }} disabled={!isConnected} onClick={onStartPolling}>Start Polling</button>
        ) : (
          <>
            <button type="button" style={{ minHeight: 28, padding: '2px 10px', fontSize: 12.5 }} onClick={onPauseResumePolling}>{pollingState === 'paused' ? 'Resume' : 'Pause'}</button>
            <button type="button" className="dng" style={{ minHeight: 28, padding: '2px 10px', fontSize: 12.5 }} onClick={onStopPolling}>Stop</button>
          </>
        )}
        <button type="button" style={{ minHeight: 28, padding: '2px 9px', fontSize: 12.5 }} onClick={onExportCsv}>CSV</button>
        <button type="button" style={{ minHeight: 28, padding: '2px 9px', fontSize: 12.5 }} onClick={onExportJson}>JSON</button>
      </div>

      {/* ModScan32 Classic 3-Column Header Strip */}
      <div className="mb-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'center', padding: '12px 16px' }}>
        {/* Left: Address & Length */}
        <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr', gap: '8px 10px', alignItems: 'center' }}>
          <label htmlFor="ms-addr" style={{ fontWeight: 600, fontSize: 13.5 }}>Address:</label>
          <input
            id="ms-addr"
            type="number"
            min={0}
            max={499999}
            value={String(pointCfg.address).padStart(4, '0')}
            onChange={(e) => onChangePointCfg({ address: Math.max(0, Number(e.target.value) || 0) })}
            style={{ fontFamily: 'var(--m)', width: 120 }}
          />
          <label htmlFor="ms-len" style={{ fontWeight: 600, fontSize: 13.5 }}>Length:</label>
          <input
            id="ms-len"
            type="number"
            min={1}
            max={pointCfg.pointType <= 2 ? 2000 : 125}
            value={pointCfg.length}
            onChange={(e) => onChangePointCfg({ length: Math.max(1, Number(e.target.value) || 1) })}
            style={{ fontFamily: 'var(--m)', width: 120 }}
          />
        </div>

        {/* Middle: Device Id & MODBUS Point Type */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label htmlFor="ms-id" style={{ fontWeight: 600, fontSize: 13.5 }}>Device Id:</label>
            <input
              id="ms-id"
              type="number"
              min={1}
              max={247}
              value={project.slaveId}
              onChange={(e) => onChangeSlaveId(Math.min(247, Math.max(1, Number(e.target.value) || 1)))}
              style={{ fontFamily: 'var(--m)', width: 72 }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="ms-pt" style={{ fontWeight: 600, fontSize: 13.5 }}>MODBUS Point Type</label>
            <select
              id="ms-pt"
              value={pointCfg.pointType}
              onChange={(e) => {
                const pt = Number(e.target.value) as ModScanPointType;
                onChangePointCfg({
                  pointType: pt,
                  dataType: pt <= 2 ? 'BOOL' : pointCfg.dataType === 'BOOL' ? 'UINT16' : pointCfg.dataType,
                });
              }}
            >
              <option value={0x01}>01: COIL STATUS</option>
              <option value={0x02}>02: INPUT STATUS</option>
              <option value={0x03}>03: HOLDING REGISTER</option>
              <option value={0x04}>04: INPUT REGISTER</option>
            </select>
          </div>
        </div>

        {/* Right: Counter Box + Reset Ctrs */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
          <div className="mb-subcard" style={{ width: '100%', fontFamily: 'var(--m)', fontSize: 13, padding: '8px 12px' }}>
            <div>Number of Polls: <strong>{stats.totalPolls}</strong></div>
            <div>Valid Slave Responses: <strong>{stats.validResponses}</strong></div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button type="button" onClick={onResetCounters}>Reset Ctrs</button>
            <button type="button" onClick={() => setShowExtraStats((s) => !s)}>
              {showExtraStats ? 'Hide Stats' : 'More Stats'}
            </button>
          </div>
        </div>
      </div>

      {/* Explicit Offset Conversion Note */}
      <div className="note" style={{ borderRadius: 6 }}>
        <strong>Protocol Offset:</strong> {addrResolution.explanation}
      </div>

      {/* Large ModScan32 Monospace Live Monitor Window */}
      <div
        className="mb-subcard"
        style={{
          minHeight: 300,
          maxHeight: 420,
          overflowY: 'auto',
          fontFamily: 'var(--m)',
          fontSize: 16,
          lineHeight: 1.5,
          padding: '14px 18px',
        }}
      >
        <div
          style={{
            fontWeight: 700,
            marginBottom: 6,
            color: !isConnected ? 'var(--red)' : transportKind === 'simulated' ? 'var(--yel)' : 'var(--ok)',
          }}
        >
          {statusBanner}
        </div>
        {lastPacket?.error && (
          <div style={{ color: 'var(--red)', fontSize: 13.5, marginBottom: 6 }}>
            Error: {lastPacket.error}
          </div>
        )}
        {monitorLines.map((line, i) => (
          <div key={i}>{line}</div>
        ))}
      </div>

      {/* Expandable Detailed Statistics & Response History */}
      {showExtraStats && (
        <div className="mb-grid-2">
          <div className="mb-card">
            <h3 style={{ marginTop: 0 }}>Detailed Communication Statistics</h3>
            <div className="mb-kpi-grid">
              <div className="mb-kpi"><b style={{ color: 'var(--red)' }}>{stats.failedRequests}</b><span>Failed Requests</span></div>
              <div className="mb-kpi"><b style={{ color: 'var(--yel)' }}>{stats.timeoutCount}</b><span>Timeouts</span></div>
              <div className="mb-kpi"><b style={{ color: 'var(--red)' }}>{stats.crcErrors}</b><span>CRC Errors</span></div>
              <div className="mb-kpi"><b style={{ color: 'var(--bl)' }}>{successRate}%</b><span>Success Rate</span></div>
              <div className="mb-kpi"><b>{avgLatency} ms</b><span>Avg Latency</span></div>
              <div className="mb-kpi"><b style={{ fontSize: 14 }}>{stats.lastSuccessAt ? new Date(stats.lastSuccessAt).toLocaleTimeString() : '—'}</b><span>Last Valid Reply</span></div>
            </div>
          </div>
          <div className="mb-card" style={{ maxHeight: 210, overflowY: 'auto' }}>
            <h3 style={{ marginTop: 0 }}>Response History</h3>
            {scanHistory.length === 0 ? (
              <p className="dim">No polls executed yet.</p>
            ) : (
              scanHistory.slice(0, 12).map((h, i) => (
                <div key={i} style={{ fontSize: 12.5, padding: '3px 0', borderBottom: '1px solid var(--ln)' }}>
                  <span className="dim">[{new Date(h.timestamp).toLocaleTimeString()}]</span>{' '}
                  <strong style={{ color: h.status === 'ok' ? 'var(--ok)' : 'var(--red)' }}>{h.status.toUpperCase()}</strong>{' '}
                  {h.summary}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

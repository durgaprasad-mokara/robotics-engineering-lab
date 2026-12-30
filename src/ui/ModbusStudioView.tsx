'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { decodeRegisters } from '@/engine/modbus/decoder';
import {
  createBlankModbusProject,
  loadModbusProjects,
  saveModbusProjects,
} from '@/engine/modbus/projects';
import { buildRtuRequest, buildTcpRequest, resolveProtocolAddress } from '@/engine/modbus/protocol';
import {
  LocalAgentTransport,
  mapTransportStatusToConnectionStatus,
  SimulatedTransport,
  TcpBridgeTransport,
  WebSerialTransport,
  type ModbusTransport,
} from '@/engine/modbus/transport';
import { DEVICE_LIBRARY } from '@/engine/modbus/devices';
import {
  attachSimulatedLg5310,
  decodeLg5310BlockData,
  getLg5310ContiguousBlocks,
  LG5310_PROFILE_ID,
} from '@/engine/modbus/lg5310';
import type {
  ByteWordOrder,
  CommunicationLog,
  ConnectionStatus,
  ConnectionTransportKind,
  DecodedReading,
  DeviceProfile,
  FunctionCode,
  ModbusProject,
  ModbusSectionId,
  PacketCapture,
} from '@/engine/modbus/types';
import { download } from '@/platform/download';
import { useApp } from '@/state/store';
import ModbusConnectionPanel from './modbus/ModbusConnectionPanel';
import ModbusLearningPanel from './modbus/ModbusLearningPanel';
import ModbusMonitorPanel from './modbus/ModbusMonitorPanel';
import ModbusProtocolPanel from './modbus/ModbusProtocolPanel';
import ModScan32Panel, { type ModScanPointConfig, type ModScanStats } from './modbus/ModScan32Panel';
import Lg5310Panel from './modbus/Lg5310Panel';

const NAV_ITEMS: Array<{ id: ModbusSectionId; label: string }> = [
  { id: 'modbus_home', label: '1. Modbus Home' },
  { id: 'scanner', label: '2. Modbus Scanner (ModScan32)' },
  { id: 'lg5310', label: '3. ElMeasure LG+ 5310 Meter' },
  { id: 'usb_connection', label: '4. Device Connection' },
  { id: 'serial_config', label: '4. Serial Config' },
  { id: 'tcp', label: '5. TCP Config' },
  { id: 'register_monitor', label: '6. Register Monitor' },
  { id: 'live_dashboard', label: '7. Live Dashboard' },
  { id: 'register_decoder', label: '8. Register Decoder' },
  { id: 'data_types', label: '9. Data & Byte Order' },
  { id: 'address_mapping', label: '10. Register Mapping' },
  { id: 'function_codes', label: '11. Function Codes' },
  { id: 'packet_analyzer', label: '12. Packet Analyzer' },
  { id: 'diagnostics', label: '13. Diagnostics' },
  { id: 'device_library', label: '14. Device Library' },
  { id: 'project_workspace', label: '15. Projects & Code' },
  { id: 'ai_assistant', label: '16. AI Assistant' },
  { id: 'rs485', label: '17. RS485 Wiring' },
  { id: 'rs232', label: '18. RS232' },
  { id: 'rtu', label: '19. Modbus RTU' },
  { id: 'ascii', label: '20. Modbus ASCII' },
  { id: 'fundamentals', label: '21. Fundamentals' },
  { id: 'architecture', label: '22. Architecture' },
  { id: 'slave_id', label: '23. Slave ID' },
  { id: 'device_config', label: '24. Device Config' },
  { id: 'learning_assessments', label: '25. Learning & Quiz' },
];

const INITIAL_STATS: ModScanStats = {
  totalPolls: 0,
  validResponses: 0,
  failedRequests: 0,
  timeoutCount: 0,
  crcErrors: 0,
  totalLatencyMs: 0,
  lastSuccessAt: null,
};

export default function ModbusStudioView() {
  const S = useApp.getState();

  const [storeState, setStoreState] = useState<{ projects: ModbusProject[]; activeId: string }>(() => loadModbusProjects());
  const project = storeState.projects.find((p) => p.id === storeState.activeId) ?? storeState.projects[0]!;

  const [section, setSection] = useState<ModbusSectionId>('scanner');
  const [scannerSubMode, setScannerSubMode] = useState<'modscan32' | 'bus_discovery'>('modscan32');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const [transportKind, setTransportKind] = useState<ConnectionTransportKind>('web_serial');
  const [connStatus, setConnStatus] = useState<ConnectionStatus>('disconnected');
  const [connLabel, setConnLabel] = useState<string>('Disconnected');
  const [connError, setConnError] = useState<string>('');
  const [lastSuccessAt, setLastSuccessAt] = useState<number | null>(null);

  const [agentUrl, setAgentUrl] = useState('http://127.0.0.1:47821');
  const [agentToken, setAgentToken] = useState('');

  const [readings, setReadings] = useState<Record<string, DecodedReading>>({});
  const [isPolling, setIsPolling] = useState(false);
  const [modscanPolling, setModscanPolling] = useState<'stopped' | 'running' | 'paused'>('stopped');
  const [logsOpen, setLogsOpen] = useState(false);
  const [lgWordOrder, setLgWordOrder] = useState<ByteWordOrder>('CDAB');

  const [pointCfg, setPointCfg] = useState<ModScanPointConfig>({
    address: 0,
    length: 4,
    pointType: 0x03,
    dataType: 'UINT16',
    wordOrder: 'ABCD',
    scale: 1,
    offset: 0,
    unit: '',
  });
  const [stats, setStats] = useState<ModScanStats>(INITIAL_STATS);
  const [lastModscanPacket, setLastModscanPacket] = useState<PacketCapture | null>(null);
  const [scanHistory, setScanHistory] = useState<Array<{ timestamp: number; status: string; summary: string }>>([]);

  const transportRef = useRef<ModbusTransport | null>(null);
  const txSeqRef = useRef(1);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollingActiveRef = useRef(false);
  const modscanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modscanStateRef = useRef<'stopped' | 'running' | 'paused'>('stopped');

  useEffect(() => {
    saveModbusProjects(storeState.projects, storeState.activeId);
  }, [storeState]);

  const appendCommLog = useCallback((level: CommunicationLog['level'], category: CommunicationLog['category'], message: string, detail?: string) => {
    const entry: CommunicationLog = {
      id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: Date.now(),
      level,
      category,
      message,
      detail,
    };
    setStoreState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === prev.activeId ? { ...p, commLogs: [entry, ...p.commLogs].slice(0, 150) } : p,
      ),
    }));
  }, []);

  const updateProject = useCallback((patch: Partial<ModbusProject>) => {
    setStoreState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === prev.activeId ? { ...p, ...patch, updatedAt: Date.now() } : p,
      ),
    }));
  }, []);

  const stopModscanPolling = useCallback(() => {
    modscanStateRef.current = 'stopped';
    setModscanPolling('stopped');
    if (modscanTimerRef.current) clearTimeout(modscanTimerRef.current);
  }, []);

  const handleDisconnect = useCallback(async () => {
    pollingActiveRef.current = false;
    setIsPolling(false);
    if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    stopModscanPolling();
    try {
      await transportRef.current?.disconnect();
    } catch { /* ignore */ }
    transportRef.current = null;
    setConnStatus('disconnected');
    setConnLabel('Disconnected');
    appendCommLog('info', 'connection', 'Disconnected from Modbus transport.');
  }, [appendCommLog, stopModscanPolling]);

  const handleConnect = useCallback(async () => {
    setConnError('');
    setConnStatus('connecting');
    try {
      await transportRef.current?.disconnect();
      let t: ModbusTransport;
      if (transportKind === 'web_serial') {
        t = new WebSerialTransport(project.serial);
      } else if (transportKind === 'local_agent') {
        t = new LocalAgentTransport(agentUrl, agentToken, project.serial);
      } else if (transportKind === 'modbus_tcp') {
        t = new TcpBridgeTransport(project.tcp);
      } else {
        const sim = new SimulatedTransport();
        sim.bus.setSerialParams(project.serial.baudRate, project.serial.parity, project.serial.stopBits);
        if (project.deviceProfileId === LG5310_PROFILE_ID || section === 'lg5310') {
          attachSimulatedLg5310(sim.bus, project.slaveId, lgWordOrder);
        }
        t = sim;
      }
      await t.connect();
      transportRef.current = t;
      setConnStatus('connected');
      setConnLabel(t.label);
      appendCommLog('success', 'connection', `Connected via ${t.label}`);
      S.say(`Connected: ${t.label}`);
    } catch (err: any) {
      const msg = err?.name === 'NotFoundError' ? 'User cancelled USB serial port selection.' : (err?.message ?? 'Connection failed.');
      setConnStatus('disconnected');
      setConnError(msg);
      appendCommLog('error', 'connection', 'Connection failed', msg);
    }
  }, [transportKind, project.serial, project.tcp, agentUrl, agentToken, appendCommLog, S]);

  const handleReconnect = useCallback(async () => {
    await handleDisconnect();
    await handleConnect();
  }, [handleDisconnect, handleConnect]);

  const executeTransaction = useCallback(
    async (
      fc: FunctionCode,
      address: number,
      quantity: number,
      values?: number[],
      coilValues?: boolean[],
      slaveIdOverride?: number,
    ): Promise<PacketCapture | null> => {
      const t = transportRef.current;
      if (!t || !t.isConnected()) {
        setConnError('Not connected. Connect a USB-to-RS485 adapter, Local Agent, TCP, or Simulated bus first.');
        return null;
      }
      const targetSlave = slaveIdOverride ?? project.slaveId;
      const txId = (txSeqRef.current++ & 0xffff) || 1;
      const txBytes =
        project.protocol === 'tcp'
          ? buildTcpRequest({ slaveId: targetSlave, functionCode: fc, address, quantity, values, coilValues, transactionId: txId })
          : buildRtuRequest({ slaveId: targetSlave, functionCode: fc, address, quantity, values, coilValues });

      setConnStatus('reading');
      const res = await t.transact(txBytes, project.protocol, targetSlave, quantity, project.serial.timeoutMs, txId);

      const cap: PacketCapture = {
        id: `pkt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: Date.now(),
        protocol: project.protocol,
        transport: t.kind,
        isSimulated: t.isSimulated,
        slaveId: targetSlave,
        functionCode: fc,
        address,
        quantity,
        txBytes,
        rxBytes: res.rxBytes,
        dataBytes: res.parsed?.dataBytes ?? [],
        crcResult: res.parsed?.crcResult,
        exceptionCode: res.parsed?.exceptionCode,
        exceptionName: res.parsed?.exceptionName,
        status: res.status,
        latencyMs: res.latencyMs,
        error: res.error,
      };

      setStats((prev) => ({
        totalPolls: prev.totalPolls + 1,
        validResponses: prev.validResponses + (res.status === 'ok' ? 1 : 0),
        failedRequests: prev.failedRequests + (res.status === 'ok' ? 0 : 1),
        timeoutCount: prev.timeoutCount + (res.status === 'timeout' ? 1 : 0),
        crcErrors: prev.crcErrors + (res.status === 'crc_error' ? 1 : 0),
        totalLatencyMs: prev.totalLatencyMs + (res.status === 'ok' ? res.latencyMs : 0),
        lastSuccessAt: res.status === 'ok' ? cap.timestamp : prev.lastSuccessAt,
      }));

      setStoreState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === prev.activeId ? { ...p, packetLogs: [cap, ...p.packetLogs].slice(0, 100) } : p,
        ),
      }));

      if (res.status === 'ok') {
        setConnStatus('connected');
        setLastSuccessAt(Date.now());
        setConnError('');
      } else {
        setConnStatus(mapTransportStatusToConnectionStatus(res.status));
        if (res.error) setConnError(res.error);
        appendCommLog('warn', 'tx_rx', `Slave ${targetSlave} FC 0x${fc.toString(16).toUpperCase()} -> ${res.status}`, res.error);
      }
      return cap;
    },
    [project.slaveId, project.protocol, project.serial.timeoutMs, appendCommLog],
  );

  const pollModscanOnce = useCallback(async () => {
    const regType = pointCfg.pointType === 0x01 ? 'coil' : pointCfg.pointType === 0x02 ? 'discrete' : pointCfg.pointType === 0x04 ? 'input' : 'holding';
    const conv = resolveProtocolAddress(pointCfg.address, regType, project.addressConvention);
    const cap = await executeTransaction(pointCfg.pointType, conv.protocolAddress, pointCfg.length);
    if (cap) {
      setLastModscanPacket(cap);
      setScanHistory((prev) => [
        {
          timestamp: cap.timestamp,
          status: cap.status,
          summary: `ID=${cap.slaveId} FC=0x${cap.functionCode.toString(16).toUpperCase().padStart(2, '0')} Addr=${conv.protocolAddress} Len=${cap.quantity} (${cap.latencyMs} ms)`,
        },
        ...prev.slice(0, 49),
      ]);
    }
  }, [pointCfg, project.addressConvention, executeTransaction]);

  const startModscanPolling = useCallback(() => {
    if (!transportRef.current?.isConnected()) return;
    modscanStateRef.current = 'running';
    setModscanPolling('running');
    const loop = async () => {
      if (modscanStateRef.current === 'stopped') return;
      if (modscanStateRef.current === 'running') {
        await pollModscanOnce();
      }
      if ((modscanStateRef.current as 'stopped' | 'running' | 'paused') !== 'stopped') {
        modscanTimerRef.current = setTimeout(loop, Math.max(200, project.serial.pollingIntervalMs));
      }
    };
    void loop();
  }, [pollModscanOnce, project.serial.pollingIntervalMs]);

  const pauseResumeModscanPolling = useCallback(() => {
    if (modscanStateRef.current === 'running') {
      modscanStateRef.current = 'paused';
      setModscanPolling('paused');
    } else if (modscanStateRef.current === 'paused') {
      modscanStateRef.current = 'running';
      setModscanPolling('running');
    }
  }, []);

  const readAllRegistersOnce = useCallback(async () => {
    if (!transportRef.current?.isConnected()) return;
    const newReadings: DecodedReading[] = [];
    for (const reg of project.registers) {
      const cap = await executeTransaction(reg.functionCode, reg.protocolOffset, reg.wordCount);
      if (!cap) continue;
      if (cap.status === 'ok') {
        const rawRegs: number[] = [];
        for (let i = 0; i + 1 < cap.dataBytes.length; i += 2) {
          rawRegs.push(((cap.dataBytes[i]! & 0xff) << 8) | (cap.dataBytes[i + 1]! & 0xff));
        }
        const decoded = decodeRegisters(reg, rawRegs, project.slaveId, cap.timestamp);
        newReadings.push(decoded);
        setReadings((prev) => ({ ...prev, [reg.id]: decoded }));
      } else {
        const failed: DecodedReading = {
          registerId: reg.id,
          parameter: reg.parameter,
          protocolAddress: reg.protocolOffset,
          registerReference: reg.registerReference,
          slaveId: project.slaveId,
          quality: cap.status === 'timeout' ? 'timeout' : cap.status === 'exception' ? 'exception' : 'invalid',
          rawRegisters: [],
          rawHex: '',
          rawDecimal: '',
          decodedValue: null,
          engineeringValue: null,
          unit: reg.unit,
          timestamp: cap.timestamp,
          errorMessage: cap.error,
          exceptionCode: cap.exceptionCode,
        };
        newReadings.push(failed);
        setReadings((prev) => ({ ...prev, [reg.id]: failed }));
      }
    }
    if (newReadings.length > 0) {
      setStoreState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === prev.activeId
            ? { ...p, readingsHistory: [...p.readingsHistory, ...newReadings].slice(-(p.retentionLimit || 200)) }
            : p,
        ),
      }));
    }
  }, [project.registers, project.slaveId, executeTransaction]);

  const pollLg5310Once = useCallback(async () => {
    if (!transportRef.current?.isConnected()) return;
    const blocks = getLg5310ContiguousBlocks(lgWordOrder);
    const decodedAll: DecodedReading[] = [];
    for (const blk of blocks) {
      const cap = await executeTransaction(0x03, blk.startOffset, blk.quantity);
      if (!cap) continue;
      if (cap.status === 'ok') {
        const list = decodeLg5310BlockData(blk, cap.dataBytes, project.slaveId, cap.timestamp);
        decodedAll.push(...list);
      } else {
        for (const reg of blk.registers) {
          decodedAll.push({
            registerId: reg.id,
            parameter: reg.parameter,
            protocolAddress: reg.protocolOffset,
            registerReference: reg.registerReference,
            slaveId: project.slaveId,
            quality: cap.status === 'timeout' ? 'timeout' : cap.status === 'exception' ? 'exception' : 'invalid',
            rawRegisters: [],
            rawHex: '',
            rawDecimal: '',
            decodedValue: null,
            engineeringValue: null,
            unit: reg.unit,
            timestamp: cap.timestamp,
            errorMessage: cap.error,
            exceptionCode: cap.exceptionCode,
          });
        }
      }
    }
    if (decodedAll.length > 0) {
      setReadings((prev) => {
        const next = { ...prev };
        for (const d of decodedAll) next[d.registerId] = d;
        return next;
      });
      setStoreState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === prev.activeId
            ? { ...p, readingsHistory: [...p.readingsHistory, ...decodedAll].slice(-(p.retentionLimit || 200)) }
            : p,
        ),
      }));
    }
  }, [lgWordOrder, project.slaveId, executeTransaction]);

  const togglePolling = useCallback(() => {
    if (pollingActiveRef.current) {
      pollingActiveRef.current = false;
      setIsPolling(false);
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      return;
    }
    pollingActiveRef.current = true;
    setIsPolling(true);
    const loop = async () => {
      if (!pollingActiveRef.current) return;
      await readAllRegistersOnce();
      if (pollingActiveRef.current) {
        pollTimerRef.current = setTimeout(loop, Math.max(200, project.serial.pollingIntervalMs));
      }
    };
    void loop();
  }, [readAllRegistersOnce, project.serial.pollingIntervalMs]);

  useEffect(() => () => {
    pollingActiveRef.current = false;
    modscanStateRef.current = 'stopped';
    if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    if (modscanTimerRef.current) clearTimeout(modscanTimerRef.current);
  }, []);

  const exportExcelCsv = () => {
    const bom = '\uFEFF';
    const metaHeader = `Project,${project.name}\nDevice,${project.deviceName}\nProtocol,${project.protocol.toUpperCase()}\nSlave ID,${project.slaveId}\nPolls,${stats.totalPolls}\nValid,${stats.validResponses}\nTimeouts,${stats.timeoutCount}\nCRC Errors,${stats.crcErrors}\n\n`;
    const cols = 'Timestamp,Slave ID,Parameter,Ref,Offset,Quality,Raw Hex,Decoded,Engineering,Unit,Error\n';
    const rows = project.readingsHistory.map((r) =>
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
    download(`${project.name.replace(/\s+/g, '_')}_report.csv`, bom + metaHeader + cols + rows.join('\n'));
    S.say('Exported Excel-compatible CSV report.');
  };

  const exportFullReportJson = () => {
    download(
      `${project.name.replace(/\s+/g, '_')}_report.json`,
      JSON.stringify({ exportedAt: new Date().toISOString(), project, statistics: stats }, null, 2),
    );
    S.say('Exported full JSON report.');
  };

  const loadProfile = (dev: DeviceProfile) => {
    updateProject({
      deviceProfileId: dev.id,
      deviceName: dev.name,
      manufacturer: dev.manufacturer,
      model: dev.model,
      verificationStatus: dev.verificationStatus,
      protocol: dev.protocol,
      serial: { ...dev.defaultSerial },
      tcp: dev.defaultTcp ? { ...dev.defaultTcp } : project.tcp,
      slaveId: dev.slaveId,
      addressConvention: dev.addressConvention,
      registers: structuredClone(dev.registers),
    });
    S.say(`Loaded device profile: ${dev.name}`);
  };

  const isLearningSection =
    section === 'fundamentals' ||
    section === 'architecture' ||
    section === 'rtu' ||
    section === 'ascii' ||
    section === 'tcp' ||
    section === 'rs232' ||
    section === 'rs485' ||
    section === 'learning_assessments';

  const isConnSection =
    section === 'usb_connection' ||
    section === 'serial_config' ||
    section === 'slave_id' ||
    section === 'device_config' ||
    section === 'device_library';

  const isProtocolSection =
    section === 'function_codes' ||
    section === 'address_mapping' ||
    section === 'register_decoder' ||
    section === 'data_types' ||
    section === 'packet_analyzer' ||
    section === 'diagnostics';

  return (
    <div className="mb-shell" data-mb-theme={theme}>
      {/* A. Top ModScan32 Menu Bar + Toolbar */}
      <header className="mb-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="mb-logo">MB</span>
          <div>
            <strong>Modbus</strong>
            <small className="dim">Industrial Modbus Scanner, USB-RS485 &amp; Diagnostics</small>
          </div>
        </div>

        <div className="mb-menubar" onMouseLeave={() => setOpenMenu(null)}>
          {(
            [
              ['File', [
                ['New Project', () => { const np = createBlankModbusProject('New Modbus Scan'); setStoreState((p) => ({ projects: [np, ...p.projects], activeId: np.id })); }],
                ['Save Project', () => { saveModbusProjects(storeState.projects, storeState.activeId); S.say('Project saved.'); }],
                ['Export Excel CSV', exportExcelCsv],
                ['Export JSON Report', exportFullReportJson],
                ['Open Project Workspace', () => setSection('project_workspace')],
              ]],
              ['Connection', [
                ['Connect', () => void handleConnect()],
                ['Disconnect', () => void handleDisconnect()],
                ['Communication Settings', () => setSection('usb_connection')],
                ['TCP/IP Settings', () => setSection('tcp')],
              ]],
              ['Setup', [
                ['Point Configuration (ModScan32)', () => { setSection('scanner'); setScannerSubMode('modscan32'); }],
                ['Serial Parameters', () => setSection('serial_config')],
                ['Slave ID Discovery Scan', () => { setSection('scanner'); setScannerSubMode('bus_discovery'); }],
                ['Reset Counters', () => { setStats(INITIAL_STATS); S.say('Communication counters reset.'); }],
              ]],
              ['View', [
                [`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))],
                ['Toggle Communication Logs', () => setLogsOpen((o) => !o)],
                ['Packet Analyzer', () => setSection('packet_analyzer')],
                ['Diagnostics', () => setSection('diagnostics')],
              ]],
              ['Window', [
                ['Modbus Home', () => setSection('modbus_home')],
                ['Live Monitor (ModScan32)', () => setSection('scanner')],
                ['Register Monitor Table', () => setSection('register_monitor')],
                ['Live Charts Dashboard', () => setSection('live_dashboard')],
              ]],
              ['Help', [
                ['USB-RS485 Hardware Guide', () => setSection('rs485')],
                ['52-Topic Learning Center', () => setSection('learning_assessments')],
                ['AI Modbus Assistant', () => setSection('ai_assistant')],
              ]],
            ] as Array<[string, Array<[string, () => void]>]>
          ).map(([menuName, items]) => (
            <div key={menuName} style={{ position: 'relative' }}>
              <button type="button" className="mb-menu-btn" onClick={() => setOpenMenu((m) => (m === menuName ? null : menuName))}>
                {menuName}
              </button>
              {openMenu === menuName && (
                <div className="mb-menu-drop">
                  {items.map(([lbl, act]) => (
                    <button key={lbl} type="button" onClick={() => { act(); setOpenMenu(null); }}>
                      {lbl}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <select
            aria-label="Active Modbus Project"
            value={project.id}
            onChange={(e) => { void handleDisconnect(); setStoreState((p) => ({ ...p, activeId: e.target.value })); }}
          >
            {storeState.projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <span className={`mb-badge ${connStatus === 'connected' || connStatus === 'reading' ? 'ok' : connStatus === 'disconnected' ? '' : 'bad'}`}>
            {transportKind === 'simulated' ? 'SIMULATED · ' : ''}{connStatus.toUpperCase()}
          </span>
        </div>
      </header>

      {/* ModScan32 Quick Toolbar */}
      <div className="mb-toolbar">
        <button type="button" onClick={() => { const np = createBlankModbusProject('New Modbus Scan'); setStoreState((p) => ({ projects: [np, ...p.projects], activeId: np.id })); }}>New Project</button>
        <button type="button" onClick={() => setSection('project_workspace')}>Open Project</button>
        <button type="button" onClick={() => { saveModbusProjects(storeState.projects, storeState.activeId); S.say('Project saved.'); }}>Save Project</button>
        <span className="mb-sep" />
        {connStatus === 'disconnected' ? (
          <button type="button" className="pri" onClick={handleConnect}>Connect</button>
        ) : (
          <button type="button" className="dng" onClick={handleDisconnect}>Disconnect</button>
        )}
        <button type="button" className="pri" disabled={connStatus === 'disconnected' || modscanPolling === 'running'} onClick={startModscanPolling}>Start Polling</button>
        <button type="button" className="dng" disabled={modscanPolling === 'stopped'} onClick={stopModscanPolling}>Stop Polling</button>
        <button type="button" onClick={() => { setStats(INITIAL_STATS); S.say('Communication counters reset.'); }}>Reset Counters</button>
        <button type="button" onClick={() => setSection('usb_connection')}>Communication Settings</button>
        <button type="button" onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
          {theme === 'dark' ? '☀ Light' : '🌙 Dark'}
        </button>
        <button type="button" onClick={() => setSection('rs485')}>Help</button>
      </div>

      {/* 25-Section Responsive Top Navigation */}
      <nav className="mb-nav" aria-label="Modbus Studio Sections">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={section === item.id ? 'on' : ''}
            onClick={() => setSection(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Main Workspace */}
      <div className="mb-body">
        {section === 'scanner' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={scannerSubMode === 'modscan32' ? 'pri' : ''}
                onClick={() => setScannerSubMode('modscan32')}
              >
                ModScan32 Live Point Scanner
              </button>
              <button
                type="button"
                className={scannerSubMode === 'bus_discovery' ? 'pri' : ''}
                onClick={() => setScannerSubMode('bus_discovery')}
              >
                Slave ID Bus Discovery (1–247)
              </button>
            </div>
            {scannerSubMode === 'modscan32' ? (
              <ModScan32Panel
                project={project}
                transportKind={transportKind}
                connStatus={connStatus}
                pollingState={modscanPolling}
                pointCfg={pointCfg}
                stats={stats}
                lastPacket={lastModscanPacket}
                scanHistory={scanHistory}
                onChangePointCfg={(patch) => setPointCfg((p) => ({ ...p, ...patch }))}
                onChangeSlaveId={(id) => updateProject({ slaveId: id })}
                onStartPolling={startModscanPolling}
                onStopPolling={stopModscanPolling}
                onPauseResumePolling={pauseResumeModscanPolling}
                onReadOnce={pollModscanOnce}
                onResetCounters={() => { setStats(INITIAL_STATS); S.say('Counters reset without disconnecting.'); }}
                onExportCsv={exportExcelCsv}
                onExportJson={exportFullReportJson}
              />
            ) : (
              <ModbusProtocolPanel
                section="scanner"
                project={project}
                isConnected={connStatus === 'connected' || connStatus === 'reading'}
                isSimulated={transportKind === 'simulated'}
                packets={project.packetLogs}
                onExecuteTransaction={executeTransaction}
                onUpdateProject={updateProject}
              />
            )}
          </div>
        )}

        {section === 'lg5310' && (
          <Lg5310Panel
            project={project}
            transportKind={transportKind}
            connStatus={connStatus}
            isPolling={isPolling}
            wordOrder={lgWordOrder}
            readings={readings}
            history={project.readingsHistory}
            onChangeWordOrder={(ord) => {
              setLgWordOrder(ord);
              updateProject({
                registers: project.registers.map((r) => ({
                  ...r,
                  wordOrder: ord,
                  byteOrder: ord === 'BADC' || ord === 'DCBA' ? 'BA' : 'AB',
                })),
              });
            }}
            onLoadLg5310Profile={() => {
              const prof = DEVICE_LIBRARY.find((d) => d.id === LG5310_PROFILE_ID);
              if (prof) loadProfile(prof);
            }}
            onPollLg5310Once={pollLg5310Once}
            onTogglePolling={togglePolling}
            onConnectSimulatedLg5310={async () => {
              await handleDisconnect();
              setTransportKind('simulated');
              const sim = new SimulatedTransport();
              sim.bus.setSerialParams(project.serial.baudRate, project.serial.parity, project.serial.stopBits);
              attachSimulatedLg5310(sim.bus, project.slaveId, lgWordOrder);
              await sim.connect();
              transportRef.current = sim;
              setConnStatus('connected');
              setConnLabel('SIMULATED LG+ 5310 Bus');
              await pollLg5310Once();
            }}
            onGoUsbConnection={() => setSection('usb_connection')}
            onExportCsv={exportExcelCsv}
            onExportJson={exportFullReportJson}
          />
        )}

        {isLearningSection && <ModbusLearningPanel section={section} onGoSection={setSection} />}

        {isConnSection && (
          <ModbusConnectionPanel
            section={section}
            project={project}
            transportKind={transportKind}
            connStatus={connStatus}
            connLabel={connLabel}
            lastSuccessAt={lastSuccessAt}
            connError={connError}
            agentUrl={agentUrl}
            agentToken={agentToken}
            onChangeTransportKind={(k) => { void handleDisconnect(); setTransportKind(k); }}
            onChangeAgentCreds={(u, t) => { setAgentUrl(u); setAgentToken(t); }}
            onUpdateProject={updateProject}
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
            onReconnect={handleReconnect}
            onTestComm={async () => { await executeTransaction(0x03, project.registers[0]?.protocolOffset ?? 0, 1); }}
            onLoadProfile={loadProfile}
            onSaveConfig={() => { saveModbusProjects(storeState.projects, storeState.activeId); S.say('Modbus project configuration saved.'); }}
          />
        )}

        {isProtocolSection && (
          <ModbusProtocolPanel
            section={section}
            project={project}
            isConnected={connStatus === 'connected' || connStatus === 'reading'}
            isSimulated={transportKind === 'simulated'}
            packets={project.packetLogs}
            onExecuteTransaction={executeTransaction}
            onUpdateProject={updateProject}
          />
        )}

        {section !== 'scanner' && section !== 'lg5310' && !isLearningSection && !isConnSection && !isProtocolSection && (
          <ModbusMonitorPanel
            section={section}
            projects={storeState.projects}
            project={project}
            transportKind={transportKind}
            connStatus={connStatus}
            isPolling={isPolling}
            readings={readings}
            history={project.readingsHistory}
            packets={project.packetLogs}
            onGoSection={setSection}
            onSelectProject={(id) => { void handleDisconnect(); setStoreState((p) => ({ ...p, activeId: id })); }}
            onCreateProject={(name) => {
              const np = createBlankModbusProject(name);
              setStoreState((prev) => ({ projects: [np, ...prev.projects], activeId: np.id }));
              S.say(`Created project "${np.name}".`);
            }}
            onRenameProject={(name) => updateProject({ name: name.trim() || project.name })}
            onDuplicateProject={() => {
              const copyProj: ModbusProject = {
                ...structuredClone(project),
                id: `mb-${Date.now().toString(36)}`,
                name: `${project.name} (Copy)`,
                createdAt: Date.now(),
                updatedAt: Date.now(),
              };
              setStoreState((prev) => ({ projects: [copyProj, ...prev.projects], activeId: copyProj.id }));
            }}
            onArchiveProject={() => updateProject({ archived: !project.archived })}
            onDeleteProject={(id) => {
              setStoreState((prev) => {
                const rest = prev.projects.filter((p) => p.id !== id);
                return { projects: rest, activeId: prev.activeId === id ? rest[0]!.id : prev.activeId };
              });
            }}
            onImportProject={(p) => {
              setStoreState((prev) => ({ projects: [p, ...prev.projects], activeId: p.id }));
              S.say(`Imported "${p.name}".`);
            }}
            onUpdateProject={updateProject}
            onReadAllOnce={readAllRegistersOnce}
            onTogglePolling={togglePolling}
          />
        )}
      </div>

      {/* Collapsible Bottom Communication Logs & Event Timeline */}
      <footer className="mb-bottom">
        <div className="mb-bottom-bar" onClick={() => setLogsOpen((o) => !o)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setLogsOpen((o) => !o)}>
          <span>
            <strong>Communication Logs &amp; Event Timeline</strong> ({project.commLogs.length} events · {project.packetLogs.length} frames · Polls: {stats.totalPolls})
          </span>
          <span className="dim">{logsOpen ? '▼ Collapse' : '▲ Expand'}</span>
        </div>
        {logsOpen && (
          <div className="mb-bottom-logs">
            {project.commLogs.length === 0 ? (
              <small className="dim">No communication events recorded yet.</small>
            ) : (
              project.commLogs.slice(0, 30).map((l) => (
                <div key={l.id} style={{ fontSize: 12.5, padding: '2px 0', borderBottom: '1px solid var(--ln)' }}>
                  <span className="dim">[{new Date(l.timestamp).toLocaleTimeString()}]</span>{' '}
                  <strong style={{ color: l.level === 'error' ? 'var(--red)' : l.level === 'warn' ? 'var(--yel)' : l.level === 'success' ? 'var(--ok)' : 'var(--bl)' }}>
                    {l.category.toUpperCase()}
                  </strong>{' '}
                  {l.message} {l.detail ? <span className="dim">— {l.detail}</span> : null}
                </div>
              ))
            )}
          </div>
        )}
      </footer>
    </div>
  );
}

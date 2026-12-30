import { DEFAULT_SERIAL_CONFIG, DEVICE_LIBRARY } from './devices';
import type { ModbusProject } from './types';

const STORAGE_KEY = 'ev_modbus_projects_v1';
const ACTIVE_KEY = 'ev_modbus_active_project_v1';

export function createStarterModbusProjects(): ModbusProject[] {
  const energy = DEVICE_LIBRARY.find((d) => d.id === 'energy-meter-example')!;
  const temp = DEVICE_LIBRARY.find((d) => d.id === 'temp-ctrl-template')!;
  const now = Date.now();

  return [
    {
      id: 'mb-proj-energy',
      name: 'Energy Meter Monitoring (Example)',
      description: '3-phase/1-phase industrial Modbus RTU energy meter example project.',
      archived: false,
      createdAt: now - 3600_000,
      updatedAt: now - 3600_000,
      protocol: energy.protocol,
      serial: { ...energy.defaultSerial },
      tcp: { host: '127.0.0.1', port: 502, unitId: 1, timeoutMs: 1000 },
      slaveId: energy.slaveId,
      addressConvention: energy.addressConvention,
      readOnlyMode: true,
      deviceProfileId: energy.id,
      deviceName: energy.name,
      manufacturer: energy.manufacturer,
      model: energy.model,
      verificationStatus: energy.verificationStatus,
      registers: structuredClone(energy.registers),
      readingsHistory: [],
      packetLogs: [],
      commLogs: [],
      aiHistory: [],
      testResults: [],
      retentionLimit: 200,
    },
    {
      id: 'mb-proj-temp',
      name: 'PID Temperature Loop (Slave 3)',
      description: 'Industrial temperature controller RS485 monitoring project.',
      archived: false,
      createdAt: now - 7200_000,
      updatedAt: now - 7200_000,
      protocol: temp.protocol,
      serial: { ...temp.defaultSerial },
      tcp: { host: '127.0.0.1', port: 502, unitId: 3, timeoutMs: 1000 },
      slaveId: temp.slaveId,
      addressConvention: temp.addressConvention,
      readOnlyMode: true,
      deviceProfileId: temp.id,
      deviceName: temp.name,
      manufacturer: temp.manufacturer,
      model: temp.model,
      verificationStatus: temp.verificationStatus,
      registers: structuredClone(temp.registers),
      readingsHistory: [],
      packetLogs: [],
      commLogs: [],
      aiHistory: [],
      testResults: [],
      retentionLimit: 200,
    },
  ];
}

export function createBlankModbusProject(name: string): ModbusProject {
  const now = Date.now();
  return {
    id: `mb-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || 'Untitled Modbus Project',
    description: 'Custom industrial Modbus configuration.',
    archived: false,
    createdAt: now,
    updatedAt: now,
    protocol: 'rtu',
    serial: { ...DEFAULT_SERIAL_CONFIG },
    tcp: { host: '192.168.1.50', port: 502, unitId: 1, timeoutMs: 1000 },
    slaveId: 1,
    addressConvention: 'zero_based',
    readOnlyMode: true,
    deviceProfileId: 'custom',
    deviceName: 'Custom Modbus Device',
    manufacturer: 'User Defined',
    model: 'Custom',
    verificationStatus: 'user_defined',
    registers: [],
    readingsHistory: [],
    packetLogs: [],
    commLogs: [],
    aiHistory: [],
    testResults: [],
    retentionLimit: 200,
  };
}

export function loadModbusProjects(): { projects: ModbusProject[]; activeId: string } {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      const activeRaw = localStorage.getItem(ACTIVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ModbusProject[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const activeId = activeRaw && parsed.some((p) => p.id === activeRaw) ? activeRaw : parsed[0]!.id;
          return { projects: parsed, activeId };
        }
      }
    }
  } catch { /* fallback to starters */ }
  const starters = createStarterModbusProjects();
  return { projects: starters, activeId: starters[0]!.id };
}

export function saveModbusProjects(projects: ModbusProject[], activeId: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      // Enforce retention limit on telemetry/logs before persisting
      const trimmed = projects.map((p) => ({
        ...p,
        readingsHistory: p.readingsHistory.slice(-(p.retentionLimit || 200)),
        packetLogs: p.packetLogs.slice(-100),
        commLogs: p.commLogs.slice(-150),
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      localStorage.setItem(ACTIVE_KEY, activeId);
    }
  } catch { /* ignore storage quota errors */ }
}

export function exportProjectJson(project: ModbusProject): string {
  return JSON.stringify({ format: 'engineeringverse-modbus-project-v1', exportedAt: new Date().toISOString(), project }, null, 2);
}

export function importProjectJson(raw: string): ModbusProject {
  const parsed = JSON.parse(raw) as { project?: ModbusProject } | ModbusProject;
  const proj = 'project' in parsed && parsed.project ? parsed.project : (parsed as ModbusProject);
  if (!proj || typeof proj.name !== 'string' || !Array.isArray(proj.registers)) {
    throw new Error('Invalid Modbus project JSON format.');
  }
  return {
    ...createBlankModbusProject(proj.name),
    ...proj,
    id: `mb-${Date.now().toString(36)}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

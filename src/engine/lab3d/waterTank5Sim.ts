export type RegionalBand = 'IN865' | 'EU868' | 'US915' | 'AS923';

export interface SimulatedTankNode {
  tankId: string;
  label: string;
  levelPercent: number;
  sensorInterface: 'RS485 Modbus RTU' | '4–20 mA' | 'Direct LoRaWAN';
  devEui: string;
  online: boolean;
  rssiDbm: number;
  snrDb: number;
  lastUplinkAt: number;
}

export interface FiveTankSystemState {
  running: boolean;
  gatewayOnline: boolean;
  mqttConnected: boolean;
  regionalBand: RegionalBand;
  highAlarmPct: number;
  lowAlarmPct: number;
  uplinkCount: number;
  tanks: SimulatedTankNode[];
  history: Array<{ at: number; levels: [number, number, number, number, number] }>;
}

export function createInitialFiveTankState(): FiveTankSystemState {
  const now = Date.now();
  const tanks: SimulatedTankNode[] = [
    { tankId: 'TANK_01', label: 'Tank 1', levelPercent: 75, sensorInterface: 'RS485 Modbus RTU', devEui: 'AC1F09FFFE000101', online: true, rssiDbm: -78, snrDb: 9.5, lastUplinkAt: now },
    { tankId: 'TANK_02', label: 'Tank 2', levelPercent: 62, sensorInterface: 'RS485 Modbus RTU', devEui: 'AC1F09FFFE000102', online: true, rssiDbm: -82, snrDb: 8.2, lastUplinkAt: now },
    { tankId: 'TANK_03', label: 'Tank 3', levelPercent: 48, sensorInterface: 'RS485 Modbus RTU', devEui: 'AC1F09FFFE000103', online: true, rssiDbm: -85, snrDb: 7.5, lastUplinkAt: now },
    { tankId: 'TANK_04', label: 'Tank 4', levelPercent: 85, sensorInterface: '4–20 mA', devEui: 'AC1F09FFFE000104', online: true, rssiDbm: -74, snrDb: 10.1, lastUplinkAt: now },
    { tankId: 'TANK_05', label: 'Tank 5', levelPercent: 35, sensorInterface: '4–20 mA', devEui: 'AC1F09FFFE000105', online: true, rssiDbm: -89, snrDb: 6.4, lastUplinkAt: now },
  ];
  return {
    running: false,
    gatewayOnline: true,
    mqttConnected: true,
    regionalBand: 'IN865',
    highAlarmPct: 85,
    lowAlarmPct: 25,
    uplinkCount: 1,
    tanks,
    history: [{ at: now, levels: [75, 62, 48, 85, 35] }],
  };
}

export function buildSimulatedCloudPayload(tank: SimulatedTankNode): Record<string, unknown> {
  return {
    project: 'water_tank_monitoring',
    tank_id: tank.tankId,
    level_percent: Number(tank.levelPercent.toFixed(1)),
    measurement_unit: '%',
    sensor_interface: tank.sensorInterface,
    device_status: tank.online ? 'online' : 'offline',
    rssi_dbm: tank.rssiDbm,
    snr_db: tank.snrDb,
    timestamp: new Date(tank.lastUplinkAt).toISOString(),
    simulation: true,
  };
}

export function stepFiveTankSimulation(prev: FiveTankSystemState): FiveTankSystemState {
  const now = Date.now();
  const nextTanks = prev.tanks.map((t, idx) => {
    if (!t.online) return t;
    const delta = (Math.sin(now / 3000 + idx * 1.4) * 1.8);
    const nextLevel = Math.max(5, Math.min(98, Number((t.levelPercent + delta).toFixed(1))));
    return {
      ...t,
      levelPercent: nextLevel,
      lastUplinkAt: prev.gatewayOnline ? now : t.lastUplinkAt,
    };
  });
  const levels = [
    nextTanks[0]!.levelPercent,
    nextTanks[1]!.levelPercent,
    nextTanks[2]!.levelPercent,
    nextTanks[3]!.levelPercent,
    nextTanks[4]!.levelPercent,
  ] as [number, number, number, number, number];
  return {
    ...prev,
    uplinkCount: prev.gatewayOnline ? prev.uplinkCount + 1 : prev.uplinkCount,
    tanks: nextTanks,
    history: [...prev.history, { at: now, levels }].slice(-24),
  };
}

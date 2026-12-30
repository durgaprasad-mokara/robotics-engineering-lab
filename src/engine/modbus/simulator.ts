import { appendRtuCrc, computeModbusLrc, verifyRtuCrc } from './crc';
import { buildTcpRequest, parseTcpResponse } from './protocol';
import type { BaudRate, ParityMode, StopBitsMode } from './types';

export interface VirtualSlaveFaultConfig {
  forceTimeout?: boolean;
  corruptCrc?: boolean;
  cableDisconnected?: boolean;
  expectedBaud?: BaudRate;
  expectedParity?: ParityMode;
  expectedStopBits?: StopBitsMode;
  unsupportedFunctions?: number[];
}

export interface VirtualSlaveDevice {
  slaveId: number;
  name: string;
  coils: Map<number, boolean>;
  discreteInputs: Map<number, boolean>;
  holdingRegisters: Map<number, number>;
  inputRegisters: Map<number, number>;
  faults: VirtualSlaveFaultConfig;
}

/**
 * Deterministic Virtual Modbus Slave for automated tests and explicitly-labeled [SIMULATED] practice.
 * Implements Modbus Application Protocol V1.1b3 exception codes and RTU CRC-16/MODBUS.
 */
export class VirtualModbusBus {
  private slaves = new Map<number, VirtualSlaveDevice>();
  public busBaud: BaudRate = 9600;
  public busParity: ParityMode = 'even';
  public busStopBits: StopBitsMode = 1;

  constructor() {
    // Seed Slave 1 as a simulated 3-phase energy meter example
    this.addEnergyMeterSlave(1, 'Simulated Energy Meter (Slave 1)');
    // Seed Slave 3 as a simulated temperature controller on the same RS485 bus
    this.addTempControllerSlave(3, 'Simulated Temperature Controller (Slave 3)');
  }

  addSlave(device: VirtualSlaveDevice): void {
    this.slaves.set(device.slaveId, device);
  }

  getSlave(slaveId: number): VirtualSlaveDevice | undefined {
    return this.slaves.get(slaveId);
  }

  setSerialParams(baudRate: BaudRate, parity: ParityMode, stopBits: StopBitsMode): void {
    this.busBaud = baudRate;
    this.busParity = parity;
    this.busStopBits = stopBits;
  }

  addEnergyMeterSlave(slaveId: number, name: string): VirtualSlaveDevice {
    const holding = new Map<number, number>();
    const input = new Map<number, number>();
    const coils = new Map<number, boolean>([[0, true], [1, false]]);
    const discrete = new Map<number, boolean>([[0, true], [1, false]]);

    // Populate realistic energy meter registers (INT16/UINT16 + FLOAT32 pairs)
    // 0: Voltage L1 (230.4 V -> 2304 with scale 0.1)
    holding.set(0, 2304);
    input.set(0, 2304);
    // 1: Current L1 (12.50 A -> 1250 with scale 0.01)
    holding.set(1, 1250);
    input.set(1, 1250);
    // 2..3: Active Power FLOAT32 ABCD = 2875.5 W (0x4533B800)
    const pBuf = new ArrayBuffer(4);
    new DataView(pBuf).setFloat32(0, 2875.5, false);
    const pDv = new DataView(pBuf);
    holding.set(2, pDv.getUint16(0, false));
    holding.set(3, pDv.getUint16(2, false));
    input.set(2, pDv.getUint16(0, false));
    input.set(3, pDv.getUint16(2, false));
    // 4: Power Factor INT16 (0.985 -> 985 with scale 0.001)
    holding.set(4, 985);
    input.set(4, 985);
    // 5: Frequency UINT16 (50.00 Hz -> 5000 with scale 0.01)
    holding.set(5, 5000);
    input.set(5, 5000);
    // 6..7: Active Energy UINT32 ABCD = 148250 Wh (148.250 kWh)
    holding.set(6, 0x0002);
    holding.set(7, 0x431a);
    input.set(6, 0x0002);
    input.set(7, 0x431a);
    // 8: Reactive Power INT16 (-145 var) -> 0xFF6F
    holding.set(8, 0xff6f);
    input.set(8, 0xff6f);
    // 9: Apparent Power UINT16 (2890 VA)
    holding.set(9, 2890);
    input.set(9, 2890);

    const dev: VirtualSlaveDevice = {
      slaveId,
      name,
      coils,
      discreteInputs: discrete,
      holdingRegisters: holding,
      inputRegisters: input,
      faults: { expectedBaud: 9600, expectedParity: 'even', expectedStopBits: 1 },
    };
    this.slaves.set(slaveId, dev);
    return dev;
  }

  addTempControllerSlave(slaveId: number, name: string): VirtualSlaveDevice {
    const holding = new Map<number, number>([
      [0, 248], // PV: 24.8 °C (scale 0.1)
      [1, 300], // SV: 30.0 °C (scale 0.1)
      [2, 1],   // Output state: Heating ON
      [3, 0xffec], // Signed offset -20 (-2.0 °C)
    ]);
    const input = new Map<number, number>([[0, 248], [1, 300]]);
    const dev: VirtualSlaveDevice = {
      slaveId,
      name,
      coils: new Map([[0, true]]),
      discreteInputs: new Map([[0, false]]),
      holdingRegisters: holding,
      inputRegisters: input,
      faults: { expectedBaud: 9600, expectedParity: 'even', expectedStopBits: 1 },
    };
    this.slaves.set(slaveId, dev);
    return dev;
  }

  /** Processes a raw Modbus RTU request frame and returns a raw RTU response (or null on timeout/framing error). */
  processRtuFrame(requestFrame: readonly number[]): number[] | null {
    if (requestFrame.length < 4) return null;
    const crc = verifyRtuCrc(requestFrame);
    if (!crc.valid) return null; // Slaves silently ignore frames with bad CRC

    const slaveId = requestFrame[0]! & 0xff;
    const dev = this.slaves.get(slaveId);
    if (!dev) return null; // No response -> timeout

    const f = dev.faults;
    if (f.cableDisconnected || f.forceTimeout) return null;
    if (f.expectedBaud && f.expectedBaud !== this.busBaud) return null;
    if (f.expectedParity && f.expectedParity !== this.busParity) return null;
    if (f.expectedStopBits && f.expectedStopBits !== this.busStopBits) return null;

    const pdu = requestFrame.slice(1, requestFrame.length - 2);
    const respPdu = this.processPdu(dev, pdu);
    let out = appendRtuCrc([slaveId, ...respPdu]);
    if (f.corruptCrc && out.length >= 2) {
      out = [...out.slice(0, -1), out[out.length - 1]! ^ 0xff];
    }
    return out;
  }

  /** Processes a Modbus TCP request frame and returns a Modbus TCP response frame (or null on timeout). */
  processTcpFrame(requestFrame: readonly number[]): number[] | null {
    if (requestFrame.length < 9) return null;
    const txId = ((requestFrame[0]! & 0xff) << 8) | (requestFrame[1]! & 0xff);
    const unitId = requestFrame[6]! & 0xff;
    const dev = this.slaves.get(unitId);
    if (!dev || dev.faults.forceTimeout || dev.faults.cableDisconnected) return null;

    const pdu = requestFrame.slice(7);
    const respPdu = this.processPdu(dev, pdu);
    const length = 1 + respPdu.length;
    return [
      (txId >>> 8) & 0xff,
      txId & 0xff,
      0x00,
      0x00,
      (length >>> 8) & 0xff,
      length & 0xff,
      unitId,
      ...respPdu,
    ];
  }

  /** Processes a Modbus ASCII frame (:...CRLF) and returns response string or null. */
  processAsciiFrame(frame: string): string | null {
    const trimmed = frame.trim();
    if (!trimmed.startsWith(':') || trimmed.length < 9) return null;
    const hex = trimmed.slice(1);
    if (hex.length % 2 !== 0) return null;
    const bytes: number[] = [];
    for (let i = 0; i < hex.length; i += 2) {
      const v = parseInt(hex.slice(i, i + 2), 16);
      if (Number.isNaN(v)) return null;
      bytes.push(v);
    }
    const payload = bytes.slice(0, -1);
    const lrc = bytes[bytes.length - 1]!;
    if (computeModbusLrc(payload) !== lrc) return null;

    const slaveId = payload[0]!;
    const dev = this.slaves.get(slaveId);
    if (!dev || dev.faults.forceTimeout || dev.faults.cableDisconnected) return null;

    const respPdu = this.processPdu(dev, payload.slice(1));
    const respBody = [slaveId, ...respPdu];
    const respLrc = computeModbusLrc(respBody);
    const outHex = [...respBody, respLrc].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join('');
    return `:${outHex}\r\n`;
  }

  private processPdu(dev: VirtualSlaveDevice, pdu: readonly number[]): number[] {
    const fc = pdu[0]! & 0xff;
    if (dev.faults.unsupportedFunctions?.includes(fc)) {
      return [fc | 0x80, 0x01]; // Illegal Function
    }
    const addr = ((pdu[1] ?? 0) << 8) | (pdu[2] ?? 0);

    if (fc === 0x01 || fc === 0x02) {
      const qty = ((pdu[3] ?? 0) << 8) | (pdu[4] ?? 0);
      if (qty < 1 || qty > 2000) return [fc | 0x80, 0x03];
      const map = fc === 0x01 ? dev.coils : dev.discreteInputs;
      for (let i = 0; i < qty; i++) {
        if (!map.has(addr + i)) return [fc | 0x80, 0x02]; // Illegal Data Address
      }
      const byteCount = Math.ceil(qty / 8);
      const data = new Array<number>(byteCount).fill(0);
      for (let i = 0; i < qty; i++) {
        if (map.get(addr + i)) data[Math.floor(i / 8)]! |= 1 << (i % 8);
      }
      return [fc, byteCount, ...data];
    }

    if (fc === 0x03 || fc === 0x04) {
      const qty = ((pdu[3] ?? 0) << 8) | (pdu[4] ?? 0);
      if (qty < 1 || qty > 125) return [fc | 0x80, 0x03];
      const map = fc === 0x03 ? dev.holdingRegisters : dev.inputRegisters;
      const data: number[] = [];
      for (let i = 0; i < qty; i++) {
        if (!map.has(addr + i)) return [fc | 0x80, 0x02];
        const v = map.get(addr + i)! & 0xffff;
        data.push((v >>> 8) & 0xff, v & 0xff);
      }
      return [fc, qty * 2, ...data];
    }

    if (fc === 0x05) {
      const valHi = pdu[3] ?? 0;
      const valLo = pdu[4] ?? 0;
      if (!dev.coils.has(addr)) return [fc | 0x80, 0x02];
      if (!((valHi === 0xff && valLo === 0x00) || (valHi === 0x00 && valLo === 0x00))) {
        return [fc | 0x80, 0x03];
      }
      dev.coils.set(addr, valHi === 0xff);
      return [...pdu];
    }

    if (fc === 0x06) {
      const val = ((pdu[3] ?? 0) << 8) | (pdu[4] ?? 0);
      if (!dev.holdingRegisters.has(addr)) return [fc | 0x80, 0x02];
      dev.holdingRegisters.set(addr, val & 0xffff);
      return [...pdu];
    }

    if (fc === 0x0f) {
      const qty = ((pdu[3] ?? 0) << 8) | (pdu[4] ?? 0);
      if (qty < 1 || qty > 1968) return [fc | 0x80, 0x03];
      for (let i = 0; i < qty; i++) {
        if (!dev.coils.has(addr + i)) return [fc | 0x80, 0x02];
      }
      for (let i = 0; i < qty; i++) {
        const byte = pdu[6 + Math.floor(i / 8)] ?? 0;
        dev.coils.set(addr + i, ((byte >>> (i % 8)) & 1) === 1);
      }
      return [fc, pdu[1]!, pdu[2]!, pdu[3]!, pdu[4]!];
    }

    if (fc === 0x10) {
      const qty = ((pdu[3] ?? 0) << 8) | (pdu[4] ?? 0);
      if (qty < 1 || qty > 123) return [fc | 0x80, 0x03];
      for (let i = 0; i < qty; i++) {
        if (!dev.holdingRegisters.has(addr + i)) return [fc | 0x80, 0x02];
      }
      for (let i = 0; i < qty; i++) {
        const hi = pdu[6 + i * 2] ?? 0;
        const lo = pdu[7 + i * 2] ?? 0;
        dev.holdingRegisters.set(addr + i, ((hi << 8) | lo) & 0xffff);
      }
      return [fc, pdu[1]!, pdu[2]!, pdu[3]!, pdu[4]!];
    }

    return [fc | 0x80, 0x01]; // Illegal Function
  }
}

export function createTestTcpHelper(bus: VirtualModbusBus, slaveId: number, address: number, quantity: number) {
  const tx = buildTcpRequest({ slaveId, functionCode: 0x03, address, quantity, transactionId: 42 });
  const rx = bus.processTcpFrame(tx);
  return rx ? parseTcpResponse(rx, 42, quantity) : null;
}

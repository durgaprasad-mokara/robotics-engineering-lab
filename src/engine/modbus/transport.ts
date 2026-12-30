import { parseRtuResponse, parseTcpResponse, type ParsedResponse } from './protocol';
import { VirtualModbusBus } from './simulator';
import type {
  ConnectionStatus,
  ConnectionTransportKind,
  ModbusProtocol,
  SerialConfig,
  TcpConfig,
} from './types';

export interface TransportResult {
  rxBytes: number[];
  parsed: ParsedResponse | null;
  status: 'ok' | 'timeout' | 'crc_error' | 'exception' | 'frame_error';
  latencyMs: number;
  error?: string;
}

export interface ModbusTransport {
  readonly kind: ConnectionTransportKind;
  readonly isSimulated: boolean;
  readonly label: string;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  transact(
    txBytes: number[],
    protocol: ModbusProtocol,
    expectedSlaveId: number,
    expectedQty: number,
    timeoutMs: number,
    transactionId?: number,
  ): Promise<TransportResult>;
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

/**
 * Real Browser Web Serial Transport for USB-to-RS485 / USB-to-RS232 / USB-CDC adapters.
 * Never accesses hardware without explicit user gesture via navigator.serial.requestPort().
 * Serializes all bus transactions through a promise queue to prevent overlapping RS485 requests.
 */
export class WebSerialTransport implements ModbusTransport {
  readonly kind: ConnectionTransportKind = 'web_serial';
  readonly isSimulated = false;
  public label = 'USB Serial (Web Serial API)';
  private port: any = null;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private config: SerialConfig) {}

  updateConfig(config: SerialConfig): void {
    this.config = config;
  }

  isConnected(): boolean {
    return this.port !== null && Boolean(this.port.readable && this.port.writable);
  }

  async connect(): Promise<void> {
    if (!isWebSerialSupported()) {
      throw new Error('Web Serial API is not supported in this browser. Use desktop Chrome/Edge or the Local Modbus Agent.');
    }
    const navSerial = (navigator as any).serial;
    // Only invoked from explicit user click
    const selectedPort = await navSerial.requestPort();
    await selectedPort.open({
      baudRate: this.config.baudRate,
      dataBits: this.config.dataBits,
      parity: this.config.parity,
      stopBits: this.config.stopBits,
    });
    const info = selectedPort.getInfo?.() ?? {};
    const vid = info.usbVendorId ? `0x${info.usbVendorId.toString(16).toUpperCase().padStart(4, '0')}` : '';
    const pid = info.usbProductId ? `0x${info.usbProductId.toString(16).toUpperCase().padStart(4, '0')}` : '';
    this.label = vid ? `USB Serial (VID:${vid} PID:${pid})` : 'USB Serial Adapter';
    this.port = selectedPort;
  }

  async reconnect(): Promise<void> {
    if (!this.port) {
      await this.connect();
      return;
    }
    try {
      await this.port.close();
    } catch { /* ignore */ }
    await this.port.open({
      baudRate: this.config.baudRate,
      dataBits: this.config.dataBits,
      parity: this.config.parity,
      stopBits: this.config.stopBits,
    });
  }

  async disconnect(): Promise<void> {
    const p = this.port;
    this.port = null;
    if (p) {
      try { await p.close(); } catch { /* ignore */ }
    }
  }

  transact(
    txBytes: number[],
    protocol: ModbusProtocol,
    expectedSlaveId: number,
    expectedQty: number,
    timeoutMs: number,
  ): Promise<TransportResult> {
    const job = this.queue.then(() =>
      this.executeTransaction(txBytes, protocol, expectedSlaveId, expectedQty, timeoutMs),
    );
    this.queue = job.catch(() => undefined);
    return job;
  }

  private async executeTransaction(
    txBytes: number[],
    protocol: ModbusProtocol,
    expectedSlaveId: number,
    expectedQty: number,
    timeoutMs: number,
  ): Promise<TransportResult> {
    const start = performance.now();
    if (!this.port?.writable || !this.port?.readable) {
      return { rxBytes: [], parsed: null, status: 'frame_error', latencyMs: 0, error: 'Serial port is not open.' };
    }

    const writer = this.port.writable.getWriter();
    try {
      await writer.write(new Uint8Array(txBytes));
    } finally {
      writer.releaseLock();
    }

    const reader = this.port.readable.getReader();
    const rxBytes: number[] = [];
    const deadline = Date.now() + timeoutMs;

    try {
      while (Date.now() < deadline) {
        const remaining = Math.max(20, deadline - Date.now());
        const readPromise = reader.read();
        const timeoutPromise = new Promise<{ done: true; value?: undefined; timedOut: true }>((resolve) =>
          setTimeout(() => resolve({ done: true, timedOut: true }), Math.min(remaining, rxBytes.length > 0 ? 45 : remaining)),
        );
        const res: any = await Promise.race([readPromise, timeoutPromise]);
        if (res.timedOut) {
          if (rxBytes.length > 0) break; // Inter-frame silence reached
          continue;
        }
        if (res.done) break;
        if (res.value) {
          for (const b of res.value as Uint8Array) rxBytes.push(b);
          if (protocol === 'rtu' && rxBytes.length >= 5) {
            const fc = rxBytes[1]!;
            if ((fc & 0x80) !== 0 && rxBytes.length >= 5) break;
            if ((fc === 0x01 || fc === 0x02 || fc === 0x03 || fc === 0x04) && rxBytes.length >= 5 + rxBytes[2]!) break;
            if ((fc === 0x05 || fc === 0x06 || fc === 0x0f || fc === 0x10) && rxBytes.length >= 8) break;
          }
        }
      }
    } finally {
      try { await reader.cancel(); } catch { /* ignore */ }
      reader.releaseLock();
    }

    const latencyMs = Math.round(performance.now() - start);
    if (rxBytes.length === 0) {
      return { rxBytes: [], parsed: null, status: 'timeout', latencyMs, error: `No response within ${timeoutMs} ms.` };
    }

    if (protocol === 'rtu') {
      const parsed = parseRtuResponse(rxBytes, expectedSlaveId, expectedQty);
      if (parsed.crcResult && !parsed.crcResult.valid) {
        return { rxBytes, parsed, status: 'crc_error', latencyMs, error: parsed.error };
      }
      if (parsed.isException) {
        return { rxBytes, parsed, status: 'exception', latencyMs, error: parsed.error };
      }
      return { rxBytes, parsed, status: parsed.valid ? 'ok' : 'frame_error', latencyMs, error: parsed.error };
    }

    return { rxBytes, parsed: null, status: 'ok', latencyMs };
  }
}

/**
 * Local Windows Modbus Agent Transport (fallback when browser Web Serial is unavailable).
 * Requires explicit agent URL and pairing token.
 */
export class LocalAgentTransport implements ModbusTransport {
  readonly kind: ConnectionTransportKind = 'local_agent';
  readonly isSimulated = false;
  public label = 'Local Modbus Agent';
  private connected = false;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private baseUrl: string,
    private token: string,
    private serial: SerialConfig,
  ) {}

  isConnected(): boolean {
    return this.connected;
  }

  async listPorts(): Promise<Array<{ path: string; description: string }>> {
    const r = await fetch(`${this.baseUrl.replace(/\/$/, '')}/ports`, {
      headers: { Authorization: `Bearer ${this.token}` },
    });
    if (!r.ok) throw new Error(`Agent returned HTTP ${r.status}`);
    const data = await r.json();
    return data.ports ?? [];
  }

  async connect(): Promise<void> {
    const r = await fetch(`${this.baseUrl.replace(/\/$/, '')}/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.token}` },
      body: JSON.stringify({
        port: this.serial.portLabel,
        baudRate: this.serial.baudRate,
        dataBits: this.serial.dataBits,
        parity: this.serial.parity,
        stopBits: this.serial.stopBits,
      }),
    });
    if (!r.ok) {
      const msg = await r.text().catch(() => r.statusText);
      throw new Error(`Local Agent connect failed: ${msg}`);
    }
    this.connected = true;
    this.label = `Local Agent (${this.serial.portLabel || 'COM'})`;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    try {
      await fetch(`${this.baseUrl.replace(/\/$/, '')}/disconnect`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.token}` },
      });
    } catch { /* ignore */ }
  }

  transact(
    txBytes: number[],
    protocol: ModbusProtocol,
    expectedSlaveId: number,
    expectedQty: number,
    timeoutMs: number,
  ): Promise<TransportResult> {
    const job = this.queue.then(async () => {
      const start = performance.now();
      const r = await fetch(`${this.baseUrl.replace(/\/$/, '')}/transact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.token}` },
        body: JSON.stringify({ txBytes, timeoutMs }),
      });
      const latencyMs = Math.round(performance.now() - start);
      if (!r.ok) {
        return { rxBytes: [], parsed: null, status: 'frame_error' as const, latencyMs, error: `Agent HTTP ${r.status}` };
      }
      const data = (await r.json()) as { rxBytes?: number[]; error?: string };
      const rxBytes = data.rxBytes ?? [];
      if (rxBytes.length === 0) {
        return { rxBytes: [], parsed: null, status: 'timeout' as const, latencyMs, error: data.error ?? `Timeout after ${timeoutMs} ms` };
      }
      const parsed = protocol === 'rtu' ? parseRtuResponse(rxBytes, expectedSlaveId, expectedQty) : null;
      const status =
        parsed?.crcResult && !parsed.crcResult.valid
          ? ('crc_error' as const)
          : parsed?.isException
            ? ('exception' as const)
            : parsed?.valid
              ? ('ok' as const)
              : ('frame_error' as const);
      return { rxBytes, parsed, status, latencyMs, error: parsed?.error };
    });
    this.queue = job.catch(() => undefined);
    return job;
  }
}

/**
 * Modbus TCP/IP Transport via the Next.js backend bridge (/api/modbus/tcp).
 */
export class TcpBridgeTransport implements ModbusTransport {
  readonly kind: ConnectionTransportKind = 'modbus_tcp';
  readonly isSimulated = false;
  public label = 'Modbus TCP/IP';
  private connected = false;

  constructor(private tcp: TcpConfig) {}

  isConnected(): boolean {
    return this.connected;
  }

  async connect(): Promise<void> {
    if (!this.tcp.host.trim()) throw new Error('Modbus TCP host/IP is required.');
    this.connected = true;
    this.label = `Modbus TCP (${this.tcp.host}:${this.tcp.port})`;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  async transact(
    txBytes: number[],
    _protocol: ModbusProtocol,
    _expectedSlaveId: number,
    expectedQty: number,
    timeoutMs: number,
    transactionId = 1,
  ): Promise<TransportResult> {
    const start = performance.now();
    const r = await fetch('/api/modbus/tcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        host: this.tcp.host,
        port: this.tcp.port,
        timeoutMs: timeoutMs || this.tcp.timeoutMs,
        txBytes,
      }),
    });
    const latencyMs = Math.round(performance.now() - start);
    const data = (await r.json().catch(() => ({}))) as { rxBytes?: number[]; error?: string };
    if (!r.ok || !data.rxBytes?.length) {
      return {
        rxBytes: data.rxBytes ?? [],
        parsed: null,
        status: data.error?.toLowerCase().includes('timeout') ? 'timeout' : 'frame_error',
        latencyMs,
        error: data.error ?? `TCP error (HTTP ${r.status})`,
      };
    }
    const parsed = parseTcpResponse(data.rxBytes, transactionId, expectedQty);
    const status = parsed.isException ? 'exception' : parsed.valid ? 'ok' : 'frame_error';
    return { rxBytes: data.rxBytes, parsed, status, latencyMs, error: parsed.error };
  }
}

/**
 * Explicitly-labeled [SIMULATED] Virtual Modbus Bus Transport.
 * Never claims to be real physical hardware.
 */
export class SimulatedTransport implements ModbusTransport {
  readonly kind: ConnectionTransportKind = 'simulated';
  readonly isSimulated = true;
  public label = 'SIMULATED Virtual Modbus Bus';
  private connected = false;

  constructor(public readonly bus = new VirtualModbusBus()) {}

  isConnected(): boolean {
    return this.connected;
  }

  async connect(): Promise<void> {
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  async transact(
    txBytes: number[],
    protocol: ModbusProtocol,
    expectedSlaveId: number,
    expectedQty: number,
    _timeoutMs: number,
    transactionId = 1,
  ): Promise<TransportResult> {
    const start = performance.now();
    if (!this.connected) {
      return { rxBytes: [], parsed: null, status: 'frame_error', latencyMs: 0, error: 'Simulated bus is disconnected.' };
    }
    if (protocol === 'tcp') {
      const rx = this.bus.processTcpFrame(txBytes);
      const latencyMs = Math.max(2, Math.round(performance.now() - start));
      if (!rx) return { rxBytes: [], parsed: null, status: 'timeout', latencyMs, error: 'Simulated slave timeout.' };
      const parsed = parseTcpResponse(rx, transactionId, expectedQty);
      return { rxBytes: rx, parsed, status: parsed.isException ? 'exception' : parsed.valid ? 'ok' : 'frame_error', latencyMs, error: parsed.error };
    }
    const rx = this.bus.processRtuFrame(txBytes);
    const latencyMs = Math.max(3, Math.round(performance.now() - start));
    if (!rx) return { rxBytes: [], parsed: null, status: 'timeout', latencyMs, error: 'Simulated slave timeout (check baud/parity/slave ID).' };
    const parsed = parseRtuResponse(rx, expectedSlaveId, expectedQty);
    const status =
      parsed.crcResult && !parsed.crcResult.valid
        ? 'crc_error'
        : parsed.isException
          ? 'exception'
          : parsed.valid
            ? 'ok'
            : 'frame_error';
    return { rxBytes: rx, parsed, status, latencyMs, error: parsed.error };
  }
}

export function mapTransportStatusToConnectionStatus(tStatus: TransportResult['status']): ConnectionStatus {
  switch (tStatus) {
    case 'ok': return 'connected';
    case 'timeout': return 'timeout';
    case 'crc_error': return 'crc_error';
    case 'exception': return 'exception';
    case 'frame_error': return 'config_error';
  }
}

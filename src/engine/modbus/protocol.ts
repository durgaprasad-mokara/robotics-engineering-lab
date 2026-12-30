import { appendRtuCrc, bytesToHex, computeModbusLrc, verifyRtuCrc } from './crc';
import type {
  AddressConvention,
  CrcCheckResult,
  FunctionCode,
  ModbusProtocol,
  RegisterType,
} from './types';

export const MODBUS_EXCEPTIONS: Record<number, { name: string; meaning: string; action: string }> = {
  0x01: {
    name: 'Illegal Function',
    meaning: 'The slave device does not support the requested function code.',
    action: 'Check the device manual for supported function codes (e.g. FC03 vs FC04).',
  },
  0x02: {
    name: 'Illegal Data Address',
    meaning: 'The requested register address or address+quantity range is outside the device map.',
    action: 'Verify 0-based protocol offset vs 1-based reference (e.g. 40001 -> 0) and word count.',
  },
  0x03: {
    name: 'Illegal Data Value',
    meaning: 'A value in the query data field is not allowable (or quantity exceeds device limit).',
    action: 'Check quantity limits (1–125 registers) or valid parameter range for writes.',
  },
  0x04: {
    name: 'Server Device Failure',
    meaning: 'An unrecoverable internal error occurred while the slave tried to perform the action.',
    action: 'Inspect device health, power supply, and sensor wiring.',
  },
  0x05: {
    name: 'Acknowledge',
    meaning: 'The slave accepted the request and is processing a long-duration command.',
    action: 'Increase timeout or poll status later.',
  },
  0x06: {
    name: 'Server Device Busy',
    meaning: 'The slave is engaged in a long-duration program command.',
    action: 'Increase polling interval and retry.',
  },
  0x08: {
    name: 'Memory Parity Error',
    meaning: 'Extended file memory failed a consistency check.',
    action: 'Check device diagnostics or memory integrity.',
  },
  0x0a: {
    name: 'Gateway Path Unavailable',
    meaning: 'The Modbus gateway could not allocate an internal communication path.',
    action: 'Check gateway routing table and downstream bus.',
  },
  0x0b: {
    name: 'Gateway Target Device Failed to Respond',
    meaning: 'No response was obtained from the target slave behind the gateway.',
    action: 'Verify downstream RS485 wiring, slave ID, baud rate, and power.',
  },
};

export const FUNCTION_CODE_META: Record<
  FunctionCode,
  { code: FunctionCode; hex: string; name: string; isWrite: boolean; registerType: RegisterType; maxQuantity: number }
> = {
  0x01: { code: 0x01, hex: '0x01', name: 'Read Coils', isWrite: false, registerType: 'coil', maxQuantity: 2000 },
  0x02: { code: 0x02, hex: '0x02', name: 'Read Discrete Inputs', isWrite: false, registerType: 'discrete', maxQuantity: 2000 },
  0x03: { code: 0x03, hex: '0x03', name: 'Read Holding Registers', isWrite: false, registerType: 'holding', maxQuantity: 125 },
  0x04: { code: 0x04, hex: '0x04', name: 'Read Input Registers', isWrite: false, registerType: 'input', maxQuantity: 125 },
  0x05: { code: 0x05, hex: '0x05', name: 'Write Single Coil', isWrite: true, registerType: 'coil', maxQuantity: 1 },
  0x06: { code: 0x06, hex: '0x06', name: 'Write Single Register', isWrite: true, registerType: 'holding', maxQuantity: 1 },
  0x0f: { code: 0x0f, hex: '0x0F', name: 'Write Multiple Coils', isWrite: true, registerType: 'coil', maxQuantity: 1968 },
  0x10: { code: 0x10, hex: '0x10', name: 'Write Multiple Registers', isWrite: true, registerType: 'holding', maxQuantity: 123 },
};

export interface AddressResolution {
  reference: number;
  protocolAddress: number;
  registerType: RegisterType;
  convention: AddressConvention;
  offsetApplied: number;
  explanation: string;
}

/**
 * Converts a device-manual register reference to a 0-based protocol address explicitly.
 * Never silently alters an address without returning the exact conversion explanation.
 */
export function resolveProtocolAddress(
  reference: number,
  registerType: RegisterType,
  convention: AddressConvention,
): AddressResolution {
  const ref = Math.max(0, Math.floor(reference));
  if (convention === 'zero_based') {
    return {
      reference: ref,
      protocolAddress: ref,
      registerType,
      convention,
      offsetApplied: 0,
      explanation: `0-based protocol address: reference ${ref} is transmitted directly as ${ref} (0x${ref.toString(16).toUpperCase().padStart(4, '0')}).`,
    };
  }

  // 1-based / Modicon reference notation:
  // Coils: 00001-09999 -> subtract 1
  // Discrete Inputs: 10001-19999 -> subtract 10001
  // Input Registers: 30001-39999 -> subtract 30001
  // Holding Registers: 40001-49999 -> subtract 40001 (or 400001 for 6-digit)
  let base = 1;
  if (registerType === 'coil') base = 1;
  else if (registerType === 'discrete' && ref >= 10001 && ref <= 19999) base = 10001;
  else if (registerType === 'input' && ref >= 30001 && ref <= 39999) base = 30001;
  else if (registerType === 'holding' && ref >= 400001) base = 400001;
  else if (registerType === 'holding' && ref >= 40001 && ref <= 49999) base = 40001;
  else if (ref >= 1) base = 1;

  const protocolAddress = Math.max(0, ref - base);
  return {
    reference: ref,
    protocolAddress,
    registerType,
    convention,
    offsetApplied: -base,
    explanation: `1-based Modicon notation: manual reference ${ref} − ${base} = protocol offset ${protocolAddress} (0x${protocolAddress.toString(16).toUpperCase().padStart(4, '0')}).`,
  };
}

export interface ModbusRequestParams {
  slaveId: number;
  functionCode: FunctionCode;
  address: number;
  quantity?: number;
  values?: number[];
  coilValues?: boolean[];
  transactionId?: number;
}

export function validateRequestParams(params: ModbusRequestParams): string | null {
  const { slaveId, functionCode, address } = params;
  if (!Number.isInteger(slaveId) || slaveId < 1 || slaveId > 247) {
    return `Slave ID ${slaveId} is out of valid unicast range (1–247).`;
  }
  if (!Number.isInteger(address) || address < 0 || address > 0xffff) {
    return `Protocol address ${address} is out of 16-bit range (0–65535).`;
  }
  const meta = FUNCTION_CODE_META[functionCode];
  if (!meta) return `Unsupported function code: ${functionCode}`;

  if (functionCode === 0x01 || functionCode === 0x02 || functionCode === 0x03 || functionCode === 0x04) {
    const qty = params.quantity ?? 1;
    if (!Number.isInteger(qty) || qty < 1 || qty > meta.maxQuantity) {
      return `${meta.name} quantity ${qty} must be between 1 and ${meta.maxQuantity}.`;
    }
    if (address + qty > 0x10000) {
      return `Address range ${address}..${address + qty - 1} exceeds 65535.`;
    }
  } else if (functionCode === 0x0f) {
    const coils = params.coilValues ?? [];
    if (coils.length < 1 || coils.length > meta.maxQuantity) {
      return `Write Multiple Coils count ${coils.length} must be between 1 and ${meta.maxQuantity}.`;
    }
  } else if (functionCode === 0x10) {
    const vals = params.values ?? [];
    if (vals.length < 1 || vals.length > meta.maxQuantity) {
      return `Write Multiple Registers count ${vals.length} must be between 1 and ${meta.maxQuantity}.`;
    }
  }
  return null;
}

export function buildPdu(params: ModbusRequestParams): number[] {
  const err = validateRequestParams(params);
  if (err) throw new Error(err);

  const addrHi = (params.address >>> 8) & 0xff;
  const addrLo = params.address & 0xff;
  const fc = params.functionCode;

  if (fc === 0x01 || fc === 0x02 || fc === 0x03 || fc === 0x04) {
    const qty = params.quantity ?? 1;
    return [fc, addrHi, addrLo, (qty >>> 8) & 0xff, qty & 0xff];
  }
  if (fc === 0x05) {
    const on = params.coilValues?.[0] ?? Boolean(params.values?.[0]);
    return [fc, addrHi, addrLo, on ? 0xff : 0x00, 0x00];
  }
  if (fc === 0x06) {
    const val = (params.values?.[0] ?? 0) & 0xffff;
    return [fc, addrHi, addrLo, (val >>> 8) & 0xff, val & 0xff];
  }
  if (fc === 0x0f) {
    const coils = params.coilValues ?? [];
    const qty = coils.length;
    const byteCount = Math.ceil(qty / 8);
    const data = new Array<number>(byteCount).fill(0);
    for (let i = 0; i < qty; i++) {
      if (coils[i]) data[Math.floor(i / 8)]! |= 1 << (i % 8);
    }
    return [fc, addrHi, addrLo, (qty >>> 8) & 0xff, qty & 0xff, byteCount, ...data];
  }
  // 0x10 Write Multiple Registers
  const vals = params.values ?? [];
  const qty = vals.length;
  const byteCount = qty * 2;
  const pdu = [fc, addrHi, addrLo, (qty >>> 8) & 0xff, qty & 0xff, byteCount];
  for (const v of vals) {
    pdu.push((v >>> 8) & 0xff, v & 0xff);
  }
  return pdu;
}

export function buildRtuRequest(params: ModbusRequestParams): number[] {
  const pdu = buildPdu(params);
  return appendRtuCrc([params.slaveId & 0xff, ...pdu]);
}

export function buildAsciiRequest(params: ModbusRequestParams): string {
  const pdu = buildPdu(params);
  const body = [params.slaveId & 0xff, ...pdu];
  const lrc = computeModbusLrc(body);
  const hex = [...body, lrc].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join('');
  return `:${hex}\r\n`;
}

export function buildTcpRequest(params: ModbusRequestParams): number[] {
  const pdu = buildPdu(params);
  const txId = (params.transactionId ?? 1) & 0xffff;
  const length = 1 + pdu.length; // Unit ID + PDU
  return [
    (txId >>> 8) & 0xff,
    txId & 0xff,
    0x00,
    0x00, // Protocol ID = 0x0000 (Modbus)
    (length >>> 8) & 0xff,
    length & 0xff,
    params.slaveId & 0xff,
    ...pdu,
  ];
}

export interface ParsedResponse {
  valid: boolean;
  protocol: ModbusProtocol;
  slaveId: number;
  functionCode: number;
  isException: boolean;
  exceptionCode?: number;
  exceptionName?: string;
  crcResult?: CrcCheckResult;
  transactionId?: number;
  dataBytes: number[];
  registers: number[];
  coils: boolean[];
  error?: string;
}

export function parsePduResponse(
  slaveId: number,
  pdu: readonly number[],
  protocol: ModbusProtocol,
  expectedQty?: number,
): ParsedResponse {
  if (pdu.length < 2) {
    return {
      valid: false,
      protocol,
      slaveId,
      functionCode: pdu[0] ?? 0,
      isException: false,
      dataBytes: [],
      registers: [],
      coils: [],
      error: 'Incomplete PDU: fewer than 2 bytes.',
    };
  }
  const fc = pdu[0]! & 0xff;
  if ((fc & 0x80) !== 0) {
    const origFc = fc & 0x7f;
    const excCode = pdu[1]! & 0xff;
    const excInfo = MODBUS_EXCEPTIONS[excCode];
    return {
      valid: true,
      protocol,
      slaveId,
      functionCode: origFc,
      isException: true,
      exceptionCode: excCode,
      exceptionName: excInfo?.name ?? `Exception 0x${excCode.toString(16).toUpperCase().padStart(2, '0')}`,
      dataBytes: [excCode],
      registers: [],
      coils: [],
      error: excInfo ? `${excInfo.name}: ${excInfo.meaning}` : `Modbus exception code 0x${excCode.toString(16).toUpperCase()}`,
    };
  }

  if (fc === 0x01 || fc === 0x02) {
    const byteCount = pdu[1]! & 0xff;
    if (pdu.length < 2 + byteCount) {
      return { valid: false, protocol, slaveId, functionCode: fc, isException: false, dataBytes: [], registers: [], coils: [], error: 'Truncated coil/discrete response.' };
    }
    const dataBytes = pdu.slice(2, 2 + byteCount);
    const totalBits = expectedQty ?? byteCount * 8;
    const coils: boolean[] = [];
    for (let i = 0; i < totalBits; i++) {
      const byte = dataBytes[Math.floor(i / 8)] ?? 0;
      coils.push(((byte >>> (i % 8)) & 1) === 1);
    }
    return { valid: true, protocol, slaveId, functionCode: fc, isException: false, dataBytes, registers: [], coils };
  }

  if (fc === 0x03 || fc === 0x04) {
    const byteCount = pdu[1]! & 0xff;
    if (byteCount % 2 !== 0 || pdu.length < 2 + byteCount) {
      return { valid: false, protocol, slaveId, functionCode: fc, isException: false, dataBytes: [], registers: [], coils: [], error: 'Invalid or truncated register byte count.' };
    }
    const dataBytes = pdu.slice(2, 2 + byteCount);
    const registers: number[] = [];
    for (let i = 0; i < dataBytes.length; i += 2) {
      registers.push(((dataBytes[i]! & 0xff) << 8) | (dataBytes[i + 1]! & 0xff));
    }
    return { valid: true, protocol, slaveId, functionCode: fc, isException: false, dataBytes, registers, coils: [] };
  }

  if (fc === 0x05 || fc === 0x06 || fc === 0x0f || fc === 0x10) {
    const dataBytes = pdu.slice(1);
    return { valid: true, protocol, slaveId, functionCode: fc, isException: false, dataBytes, registers: [], coils: [] };
  }

  return {
    valid: false,
    protocol,
    slaveId,
    functionCode: fc,
    isException: false,
    dataBytes: pdu.slice(1),
    registers: [],
    coils: [],
    error: `Unsupported function code 0x${fc.toString(16).toUpperCase().padStart(2, '0')} in response.`,
  };
}

export function parseRtuResponse(frame: readonly number[], expectedSlaveId?: number, expectedQty?: number): ParsedResponse {
  if (frame.length < 4) {
    return {
      valid: false,
      protocol: 'rtu',
      slaveId: frame[0] ?? 0,
      functionCode: frame[1] ?? 0,
      isException: false,
      dataBytes: [],
      registers: [],
      coils: [],
      error: `RTU frame too short (${frame.length} bytes; minimum is 4).`,
    };
  }
  const crcResult = verifyRtuCrc(frame);
  const slaveId = frame[0]! & 0xff;
  if (!crcResult.valid) {
    return {
      valid: false,
      protocol: 'rtu',
      slaveId,
      functionCode: (frame[1] ?? 0) & 0x7f,
      isException: false,
      crcResult,
      dataBytes: [],
      registers: [],
      coils: [],
      error: `CRC-16 mismatch: received 0x${crcResult.receivedWord.toString(16).toUpperCase().padStart(4, '0')}, calculated 0x${crcResult.calculatedWord.toString(16).toUpperCase().padStart(4, '0')}.`,
    };
  }
  if (expectedSlaveId !== undefined && slaveId !== expectedSlaveId) {
    return {
      valid: false,
      protocol: 'rtu',
      slaveId,
      functionCode: (frame[1] ?? 0) & 0x7f,
      isException: false,
      crcResult,
      dataBytes: [],
      registers: [],
      coils: [],
      error: `Slave ID mismatch: expected ${expectedSlaveId}, received ${slaveId}.`,
    };
  }
  const pdu = frame.slice(1, frame.length - 2);
  const parsed = parsePduResponse(slaveId, pdu, 'rtu', expectedQty);
  return { ...parsed, crcResult };
}

export function parseTcpResponse(frame: readonly number[], expectedTransactionId?: number, expectedQty?: number): ParsedResponse {
  if (frame.length < 9) {
    return {
      valid: false,
      protocol: 'tcp',
      slaveId: frame[6] ?? 0,
      functionCode: frame[7] ?? 0,
      isException: false,
      dataBytes: [],
      registers: [],
      coils: [],
      error: `Modbus TCP frame too short (${frame.length} bytes; minimum is 9).`,
    };
  }
  const transactionId = ((frame[0]! & 0xff) << 8) | (frame[1]! & 0xff);
  const protocolId = ((frame[2]! & 0xff) << 8) | (frame[3]! & 0xff);
  const length = ((frame[4]! & 0xff) << 8) | (frame[5]! & 0xff);
  const unitId = frame[6]! & 0xff;
  if (protocolId !== 0) {
    return {
      valid: false,
      protocol: 'tcp',
      slaveId: unitId,
      functionCode: frame[7] ?? 0,
      isException: false,
      transactionId,
      dataBytes: [],
      registers: [],
      coils: [],
      error: `Invalid MBAP Protocol ID: ${protocolId} (expected 0x0000).`,
    };
  }
  if (expectedTransactionId !== undefined && transactionId !== expectedTransactionId) {
    return {
      valid: false,
      protocol: 'tcp',
      slaveId: unitId,
      functionCode: frame[7] ?? 0,
      isException: false,
      transactionId,
      dataBytes: [],
      registers: [],
      coils: [],
      error: `MBAP Transaction ID mismatch: expected ${expectedTransactionId}, got ${transactionId}.`,
    };
  }
  if (frame.length < 6 + length) {
    return {
      valid: false,
      protocol: 'tcp',
      slaveId: unitId,
      functionCode: frame[7] ?? 0,
      isException: false,
      transactionId,
      dataBytes: [],
      registers: [],
      coils: [],
      error: `Truncated Modbus TCP frame: expected ${6 + length} bytes, got ${frame.length}.`,
    };
  }
  const pdu = frame.slice(7, 6 + length);
  const parsed = parsePduResponse(unitId, pdu, 'tcp', expectedQty);
  return { ...parsed, transactionId };
}

export interface FrameFieldExplanation {
  label: string;
  hex: string;
  meaning: string;
}

export function explainRtuFrame(frame: readonly number[], direction: 'tx' | 'rx'): FrameFieldExplanation[] {
  if (frame.length < 4) {
    return [{ label: 'Incomplete Frame', hex: bytesToHex(frame), meaning: 'Minimum Modbus RTU frame is 4 bytes.' }];
  }
  const out: FrameFieldExplanation[] = [];
  const slave = frame[0]! & 0xff;
  const fcRaw = frame[1]! & 0xff;
  const crc = verifyRtuCrc(frame);

  out.push({ label: 'Slave ID', hex: `0x${slave.toString(16).toUpperCase().padStart(2, '0')}`, meaning: `Target device address ${slave}` });
  if ((fcRaw & 0x80) !== 0) {
    const exc = frame[2] ?? 0;
    const info = MODBUS_EXCEPTIONS[exc];
    out.push({ label: 'Exception FC', hex: `0x${fcRaw.toString(16).toUpperCase().padStart(2, '0')}`, meaning: `Exception response for FC 0x${(fcRaw & 0x7f).toString(16).toUpperCase().padStart(2, '0')}` });
    out.push({ label: 'Exception Code', hex: `0x${exc.toString(16).toUpperCase().padStart(2, '0')}`, meaning: info ? `${info.name}: ${info.meaning}` : 'Unknown exception' });
  } else {
    const meta = FUNCTION_CODE_META[fcRaw as FunctionCode];
    out.push({ label: 'Function Code', hex: `0x${fcRaw.toString(16).toUpperCase().padStart(2, '0')}`, meaning: meta ? meta.name : 'Custom/Unknown Function' });
    if (direction === 'tx' && frame.length >= 8) {
      const addr = ((frame[2]! & 0xff) << 8) | (frame[3]! & 0xff);
      const qtyOrVal = ((frame[4]! & 0xff) << 8) | (frame[5]! & 0xff);
      out.push({ label: 'Start Address', hex: bytesToHex(frame.slice(2, 4)), meaning: `Protocol offset ${addr} (0x${addr.toString(16).toUpperCase().padStart(4, '0')})` });
      out.push({
        label: fcRaw === 0x05 || fcRaw === 0x06 ? 'Write Value' : 'Quantity',
        hex: bytesToHex(frame.slice(4, 6)),
        meaning: `${qtyOrVal} (${fcRaw === 0x05 || fcRaw === 0x06 ? 'value' : 'items'})`,
      });
      if (frame.length > 8) {
        out.push({ label: 'Payload', hex: bytesToHex(frame.slice(6, frame.length - 2)), meaning: `${frame.length - 8} write data bytes` });
      }
    } else if (direction === 'rx' && (fcRaw === 0x01 || fcRaw === 0x02 || fcRaw === 0x03 || fcRaw === 0x04) && frame.length >= 5) {
      const byteCount = frame[2]! & 0xff;
      out.push({ label: 'Byte Count', hex: `0x${byteCount.toString(16).toUpperCase().padStart(2, '0')}`, meaning: `${byteCount} data bytes follow` });
      out.push({ label: 'Data Bytes', hex: bytesToHex(frame.slice(3, frame.length - 2)), meaning: 'Register / coil payload' });
    } else if (frame.length > 4) {
      out.push({ label: 'PDU Data', hex: bytesToHex(frame.slice(2, frame.length - 2)), meaning: 'Echoed address / quantity / value' });
    }
  }

  out.push({
    label: 'CRC-16 (LO HI)',
    hex: bytesToHex(frame.slice(frame.length - 2)),
    meaning: crc.valid
      ? `VALID (0x${crc.calculatedWord.toString(16).toUpperCase().padStart(4, '0')})`
      : `INVALID (got 0x${crc.receivedWord.toString(16).toUpperCase().padStart(4, '0')}, expected 0x${crc.calculatedWord.toString(16).toUpperCase().padStart(4, '0')})`,
  });
  return out;
}

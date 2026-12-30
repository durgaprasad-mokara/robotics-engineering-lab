import { describe, expect, it } from 'vitest';
import { generateModbusClientCode } from '../src/engine/modbus/codegen';
import { computeModbusCrc16, computeModbusLrc, verifyRtuCrc } from '../src/engine/modbus/crc';
import { MODBUS_CURRICULUM } from '../src/engine/modbus/curriculum';
import { decodeRegisters, encodeValueToRegisters } from '../src/engine/modbus/decoder';
import { DEVICE_CATEGORIES, DEVICE_LIBRARY } from '../src/engine/modbus/devices';
import { createStarterModbusProjects, exportProjectJson, importProjectJson } from '../src/engine/modbus/projects';
import {
  buildAsciiRequest,
  buildRtuRequest,
  buildTcpRequest,
  parseRtuResponse,
  parseTcpResponse,
  resolveProtocolAddress,
} from '../src/engine/modbus/protocol';
import {
  attachSimulatedLg5310,
  decodeLg5310BlockData,
  getLg5310ContiguousBlocks,
} from '../src/engine/modbus/lg5310';
import { VirtualModbusBus } from '../src/engine/modbus/simulator';
import { SimulatedTransport } from '../src/engine/modbus/transport';
import type { RegisterDefinition } from '../src/engine/modbus/types';

describe('Modbus Engineering Studio — Protocol, Decoder, Simulator & Curriculum', () => {
  it('computes and validates CRC-16/MODBUS with LSB-first wire order', () => {
    const req = buildRtuRequest({ slaveId: 1, functionCode: 0x03, address: 0, quantity: 2 });
    expect(req).toEqual([0x01, 0x03, 0x00, 0x00, 0x00, 0x02, 0xc4, 0x0b]);
    expect(computeModbusCrc16([0x01, 0x03, 0x00, 0x00, 0x00, 0x02])).toBe(0x0bc4);
    expect(verifyRtuCrc(req).valid).toBe(true);

    // Scenario 11: CRC mismatch
    const corrupted = [...req.slice(0, -1), req[req.length - 1]! ^ 0xff];
    expect(verifyRtuCrc(corrupted).valid).toBe(false);
    const parsedBad = parseRtuResponse(corrupted);
    expect(parsedBad.valid).toBe(false);
    expect(parsedBad.error).toContain('CRC-16 mismatch');
  });

  it('builds Modbus ASCII LRC and Modbus TCP MBAP frames', () => {
    const ascii = buildAsciiRequest({ slaveId: 1, functionCode: 0x03, address: 0, quantity: 1 });
    expect(ascii).toBe(':010300000001FB\r\n');
    expect(computeModbusLrc([0x01, 0x03, 0x00, 0x00, 0x00, 0x01])).toBe(0xfb);

    const tcp = buildTcpRequest({ slaveId: 1, functionCode: 0x03, address: 0, quantity: 2, transactionId: 7 });
    expect(tcp).toEqual([0x00, 0x07, 0x00, 0x00, 0x00, 0x06, 0x01, 0x03, 0x00, 0x00, 0x00, 0x02]);
  });

  it('converts 1-based and 0-based register addresses explicitly', () => {
    const r1 = resolveProtocolAddress(40101, 'holding', 'modbus_reference_1based');
    expect(r1.protocolAddress).toBe(100);
    expect(r1.offsetApplied).toBe(-40001);

    const r0 = resolveProtocolAddress(40101, 'holding', 'zero_based');
    expect(r0.protocolAddress).toBe(40101);
    expect(r0.offsetApplied).toBe(0);
  });

  it('decodes INT16, UINT16, UINT32, FLOAT32 across ABCD/BADC/CDAB/DCBA and applies scaling', () => {
    const baseDef: RegisterDefinition = {
      id: 't1',
      parameter: 'Voltage',
      registerReference: 40001,
      protocolOffset: 0,
      registerType: 'holding',
      functionCode: 0x03,
      dataType: 'INT16',
      wordCount: 1,
      byteOrder: 'AB',
      wordOrder: 'ABCD',
      scale: 0.1,
      offset: 0,
      unit: 'V',
      access: 'R',
      description: '',
    };

    // Scenario 14: Signed INT16 (-14.5)
    const neg = decodeRegisters(baseDef, [0xff6f], 1); // -145 * 0.1 = -14.5
    expect(neg.quality).toBe('valid');
    expect(neg.decodedValue).toBe(-145);
    expect(neg.engineeringValue).toBe(-14.5);

    // Scenario 15 & 16: FLOAT32 across all 4 byte/word orders (2875.5 = 0x4533B800)
    const fDef: RegisterDefinition = { ...baseDef, dataType: 'FLOAT32', wordCount: 2, scale: 1 };
    expect(decodeRegisters({ ...fDef, wordOrder: 'ABCD' }, [0x4533, 0xb800], 1).engineeringValue).toBeCloseTo(2875.5, 2);
    expect(decodeRegisters({ ...fDef, wordOrder: 'CDAB' }, [0xb800, 0x4533], 1).engineeringValue).toBeCloseTo(2875.5, 2);
    expect(decodeRegisters({ ...fDef, wordOrder: 'BADC' }, [0x3345, 0x00b8], 1).engineeringValue).toBeCloseTo(2875.5, 2);
    expect(decodeRegisters({ ...fDef, wordOrder: 'DCBA' }, [0x00b8, 0x3345], 1).engineeringValue).toBeCloseTo(2875.5, 2);

    // Scenario 13: Invalid / insufficient register response never substitutes 0
    const bad = decodeRegisters(fDef, [0x4533], 1);
    expect(bad.quality).toBe('undecodable');
    expect(bad.engineeringValue).toBeNull();
  });

  it('exercises VirtualModbusBus across faults: baud, parity, stopBits, slaveId, address, FC, timeout, CRC, disconnect, multi-slave, TCP, and confirmed writes', async () => {
    const bus = new VirtualModbusBus();
    const sim = new SimulatedTransport(bus);
    await sim.connect();
    expect(sim.isSimulated).toBe(true);

    // Valid read on Slave 1 (Energy Meter)
    const okTx = buildRtuRequest({ slaveId: 1, functionCode: 0x03, address: 0, quantity: 2 });
    const okRes = await sim.transact(okTx, 'rtu', 1, 2, 500);
    expect(okRes.status).toBe('ok');
    expect(okRes.parsed?.registers).toEqual([2304, 1250]);

    // Scenario 19: Multiple slaves on one RS485 bus (Slave 3 Temperature Controller)
    const s3Tx = buildRtuRequest({ slaveId: 3, functionCode: 0x03, address: 0, quantity: 1 });
    const s3Res = await sim.transact(s3Tx, 'rtu', 3, 1, 500);
    expect(s3Res.status).toBe('ok');
    expect(s3Res.parsed?.registers).toEqual([248]);

    // Scenario 4, 5, 6: Incorrect baud rate / parity / stop bits -> timeout
    bus.setSerialParams(19200, 'even', 1);
    expect((await sim.transact(okTx, 'rtu', 1, 2, 500)).status).toBe('timeout');
    bus.setSerialParams(9600, 'none', 1);
    expect((await sim.transact(okTx, 'rtu', 1, 2, 500)).status).toBe('timeout');
    bus.setSerialParams(9600, 'even', 2);
    expect((await sim.transact(okTx, 'rtu', 1, 2, 500)).status).toBe('timeout');
    bus.setSerialParams(9600, 'even', 1);

    // Scenario 7: Incorrect slave ID -> timeout
    const badIdTx = buildRtuRequest({ slaveId: 99, functionCode: 0x03, address: 0, quantity: 1 });
    expect((await sim.transact(badIdTx, 'rtu', 99, 1, 500)).status).toBe('timeout');

    // Scenario 8: Incorrect register address -> Exception 0x02
    const badAddrTx = buildRtuRequest({ slaveId: 1, functionCode: 0x03, address: 999, quantity: 1 });
    const badAddrRes = await sim.transact(badAddrTx, 'rtu', 1, 1, 500);
    expect(badAddrRes.status).toBe('exception');
    expect(badAddrRes.parsed?.exceptionCode).toBe(0x02);

    // Scenario 9: Unsupported function code -> Exception 0x01
    bus.getSlave(1)!.faults.unsupportedFunctions = [0x04];
    const badFcTx = buildRtuRequest({ slaveId: 1, functionCode: 0x04, address: 0, quantity: 1 });
    const badFcRes = await sim.transact(badFcTx, 'rtu', 1, 1, 500);
    expect(badFcRes.status).toBe('exception');
    expect(badFcRes.parsed?.exceptionCode).toBe(0x01);
    bus.getSlave(1)!.faults.unsupportedFunctions = [];

    // Scenario 11: CRC mismatch from slave
    bus.getSlave(1)!.faults.corruptCrc = true;
    expect((await sim.transact(okTx, 'rtu', 1, 2, 500)).status).toBe('crc_error');
    bus.getSlave(1)!.faults.corruptCrc = false;

    // Scenario 12 & 18: Disconnected cable during polling & reconnect
    bus.getSlave(1)!.faults.cableDisconnected = true;
    expect((await sim.transact(okTx, 'rtu', 1, 2, 500)).status).toBe('timeout');
    bus.getSlave(1)!.faults.cableDisconnected = false;
    expect((await sim.transact(okTx, 'rtu', 1, 2, 500)).status).toBe('ok');

    // Scenario 20: Modbus TCP connection
    const tcpTx = buildTcpRequest({ slaveId: 1, functionCode: 0x03, address: 0, quantity: 2, transactionId: 11 });
    const tcpRes = await sim.transact(tcpTx, 'tcp', 1, 2, 500, 11);
    expect(tcpRes.status).toBe('ok');
    expect(parseTcpResponse(tcpRes.rxBytes, 11, 2).registers).toEqual([2304, 1250]);

    // Scenario 22: Confirmed write operation (FC06) & verify readback
    const writeTx = buildRtuRequest({ slaveId: 3, functionCode: 0x06, address: 1, values: [350] });
    expect((await sim.transact(writeTx, 'rtu', 3, 1, 500)).status).toBe('ok');
    const verifyTx = buildRtuRequest({ slaveId: 3, functionCode: 0x03, address: 1, quantity: 1 });
    expect((await sim.transact(verifyTx, 'rtu', 3, 1, 500)).parsed?.registers).toEqual([350]);
  });

  it('covers all 52 learning topics, 10 device categories, project round-trip, and codegen', () => {
    expect(MODBUS_CURRICULUM.length).toBe(52);
    for (const lesson of MODBUS_CURRICULUM) {
      expect(lesson.interviewQuestions.length).toBe(5);
      expect(lesson.mcqs.length).toBe(5);
      expect(lesson.assignment.length).toBeGreaterThan(10);
    }

    for (const cat of DEVICE_CATEGORIES) {
      expect(DEVICE_LIBRARY.some((d) => d.category === cat)).toBe(true);
    }

    const lgp = DEVICE_LIBRARY.find((d) => d.id === 'elmeasure-lg-plus');
    expect(lgp).toBeDefined();
    expect(lgp!.verificationStatus).toBe('verified_doc');
    expect(lgp!.registers.length).toBe(31);
    expect(lgp!.registers[0]!.protocolOffset).toBe(100);
    expect(lgp!.registers[30]!.dataType).toBe('UINT32');

    const starters = createStarterModbusProjects();
    expect(starters[0]!.readOnlyMode).toBe(true); // Scenario 21: Read-only default
    const json = exportProjectJson(starters[0]!);
    const imported = importProjectJson(json);
    expect(imported.registers.length).toBe(starters[0]!.registers.length);

    const py = generateModbusClientCode(starters[0]!, 'python');
    expect(py.code).toContain('ModbusSerialClient');
    const esp = generateModbusClientCode(starters[0]!, 'esp32');
    expect(esp.code).toContain('ModbusMaster');
    const words = encodeValueToRegisters(starters[0]!.registers[0]!, 230.4);
    expect(words).toEqual([2304]);
  });

  it('reads and decodes all 31 ElMeasure LG+ 5310 registers in 2 contiguous FC03 blocks', async () => {
    const bus = new VirtualModbusBus();
    attachSimulatedLg5310(bus, 1, 'CDAB');
    const sim = new SimulatedTransport(bus);
    await sim.connect();

    const blocks = getLg5310ContiguousBlocks('CDAB');
    expect(blocks[0].startOffset).toBe(100);
    expect(blocks[0].quantity).toBe(60);
    expect(blocks[1].startOffset).toBe(216);
    expect(blocks[1].quantity).toBe(2);

    const decoded: Record<string, number | string | boolean | null> = {};
    for (const blk of blocks) {
      const tx = buildRtuRequest({ slaveId: 1, functionCode: 0x03, address: blk.startOffset, quantity: blk.quantity });
      const res = await sim.transact(tx, 'rtu', 1, blk.quantity, 500);
      expect(res.status).toBe('ok');
      const items = decodeLg5310BlockData(blk, res.parsed!.dataBytes, 1);
      for (const it of items) decoded[it.registerId] = it.engineeringValue;
    }

    expect(decoded['lgp-wt']).toBeCloseTo(12450.5, 1);
    expect(decoded['lgp-vll']).toBeCloseTo(415.2, 1);
    expect(decoded['lgp-vln']).toBeCloseTo(239.7, 1);
    expect(decoded['lgp-it']).toBeCloseTo(52.5, 1);
    expect(decoded['lgp-hz']).toBeCloseTo(50.01, 2);
    expect(decoded['lgp-lh']).toBe(1428);
  });
});

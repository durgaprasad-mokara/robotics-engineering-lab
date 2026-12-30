import type { ModbusProject, RegisterDefinition } from './types';

export type CodeTarget = 'python' | 'arduino' | 'esp32' | 'raspberry_pi' | 'modbus_tcp';

export interface GeneratedCodeOutput {
  target: CodeTarget;
  filename: string;
  language: string;
  dependencies: string;
  code: string;
  explanation: string;
}

function parityPy(p: string): string {
  return p === 'even' ? 'E' : p === 'odd' ? 'O' : 'N';
}

function parityArduino(p: string, dataBits: number, stopBits: number): string {
  const pChar = p === 'even' ? 'E' : p === 'odd' ? 'O' : 'N';
  return `SERIAL_${dataBits}${pChar}${stopBits}`;
}

export function generateModbusClientCode(project: ModbusProject, target: CodeTarget): GeneratedCodeOutput {
  const regs = project.registers.slice(0, 12);
  const { serial, tcp, slaveId } = project;

  if (target === 'python' || target === 'raspberry_pi') {
    const port = target === 'raspberry_pi' ? '/dev/ttyUSB0' : (serial.portLabel || 'COM3');
    const regLines = regs
      .map((r: RegisterDefinition) => {
        const fn = r.functionCode === 0x04 ? 'read_input_registers' : r.functionCode === 0x01 ? 'read_coils' : r.functionCode === 0x02 ? 'read_discrete_inputs' : 'read_holding_registers';
        return `    # ${r.parameter} (Ref ${r.registerReference} -> offset ${r.protocolOffset}, ${r.dataType}, scale=${r.scale})
    rr = client.${fn}(address=${r.protocolOffset}, count=${r.wordCount}, slave=${slaveId})
    if rr.isError():
        print(f"[ERROR] ${r.parameter}: {rr}")
    else:
        raw = rr.registers if hasattr(rr, "registers") else rr.bits
        print(f"${r.parameter}: raw={raw} (unit=${r.unit})")`;
      })
      .join('\n\n');

    const code = `"""
${project.name} — ${project.deviceName}
Generated from ROBOTICS & IoT LAB (Modbus Engineering Studio)
Protocol: Modbus RTU | Slave ID: ${slaveId} | ${serial.baudRate} ${serial.dataBits}${parityPy(serial.parity)}${serial.stopBits}
"""
import time
from pymodbus.client import ModbusSerialClient

PORT = "${port}"
BAUDRATE = ${serial.baudRate}
PARITY = "${parityPy(serial.parity)}"
STOPBITS = ${serial.stopBits}
BYTESIZE = ${serial.dataBits}
TIMEOUT_S = ${(serial.timeoutMs / 1000).toFixed(2)}

def main():
    client = ModbusSerialClient(
        port=PORT,
        baudrate=BAUDRATE,
        parity=PARITY,
        stopbits=STOPBITS,
        bytesize=BYTESIZE,
        timeout=TIMEOUT_S,
        retries=${serial.retries},
    )

    while True:
        if not client.connected:
            print(f"Connecting to {PORT} at {BAUDRATE} baud...")
            if not client.connect():
                print("Connection failed. Retrying in 2s...")
                time.sleep(2)
                continue

        try:
${regLines || '            print("No registers configured.")'}
        except Exception as exc:
            print(f"Communication exception: {exc}")
            client.close()

        time.sleep(${(serial.pollingIntervalMs / 1000).toFixed(2)})

if __name__ == "__main__":
    main()
`;
    return {
      target,
      filename: target === 'raspberry_pi' ? 'modbus_rpi_client.py' : 'modbus_rtu_client.py',
      language: 'python',
      dependencies: 'pip install pymodbus pyserial',
      code,
      explanation: 'Uses pymodbus ModbusSerialClient with your project serial framing, timeout, retry count, and exact 0-based protocol offsets.',
    };
  }

  if (target === 'modbus_tcp') {
    const regLines = regs
      .map((r) => {
        const fn = r.functionCode === 0x04 ? 'read_input_registers' : 'read_holding_registers';
        return `    rr = client.${fn}(address=${r.protocolOffset}, count=${r.wordCount}, slave=${tcp.unitId})
    if rr.isError():
        print(f"[ERROR] ${r.parameter}: {rr}")
    else:
        print(f"${r.parameter}: {rr.registers} (${r.unit})")`;
      })
      .join('\n');

    const code = `"""
${project.name} — Modbus TCP/IP Client
Target: ${tcp.host}:${tcp.port} (Unit ID ${tcp.unitId})
"""
import time
from pymodbus.client import ModbusTcpClient

client = ModbusTcpClient(host="${tcp.host}", port=${tcp.port}, timeout=${(tcp.timeoutMs / 1000).toFixed(2)})

while True:
    if not client.connected and not client.connect():
        print("TCP connect failed. Retrying...")
        time.sleep(2)
        continue
${regLines || '    pass'}
    time.sleep(${(serial.pollingIntervalMs / 1000).toFixed(2)})
`;
    return {
      target,
      filename: 'modbus_tcp_client.py',
      language: 'python',
      dependencies: 'pip install pymodbus',
      code,
      explanation: 'Connects over TCP/IP port 502 (or configured port) using MBAP framing and your project register map.',
    };
  }

  // Arduino / ESP32 C++ using ModbusMaster + MAX485 DE/RE control
  const isEsp32 = target === 'esp32';
  const serialCfg = parityArduino(serial.parity, serial.dataBits, serial.stopBits);
  const readCalls = regs
    .map((r) => {
      const fn = r.functionCode === 0x04 ? 'readInputRegisters' : 'readHoldingRegisters';
      return `  res = node.${fn}(${r.protocolOffset}, ${r.wordCount});
  if (res == node.ku8MBSuccess) {
    uint16_t raw0 = node.getResponseBuffer(0);
    Serial.print("${r.parameter}: raw=");
    Serial.print(raw0);
    Serial.println(" ${r.unit}");
  } else {
    Serial.print("${r.parameter} error: 0x");
    Serial.println(res, HEX);
  }`;
    })
    .join('\n\n');

  const code = `/*
 * ${project.name} — ${isEsp32 ? 'ESP32' : 'Arduino'} Modbus RTU Master
 * Slave ID: ${slaveId} | ${serial.baudRate} ${serial.dataBits}${parityPy(serial.parity)}${serial.stopBits}
 */
#include <ModbusMaster.h>

#define RS485_DE_RE_PIN ${isEsp32 ? 4 : 2}
${isEsp32 ? '#define RS485_RX_PIN 16\n#define RS485_TX_PIN 17' : ''}

ModbusMaster node;

void preTransmission()  { digitalWrite(RS485_DE_RE_PIN, HIGH); }
void postTransmission() { digitalWrite(RS485_DE_RE_PIN, LOW); }

void setup() {
  Serial.begin(115200);
  pinMode(RS485_DE_RE_PIN, OUTPUT);
  digitalWrite(RS485_DE_RE_PIN, LOW);

  ${isEsp32 ? `Serial2.begin(${serial.baudRate}, ${serialCfg}, RS485_RX_PIN, RS485_TX_PIN);` : `Serial1.begin(${serial.baudRate}, ${serialCfg});`}
  node.begin(${slaveId}, ${isEsp32 ? 'Serial2' : 'Serial1'});
  node.preTransmission(preTransmission);
  node.postTransmission(postTransmission);
}

void loop() {
  uint8_t res;
${readCalls || '  // Add register reads here'}
  delay(${serial.pollingIntervalMs});
}
`;

  return {
    target,
    filename: isEsp32 ? 'esp32_modbus_master.ino' : 'arduino_modbus_master.ino',
    language: 'cpp',
    dependencies: 'Library: ModbusMaster (4-20ma / Doc Walker)',
    code,
    explanation: `Configures ${isEsp32 ? 'ESP32 Serial2' : 'Arduino Serial1'} with RS485 DE/RE direction control and polls your project's exact protocol offsets.`,
  };
}

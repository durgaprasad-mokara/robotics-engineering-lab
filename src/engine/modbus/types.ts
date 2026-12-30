export type ModbusProtocol = 'rtu' | 'ascii' | 'tcp';

export type ConnectionTransportKind = 'web_serial' | 'local_agent' | 'modbus_tcp' | 'simulated';

export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reading'
  | 'timeout'
  | 'crc_error'
  | 'config_error'
  | 'exception';

export type BaudRate = 1200 | 2400 | 4800 | 9600 | 19200 | 38400 | 57600 | 115200;
export type ParityMode = 'none' | 'even' | 'odd';
export type StopBitsMode = 1 | 2;
export type DataBitsMode = 7 | 8;

export interface SerialConfig {
  connectionType: 'USB-to-RS485' | 'USB-to-RS232' | 'USB-CDC-Serial' | 'Local-Gateway' | 'Modbus-TCP';
  portLabel: string;
  baudRate: BaudRate;
  dataBits: DataBitsMode;
  parity: ParityMode;
  stopBits: StopBitsMode;
  timeoutMs: number;
  retries: number;
  pollingIntervalMs: number;
}

export interface TcpConfig {
  host: string;
  port: number;
  unitId: number;
  timeoutMs: number;
}

export type FunctionCode = 0x01 | 0x02 | 0x03 | 0x04 | 0x05 | 0x06 | 0x0f | 0x10;

export type RegisterType = 'coil' | 'discrete' | 'holding' | 'input';

export type ModbusDataType =
  | 'BOOL'
  | 'UINT16'
  | 'INT16'
  | 'UINT32'
  | 'INT32'
  | 'FLOAT32'
  | 'UINT64'
  | 'INT64'
  | 'FLOAT64'
  | 'ASCII'
  | 'BITFIELD';

export type ByteWordOrder = 'ABCD' | 'BADC' | 'CDAB' | 'DCBA';
export type ByteOrder16 = 'AB' | 'BA';
export type AddressConvention = 'zero_based' | 'modbus_reference_1based';

export interface RegisterDefinition {
  id: string;
  group?: string;
  parameter: string;
  registerReference: number;
  protocolOffset: number;
  registerType: RegisterType;
  functionCode: FunctionCode;
  dataType: ModbusDataType;
  wordCount: number;
  byteOrder: ByteOrder16;
  wordOrder: ByteWordOrder;
  scale: number;
  offset: number;
  unit: string;
  access: 'R' | 'RW';
  description: string;
  bitMask?: number;
  bitShift?: number;
}

export type ReadingQuality = 'valid' | 'invalid' | 'stale' | 'timeout' | 'undecodable' | 'exception';

export interface DecodedReading {
  registerId: string;
  parameter: string;
  protocolAddress: number;
  registerReference: number;
  slaveId: number;
  quality: ReadingQuality;
  rawRegisters: number[];
  rawHex: string;
  rawDecimal: string;
  decodedValue: number | string | boolean | null;
  engineeringValue: number | string | boolean | null;
  unit: string;
  timestamp: number;
  errorMessage?: string;
  exceptionCode?: number;
}

export interface CrcCheckResult {
  valid: boolean;
  receivedLo: number;
  receivedHi: number;
  calculatedLo: number;
  calculatedHi: number;
  receivedWord: number;
  calculatedWord: number;
}

export interface PacketCapture {
  id: string;
  timestamp: number;
  protocol: ModbusProtocol;
  transport: ConnectionTransportKind;
  isSimulated: boolean;
  slaveId: number;
  functionCode: FunctionCode;
  address: number;
  quantity: number;
  txBytes: number[];
  rxBytes: number[];
  dataBytes: number[];
  crcResult?: CrcCheckResult;
  exceptionCode?: number;
  exceptionName?: string;
  status: 'ok' | 'timeout' | 'crc_error' | 'exception' | 'frame_error';
  latencyMs: number;
  error?: string;
}

export interface CommunicationLog {
  id: string;
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'success';
  category: 'connection' | 'tx_rx' | 'decoder' | 'scanner' | 'safety' | 'agent';
  message: string;
  detail?: string;
}

export type DeviceCategory =
  | 'Energy Meters'
  | 'Power Meters'
  | 'Temperature Controllers'
  | 'Pressure Transmitters'
  | 'Flow Meters'
  | 'VFDs'
  | 'PLCs'
  | 'Remote I/O Modules'
  | 'Industrial Sensors'
  | 'Modbus Gateways';

export type VerificationStatus = 'verified_doc' | 'example_template' | 'user_defined';

export interface DeviceProfile {
  id: string;
  name: string;
  category: DeviceCategory;
  manufacturer: string;
  model: string;
  protocol: ModbusProtocol;
  defaultSerial: SerialConfig;
  defaultTcp?: TcpConfig;
  slaveId: number;
  addressConvention: AddressConvention;
  verificationStatus: VerificationStatus;
  manualReference: string;
  notes: string;
  registers: RegisterDefinition[];
}

export interface ModbusTestResult {
  id: string;
  timestamp: number;
  name: string;
  passed: boolean;
  detail: string;
}

export interface ModbusProject {
  id: string;
  name: string;
  description: string;
  archived: boolean;
  createdAt: number;
  updatedAt: number;
  protocol: ModbusProtocol;
  serial: SerialConfig;
  tcp: TcpConfig;
  slaveId: number;
  addressConvention: AddressConvention;
  readOnlyMode: boolean;
  deviceProfileId: string;
  deviceName: string;
  manufacturer: string;
  model: string;
  verificationStatus: VerificationStatus;
  registers: RegisterDefinition[];
  readingsHistory: DecodedReading[];
  packetLogs: PacketCapture[];
  commLogs: CommunicationLog[];
  aiHistory: Array<{ role: 'user' | 'assistant'; content: string; at: number }>;
  testResults: ModbusTestResult[];
  retentionLimit: number;
}

export type ModbusSectionId =
  | 'modbus_home'
  | 'fundamentals'
  | 'architecture'
  | 'rtu'
  | 'ascii'
  | 'tcp'
  | 'rs232'
  | 'rs485'
  | 'usb_connection'
  | 'serial_config'
  | 'slave_id'
  | 'function_codes'
  | 'address_mapping'
  | 'register_decoder'
  | 'data_types'
  | 'scanner'
  | 'register_monitor'
  | 'live_dashboard'
  | 'device_config'
  | 'diagnostics'
  | 'packet_analyzer'
  | 'ai_assistant'
  | 'device_library'
  | 'project_workspace'
  | 'learning_assessments'
  | 'lg5310';

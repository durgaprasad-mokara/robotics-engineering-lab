export type BoardId = 'esp32-devkit-v1' | 'arduino-uno' | 'arduino-mega' | 'stm32-f103' | 'rpi-pico' | 'rpi-5';
export type EmbeddedLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface BoardProfile {
  id: BoardId;
  name: string;
  arch: string;
  processor: string;
  operatingV: string;
  logicV: '3.3V' | '5V';
  gpioCount: number;
  adcChannels: number;
  pwmChannels: number;
  interfaces: string[];
  flash: string;
  ram: string;
  toolchain: string;
  defaultLedPin: number;
  defaultPwmPin: number;
  notes: string;
}

export const BOARD_PROFILES: BoardProfile[] = [
  {
    id: 'esp32-devkit-v1',
    name: 'ESP32 DevKit V1',
    arch: 'Xtensa LX6 Dual-Core 32-bit',
    processor: '240 MHz',
    operatingV: '5 V (USB / VIN) → 3.3 V LDO',
    logicV: '3.3V',
    gpioCount: 34,
    adcChannels: 18,
    pwmChannels: 16,
    interfaces: ['Wi-Fi', 'BLE', 'UART (3)', 'I2C (2)', 'SPI (3)', 'CAN/TWAI'],
    flash: '4 MB',
    ram: '520 KB SRAM',
    toolchain: 'Arduino IDE / PlatformIO / ESP-IDF',
    defaultLedPin: 2,
    defaultPwmPin: 23,
    notes: 'GPIO 34–39 are input-only. Avoid pulling strapping pins (0, 2, 12, 15) wrong at boot.',
  },
  {
    id: 'arduino-uno',
    name: 'Arduino Uno R3',
    arch: 'AVR 8-bit RISC',
    processor: 'ATmega328P @ 16 MHz',
    operatingV: '7–12 V barrel / 5 V USB',
    logicV: '5V',
    gpioCount: 14,
    adcChannels: 6,
    pwmChannels: 6,
    interfaces: ['UART (1)', 'I2C (1)', 'SPI (1)'],
    flash: '32 KB',
    ram: '2 KB SRAM',
    toolchain: 'Arduino IDE / PlatformIO',
    defaultLedPin: 13,
    defaultPwmPin: 9,
    notes: '5 V tolerant I/O; use voltage dividers when connecting 3.3 V sensors without level shifters.',
  },
  {
    id: 'arduino-mega',
    name: 'Arduino Mega 2560',
    arch: 'AVR 8-bit RISC',
    processor: 'ATmega2560 @ 16 MHz',
    operatingV: '7–12 V barrel / 5 V USB',
    logicV: '5V',
    gpioCount: 54,
    adcChannels: 16,
    pwmChannels: 15,
    interfaces: ['UART (4)', 'I2C (1)', 'SPI (1)'],
    flash: '256 KB',
    ram: '8 KB SRAM',
    toolchain: 'Arduino IDE / PlatformIO',
    defaultLedPin: 13,
    defaultPwmPin: 9,
    notes: 'Ideal when many digital I/Os and multiple hardware serial ports are needed.',
  },
  {
    id: 'stm32-f103',
    name: 'STM32F103C8T6 (Blue Pill)',
    arch: 'ARM Cortex-M3 32-bit',
    processor: '72 MHz',
    operatingV: '5 V USB → 3.3 V',
    logicV: '3.3V',
    gpioCount: 37,
    adcChannels: 10,
    pwmChannels: 15,
    interfaces: ['CAN (1)', 'UART (3)', 'I2C (2)', 'SPI (2)', 'USB'],
    flash: '64 KB',
    ram: '20 KB SRAM',
    toolchain: 'STM32CubeIDE / PlatformIO / Arduino STM32',
    defaultLedPin: 13,
    defaultPwmPin: 8,
    notes: 'Requires ST-Link V2 or USB bootloader for reliable flashing and SWD hardware debugging.',
  },
  {
    id: 'rpi-pico',
    name: 'Raspberry Pi Pico',
    arch: 'ARM Cortex-M0+ Dual-Core',
    processor: 'RP2040 @ 133 MHz',
    operatingV: '1.8–5.5 V VSYS / 5 V USB',
    logicV: '3.3V',
    gpioCount: 26,
    adcChannels: 3,
    pwmChannels: 16,
    interfaces: ['PIO (8 state machines)', 'UART (2)', 'I2C (2)', 'SPI (2)'],
    flash: '2 MB QSPI',
    ram: '264 KB SRAM',
    toolchain: 'Pico C/C++ SDK / MicroPython / PlatformIO',
    defaultLedPin: 25,
    defaultPwmPin: 15,
    notes: 'Programmable I/O (PIO) state machines allow custom high-speed protocols without CPU load.',
  },
  {
    id: 'rpi-5',
    name: 'Raspberry Pi 5',
    arch: 'ARM Cortex-A76 Quad-Core 64-bit',
    processor: '2.4 GHz',
    operatingV: '5 V / 5 A USB-C PD',
    logicV: '3.3V',
    gpioCount: 28,
    adcChannels: 0,
    pwmChannels: 4,
    interfaces: ['Ethernet', 'Wi-Fi', 'BLE', 'UART', 'I2C', 'SPI', 'PCIe'],
    flash: 'microSD / NVMe',
    ram: '4 GB / 8 GB LPDDR4X',
    toolchain: 'Raspberry Pi OS / Python (gpiozero) / C++ / SSH',
    defaultLedPin: 17,
    defaultPwmPin: 18,
    notes: 'No built-in ADC; pair with an external I2C ADC (ADS1115) or microcontroller for analog sensors.',
  },
];

export interface GeneratedFile {
  path: string;
  language: 'cpp' | 'python' | 'ini' | 'markdown';
  content: string;
}

export interface GeneratedPackage {
  title: string;
  intent: 'learning' | 'project' | 'debugging';
  boardId: BoardId;
  requirementAnalysis: string[];
  components: Array<{ name: string; spec: string }>;
  pinMapping: Array<{ signal: string; pin: string; notes: string }>;
  powerBudget: string;
  files: GeneratedFile[];
  lineByLine: string[];
  buildCommands: string[];
  expectedSerial: string;
  troubleshooting: string[];
  safety: string[];
}

export function generateEmbeddedFromPrompt(prompt: string, preferredBoard?: BoardId): GeneratedPackage {
  const q = prompt.toLowerCase();
  const isWater = q.includes('water') || q.includes('pump') || q.includes('tank') || q.includes('level');
  const isUltrasonic = q.includes('ultrasonic') || q.includes('hc-sr04') || q.includes('distance') || q.includes('obstacle');
  const isMotor = q.includes('motor') || q.includes('pwm') || q.includes('speed') || q.includes('l298') || q.includes('tb6612');
  const isModbus = q.includes('modbus') || q.includes('rs485') || q.includes('energy meter');
  const isTemp = q.includes('temp') || q.includes('dht') || q.includes('bme280') || q.includes('humidity');

  const boardId: BoardId =
    preferredBoard ??
    (q.includes('raspberry pi') || q.includes('linux') || isModbus ? 'rpi-5'
      : q.includes('stm32') ? 'stm32-f103'
        : q.includes('pico') ? 'rpi-pico'
          : q.includes('arduino') ? 'arduino-uno'
            : 'esp32-devkit-v1');

  const board = BOARD_PROFILES.find((b) => b.id === boardId) ?? BOARD_PROFILES[0]!;
  const isPython = boardId === 'rpi-5';

  if (isWater) {
    return {
      title: 'Automatic Water-Level & Pump Controller',
      intent: 'project',
      boardId,
      requirementAnalysis: [
        'Objective: Measure tank water level non-contact and switch pump with hysteresis + fault timeout.',
        `Target Controller: ${board.name} (${board.logicV} logic).`,
        'Inputs: Ultrasonic sensor (TRIG/ECHO). Outputs: Relay/Contactor control + Serial telemetry.',
      ],
      components: [
        { name: board.name, spec: `${board.logicV} logic, ${board.interfaces.slice(0, 3).join(', ')}` },
        { name: 'JSN-SR04T / HC-SR04 Ultrasonic', spec: '5 V supply; ECHO divided to 3.3 V if 3.3 V MCU' },
        { name: '5 V Relay Module (Opto-isolated)', spec: 'Controls 12 V DC test pump (or contactor for AC)' },
        { name: '1 kΩ + 2 kΩ Resistors', spec: '5 V → 3.3 V ECHO voltage divider' },
      ],
      pinMapping: [
        { signal: 'TRIG', pin: 'GPIO 18', notes: '10 µs trigger output' },
        { signal: 'ECHO', pin: 'GPIO 19', notes: 'Via 1k/2k divider for 3.3 V protection' },
        { signal: 'RELAY_IN', pin: 'GPIO 27', notes: 'Active-HIGH pump control' },
      ],
      powerBudget: 'Controller ~150 mA @ 5 V USB; Relay coil ~70 mA; Pump powered from separate 12 V DC rail.',
      files: [
        {
          path: 'src/main.cpp',
          language: 'cpp',
          content: `#include <Arduino.h>

const int PIN_TRIG = 18;
const int PIN_ECHO = 19;
const int PIN_RELAY = 27;

const float EMPTY_CM = 150.0;
const float FULL_CM  = 30.0;
bool pumping = false;

float readDistanceCm() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  long dur = pulseIn(PIN_ECHO, HIGH, 30000);
  if (dur <= 0) return -1.0; // Timeout = sensor fault, never empty tank!
  return dur / 58.0;
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  pinMode(PIN_RELAY, OUTPUT);
  digitalWrite(PIN_RELAY, LOW);
}

void loop() {
  float cm = readDistanceCm();
  if (cm < 0) {
    pumping = false;
    digitalWrite(PIN_RELAY, LOW);
    Serial.println("FAULT: Ultrasonic timeout -> Pump OFF");
    delay(1000);
    return;
  }
  float pct = constrain(((EMPTY_CM - cm) / (EMPTY_CM - FULL_CM)) * 100.0, 0.0, 100.0);
  if (pct <= 25.0 && !pumping) { pumping = true; Serial.println("25%: pump ON"); }
  if (pct >= 90.0 && pumping)  { pumping = false; Serial.println("90%: pump OFF"); }
  digitalWrite(PIN_RELAY, pumping ? HIGH : LOW);
  Serial.printf("Dist: %.1f cm | Level: %.0f%% | Pump: %s\\n", cm, pct, pumping ? "ON" : "OFF");
  delay(1000);
}`,
        },
        {
          path: 'platformio.ini',
          language: 'ini',
          content: `[env:esp32]\nplatform = espressif32\nboard = esp32doit-devkit-v1\nframework = arduino\nmonitor_speed = 115200`,
        },
      ],
      lineByLine: [
        'readDistanceCm() triggers a 10 µs pulse and reads echo duration with a 30 ms timeout.',
        'If dur <= 0 (timeout), it returns -1.0 and forces the pump OFF safely instead of assuming an empty tank.',
        'Hysteresis turns pumping ON at ≤ 25% and OFF at ≥ 90% to prevent relay chatter.',
      ],
      buildCommands: ['pio run', 'pio run -t upload', 'pio device monitor -b 115200'],
      expectedSerial: 'Dist: 120.0 cm | Level: 25% | Pump: ON',
      troubleshooting: ['If Echo always times out, verify 5 V VCC on sensor and voltage divider on ECHO.'],
      safety: ['Use a 12 V DC pump for bench experiments; add a physical high-high float cutoff for real tanks.'],
    };
  }

  if (isModbus && isPython) {
    return {
      title: 'RS485 Modbus RTU Energy Meter Reader (Raspberry Pi)',
      intent: 'project',
      boardId,
      requirementAnalysis: [
        'Objective: Poll voltage & current registers from an industrial Modbus RTU energy meter over RS485.',
        `Target Controller: ${board.name} running Python 3 + minimalmodbus / pymodbus.`,
        'Interface: USB-to-RS485 adapter (/dev/ttyUSB0) at 9600 bps, 8N1, Slave ID 1.',
      ],
      components: [
        { name: 'Raspberry Pi 5', spec: 'Linux SBC with USB host' },
        { name: 'USB-to-RS485 Converter', spec: 'FTDI/CH340 + A/B differential pair + 120 Ω termination' },
        { name: 'Modbus RTU Energy Meter', spec: 'RS485 A+/B-, Slave ID 1, 9600 8N1' },
      ],
      pinMapping: [
        { signal: 'RS485_A (+)', pin: 'USB-RS485 A', notes: 'Connect to Meter A+' },
        { signal: 'RS485_B (-)', pin: 'USB-RS485 B', notes: 'Connect to Meter B-' },
        { signal: 'GND_REF', pin: 'USB-RS485 GND', notes: 'Reference ground between isolated nodes' },
      ],
      powerBudget: 'Raspberry Pi 5 V 5 A USB-C PD; RS485 transceiver powered via USB (< 50 mA).',
      files: [
        {
          path: 'modbus_meter.py',
          language: 'python',
          content: `import time
import minimalmodbus

meter = minimalmodbus.Instrument('/dev/ttyUSB0', 1)  # Port, Slave ID
meter.serial.baudrate = 9600
meter.serial.timeout = 0.5

while True:
    try:
        voltage = meter.read_register(0x0000, 1, functioncode=4)  # Input reg, 0.1 V scale
        current = meter.read_register(0x0001, 2, functioncode=4)  # 0.01 A scale
        print(f"Voltage: {voltage:.1f} V | Current: {current:.2f} A")
    except Exception as exc:
        print("Modbus read error:", exc)
    time.sleep(2)`,
        },
      ],
      lineByLine: [
        'minimalmodbus.Instrument opens /dev/ttyUSB0 targeting Modbus Slave ID 1.',
        'read_register(..., functioncode=4) reads Input Registers and scales fixed-point integers to V and A.',
        'try/except prevents a single CRC/timeout glitch from crashing the polling daemon.',
      ],
      buildCommands: ['pip install minimalmodbus', 'python3 modbus_meter.py'],
      expectedSerial: 'Voltage: 230.4 V | Current: 4.18 A',
      troubleshooting: ['If "No communication with the instrument", swap A/B wires or verify baud rate and Slave ID.'],
      safety: ['Never open an energized AC meter panel without LOTO and qualified electrical supervision.'],
    };
  }

  if (isMotor) {
    return {
      title: `PWM DC Motor Speed Control (${board.name})`,
      intent: q.includes('what is pwm') ? 'learning' : 'project',
      boardId,
      requirementAnalysis: [
        `Objective: Generate variable PWM duty cycle on ${board.name} to control LED brightness or DC motor speed.`,
        `Logic Voltage: ${board.logicV} — requires MOSFET/H-Bridge driver for DC motors.`,
      ],
      components: [
        { name: board.name, spec: `${board.logicV} logic, ${board.pwmChannels} PWM channels` },
        { name: 'TB6612FNG / L298N Motor Driver', spec: 'Isolates high motor current from MCU GPIO' },
        { name: 'DC Gearmotor + 12 V Supply', spec: 'Separate motor power rail with common GND' },
      ],
      pinMapping: [
        { signal: 'PWM_OUT', pin: `GPIO ${board.defaultPwmPin}`, notes: 'PWM speed control signal' },
        { signal: 'DIR_IN1', pin: 'GPIO 25', notes: 'Motor direction A' },
        { signal: 'DIR_IN2', pin: 'GPIO 26', notes: 'Motor direction B' },
      ],
      powerBudget: 'MCU 5 V USB; Motor 12 V 1–2 A external supply with 470 µF bulk capacitor.',
      files: [
        {
          path: 'src/main.cpp',
          language: 'cpp',
          content: `#include <Arduino.h>

const int PIN_PWM = ${board.defaultPwmPin};
const int PIN_IN1 = 25;
const int PIN_IN2 = 26;

void setup() {
  Serial.begin(115200);
  pinMode(PIN_PWM, OUTPUT);
  pinMode(PIN_IN1, OUTPUT);
  pinMode(PIN_IN2, OUTPUT);
  digitalWrite(PIN_IN1, HIGH);
  digitalWrite(PIN_IN2, LOW);
}

void loop() {
  for (int duty = 60; duty <= 255; duty += 35) {
    analogWrite(PIN_PWM, duty);
    Serial.print("PWM Duty: ");
    Serial.println(duty);
    delay(800);
  }
}`,
        },
      ],
      lineByLine: [
        'Sets IN1=HIGH, IN2=LOW to select forward rotation on the H-bridge.',
        'Ramps analogWrite(PIN_PWM, duty) from 60/255 (~24%) up to 255/255 (100%).',
      ],
      buildCommands: ['pio run', 'pio run -t upload'],
      expectedSerial: 'PWM Duty: 60\nPWM Duty: 95\nPWM Duty: 130...',
      troubleshooting: ['If motor hums at low duty without spinning, increase minimum duty above 60 to overcome static friction.'],
      safety: ['Never connect a DC motor directly to an MCU GPIO pin; always use a driver with flyback protection.'],
    };
  }

  // General / Ultrasonic / Temperature / Blink template adapted to selected board
  const title = isUltrasonic ? `Ultrasonic Distance Sensor (${board.name})` : isTemp ? `Temperature & Humidity Monitor (${board.name})` : `Embedded GPIO & Telemetry Starter (${board.name})`;
  return {
    title,
    intent: q.includes('what is') || q.includes('explain') ? 'learning' : 'project',
    boardId,
    requirementAnalysis: [
      `Prompt: "${prompt.trim() || 'Embedded GPIO Starter'}"`,
      `Target Board: ${board.name} (${board.arch}, ${board.logicV} logic).`,
    ],
    components: [
      { name: board.name, spec: `${board.processor}, ${board.flash} Flash, ${board.ram}` },
      { name: isUltrasonic ? 'HC-SR04 Ultrasonic' : isTemp ? 'DHT22 / BME280 Sensor' : 'LED + 220 Ω Resistor', spec: 'Standard peripheral' },
    ],
    pinMapping: [
      { signal: 'STATUS_LED', pin: `GPIO ${board.defaultLedPin}`, notes: 'Heartbeat indicator' },
      { signal: 'SENSOR_IO', pin: `GPIO ${board.defaultPwmPin}`, notes: isUltrasonic ? 'TRIG/ECHO' : 'Sensor data pin' },
    ],
    powerBudget: `5 V USB input (~120–200 mA typical at ${board.logicV} logic).`,
    files: [
      {
        path: isPython ? 'main.py' : 'src/main.cpp',
        language: isPython ? 'python' : 'cpp',
        content: isPython
          ? `import time\nfrom gpiozero import LED\n\nled = LED(${board.defaultLedPin})\nwhile True:\n    led.toggle()\n    print("Heartbeat active")\n    time.sleep(0.5)`
          : `#include <Arduino.h>

const int PIN_LED = ${board.defaultLedPin};
unsigned long lastTick = 0;
bool ledState = false;

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED, OUTPUT);
  Serial.println("Embedded Studio Ready");
}

void loop() {
  if (millis() - lastTick >= 500) {
    lastTick = millis();
    ledState = !ledState;
    digitalWrite(PIN_LED, ledState ? HIGH : LOW);
    Serial.println(ledState ? "LED: ON" : "LED: OFF");
  }
}`,
      },
    ],
    lineByLine: [
      'Initializes Serial at 115200 baud for live telemetry.',
      'Uses non-blocking millis() timing instead of delay() so future sensors remain responsive.',
    ],
    buildCommands: isPython ? ['python3 main.py'] : ['pio run', 'pio run -t upload', 'pio device monitor -b 115200'],
    expectedSerial: 'Embedded Studio Ready\nLED: ON\nLED: OFF',
    troubleshooting: ['Verify the USB serial driver (CP2102/CH340) and baud rate 115200 match.'],
    safety: [`Do not exceed ${board.logicV} on GPIO pins.`],
  };
}

export interface CodeFinding {
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export function validateEmbeddedCode(code: string, boardId: BoardId): CodeFinding[] {
  const out: CodeFinding[] = [];
  const board = BOARD_PROFILES.find((b) => b.id === boardId) ?? BOARD_PROFILES[0]!;
  const isPy = boardId === 'rpi-5' || (!code.includes('void setup') && code.includes('import '));

  if (!code.trim()) {
    out.push({ severity: 'error', message: 'Code editor is empty.' });
    return out;
  }

  if (!isPy) {
    let bal = 0;
    for (const ch of code) {
      if (ch === '{') bal++;
      else if (ch === '}') bal--;
      if (bal < 0) break;
    }
    if (bal !== 0) out.push({ severity: 'error', message: 'Unbalanced curly braces `{ }` detected.' });
    if (!/void\s+setup\s*\(/.test(code)) out.push({ severity: 'warning', message: 'Missing `void setup()` entry function (Arduino framework).' });
    if (!/void\s+loop\s*\(/.test(code)) out.push({ severity: 'warning', message: 'Missing `void loop()` main loop (Arduino framework).' });
    if (!/Serial\.begin/.test(code)) out.push({ severity: 'info', message: 'No `Serial.begin(...)` found — serial monitor output will be silent.' });
    if (/delay\s*\(\s*\d{4,}\s*\)/.test(code)) out.push({ severity: 'warning', message: 'Long blocking `delay(...)` >= 1000 ms found; consider non-blocking `millis()` scheduling.' });
  }

  if (boardId === 'esp32-devkit-v1') {
    if (/\bpinMode\s*\(\s*(34|35|36|39)\s*,\s*OUTPUT/.test(code)) {
      out.push({ severity: 'error', message: 'ESP32 GPIO 34, 35, 36, and 39 are INPUT-ONLY and cannot be set to OUTPUT.' });
    }
    if (/\b(12|0|2|15)\b/.test(code) && /digitalWrite|pinMode/.test(code)) {
      out.push({ severity: 'info', message: 'Strapping pin (GPIO 0/2/12/15) referenced: ensure boot state is not pulled improperly.' });
    }
  }

  if (board.logicV === '3.3V' && /HC-SR04/i.test(code)) {
    out.push({ severity: 'warning', message: `${board.name} uses 3.3 V logic — verify 5 V ECHO pin has a resistor divider.` });
  }

  if (!out.length) out.push({ severity: 'info', message: `Static checks passed for ${board.name} (${board.logicV}).` });
  return out;
}

export interface EmbeddedLesson {
  id: string;
  level: EmbeddedLevel;
  title: string;
  objectives: string[];
  definition: string;
  beginnerExplanation: string;
  engineeringExplanation: string;
  code?: string;
  expectedOutput?: string;
  troubleshooting: string[];
  mcqs: Array<{ q: string; options: [string, string, string, string]; correct: 0 | 1 | 2 | 3; why: string }>;
  assignment: string;
  summary: string;
}

export const EMBEDDED_LESSONS: EmbeddedLesson[] = [
  {
    id: 'emb-l1-intro',
    level: 'Beginner',
    title: '1. Embedded Systems, MCU vs Microprocessor & GPIO',
    objectives: ['Define an embedded system', 'Compare MCU (ESP32/Arduino) vs MPU (Raspberry Pi)', 'Configure digital GPIO inputs and outputs'],
    definition: 'An embedded system is a dedicated computer system built into a larger mechanical or electrical product to perform real-time sensing, control, or communication.',
    beginnerExplanation: 'Unlike a laptop that runs dozens of apps, an embedded microcontroller wakes up instantly and runs one dedicated control program forever.',
    engineeringExplanation: 'MCUs integrate CPU, Flash, SRAM, ADC, PWM, and timers on a single die for deterministic microsecond I/O; MPUs (Raspberry Pi) require external DRAM/storage and an OS like Linux.',
    code: `pinMode(2, OUTPUT);\ndigitalWrite(2, HIGH);`,
    expectedOutput: 'GPIO 2 drives 3.3 V HIGH, lighting the onboard LED.',
    troubleshooting: ['Always check if a pin is 3.3 V or 5 V tolerant before wiring sensors.'],
    mcqs: [
      { q: 'Which chip integrates Flash, RAM, ADC, and timers on one chip for real-time control?', options: ['Microcontroller (MCU)', 'Desktop GPU', 'Passive Transformer', 'Mechanical Relay'], correct: 0, why: 'MCUs are self-contained real-time control ICs.' },
      { q: 'What is the logic voltage of an ESP32 GPIO?', options: ['12 V', '5 V', '3.3 V', '24 V'], correct: 2, why: 'ESP32 operates at 3.3 V logic.' },
      { q: 'Which ESP32 pins are input-only?', options: ['GPIO 2, 4', 'GPIO 34–39', 'GPIO 18, 19', 'GPIO 25, 26'], correct: 1, why: 'GPIOs 34–39 lack output drivers.' },
      { q: 'Why use a resistor in series with an LED?', options: ['To limit current safely below ~20 mA', 'To boost voltage to 12 V', 'To store AC energy', 'To enable Wi-Fi'], correct: 0, why: 'Without a resistor, excessive current can burn the LED or GPIO.' },
      { q: 'Which controller has a built-in Linux OS capability?', options: ['Arduino Uno', 'ATmega328P', 'Raspberry Pi 5', '74HC595'], correct: 2, why: 'Raspberry Pi is a 64-bit ARM microprocessor SBC.' },
    ],
    assignment: 'Use the AI Topic-to-Code Generator to create a non-blocking LED + button project for ESP32.',
    summary: 'MCUs handle deterministic I/O; SBCs handle Linux, vision, and networking.',
  },
  {
    id: 'emb-l2-pwm-adc',
    level: 'Beginner',
    title: '2. Analog Inputs (ADC), PWM & Non-Blocking Timers',
    objectives: ['Read analog voltages with ADC', 'Control average power with PWM duty cycle', 'Replace delay() with millis()'],
    definition: 'ADC converts continuous analog voltages into discrete digital numbers; PWM varies pulse width at high frequency to control average power.',
    beginnerExplanation: 'PWM switches a pin ON and OFF thousands of times per second—50% ON time delivers half power to an LED or motor.',
    engineeringExplanation: 'ESP32 uses a 12-bit SAR ADC (0–4095 counts across 0–3.3 V) and LEDC hardware PWM timers up to 40 MHz.',
    code: `int raw = analogRead(34); // 0..4095 on ESP32\nfloat volts = (raw / 4095.0) * 3.3;`,
    expectedOutput: 'Serial prints 0.00 V to 3.30 V as potentiometer turns.',
    troubleshooting: ['ESP32 ADC2 pins cannot be used when Wi-Fi is active — prefer ADC1 (GPIO 32–39).'],
    mcqs: [
      { q: 'What is the maximum raw reading of a 12-bit ADC?', options: ['255', '1023', '4095', '65535'], correct: 2, why: '2^12 - 1 = 4095.' },
      { q: 'Why prefer ADC1 (GPIO 32–39) on ESP32?', options: ['ADC2 conflicts with Wi-Fi driver', 'ADC1 outputs 12 V', 'ADC1 is digital-only', 'ADC2 has 32 bits'], correct: 0, why: 'Wi-Fi uses ADC2 internally.' },
      { q: 'At 75% PWM duty on a 12 V driver, average voltage is:', options: ['3 V', '6 V', '9 V', '12 V'], correct: 2, why: '0.75 × 12 V = 9 V.' },
      { q: 'Why avoid long delay() in embedded loops?', options: ['It blocks sensor polling and serial comms', 'It increases Flash size', 'It disables GND', 'It converts DC to AC'], correct: 0, why: 'delay() halts CPU execution.' },
      { q: 'Which function returns milliseconds since boot without blocking?', options: ['delay()', 'millis()', 'abort()', 'analogRead()'], correct: 1, why: 'millis() enables non-blocking state scheduling.' },
    ],
    assignment: 'Generate a PWM motor speed project and validate it in the Code IDE.',
    summary: 'ADC1 + hardware PWM + millis() form the core of responsive embedded firmware.',
  },
  {
    id: 'emb-l3-protocols',
    level: 'Intermediate',
    title: '3. UART, I2C, SPI, RS485 & Modbus RTU',
    objectives: ['Compare UART, I2C, SPI, and RS485', 'Explain baud rate, parity, and termination', 'Debug bus communication'],
    definition: 'Serial communication buses transfer telemetry and commands between MCUs, sensors, and industrial meters.',
    beginnerExplanation: 'UART talks 1-to-1, I2C shares 2 wires with addresses, SPI transfers fastest on 4 wires, and RS485 travels 1,200 meters over noisy factory cables.',
    engineeringExplanation: 'RS485 uses differential A/B signaling with 120 Ω termination resistors; Modbus RTU frames data with Slave ID, Function Code, Payload, and CRC-16.',
    code: `Wire.begin(21, 22); // ESP32 I2C SDA=21, SCL=22`,
    expectedOutput: 'I2C scanner detects sensor address (e.g., 0x76 for BME280).',
    troubleshooting: ['Check 4.7 kΩ pull-up resistors on I2C SDA/SCL and matching baud rate on UART/RS485.'],
    mcqs: [
      { q: 'How many signal wires does I2C use?', options: ['1', '2 (SDA + SCL)', '4', '8'], correct: 1, why: 'I2C uses bidirectional SDA and clock SCL.' },
      { q: 'Why is RS485 immune to factory motor noise?', options: ['Differential twisted-pair signaling', 'Higher voltage 230 V', 'Optical fiber only', 'No ground needed'], correct: 0, why: 'Common-mode EMI cancels across A and B.' },
      { q: 'What checks frame integrity in Modbus RTU?', options: ['PWM', 'CRC-16', 'ADC', 'LDO'], correct: 1, why: 'Every Modbus RTU packet ends with a 16-bit CRC.' },
      { q: 'What resistance is used to terminate RS485 bus ends?', options: ['1 Ω', '120 Ω', '10 kΩ', '1 MΩ'], correct: 1, why: '120 Ω matches twisted-pair characteristic impedance.' },
      { q: 'Which bus is full-duplex and fastest for displays/SD cards?', options: ['SPI', 'I2C', '1-Wire', 'Analog'], correct: 0, why: 'SPI has separate MOSI/MISO lines and high MHz clocks.' },
    ],
    assignment: 'Use the AI Generator to build an RS485 Modbus energy meter reader for Raspberry Pi.',
    summary: 'Choosing the right bus (I2C/SPI on-board vs RS485/CAN off-board) prevents field dropouts.',
  },
  {
    id: 'emb-l4-rtos',
    level: 'Advanced',
    title: '4. FreeRTOS Tasks, Queues, Watchdogs & OTA Updates',
    objectives: ['Run concurrent FreeRTOS tasks on ESP32/STM32', 'Pass data safely with Queues', 'Use Watchdog timers and OTA'],
    definition: 'A Real-Time Operating System (RTOS) schedules deterministic prioritized tasks, queues, and mutexes across MCU cores.',
    beginnerExplanation: 'FreeRTOS lets one task read sensors every 50 ms while another handles Wi-Fi/MQTT without blocking each other.',
    engineeringExplanation: 'ESP-IDF runs FreeRTOS natively on dual LX6 cores; tasks communicate via thread-safe `xQueueSend`/`xQueueReceive` and reset the Task Watchdog Timer (TWDT).',
    code: `xTaskCreatePinnedToCore(sensorTask, "Sensor", 4096, NULL, 2, NULL, 1);`,
    expectedOutput: 'Sensor task executes deterministically on Core 1 while Wi-Fi runs on Core 0.',
    troubleshooting: ['Increase task stack size if `Guru Meditation Error: Stack canary watchpoint triggered` occurs.'],
    mcqs: [
      { q: 'Why use a FreeRTOS Queue instead of a bare global variable?', options: ['Thread-safe blocking communication without race conditions', 'It doubles Flash size', 'It replaces the battery', 'It disables interrupts forever'], correct: 0, why: 'Queues synchronize producer and consumer tasks safely.' },
      { q: 'What does a Watchdog Timer (WDT) do if firmware hangs?', options: ['Resets the MCU safely', 'Overclocks the CPU', 'Deletes Flash', 'Turns off PWM permanently'], correct: 0, why: 'WDT recovers locked-up embedded devices.' },
      { q: 'What is OTA in embedded IoT?', options: ['Over-The-Air firmware update', 'On-Time Analog', 'Open Terminal Access', 'Output Torque Angle'], correct: 0, why: 'OTA updates firmware remotely over Wi-Fi/cellular.' },
      { q: 'What causes a Stack Canary error in FreeRTOS?', options: ['Insufficient task stack allocation', 'Too much Flash', 'Low baud rate', 'Missing LED'], correct: 0, why: 'Large local buffers overflow small task stacks.' },
      { q: 'On ESP32, which core typically runs the Wi-Fi stack?', options: ['Core 0', 'Core 1 only', 'No core', 'GPU'], correct: 0, why: 'ESP-IDF pins Wi-Fi/BT protocol tasks to Core 0.' },
    ],
    assignment: 'Design a 2-task FreeRTOS architecture separating sensor sampling from MQTT upload.',
    summary: 'FreeRTOS, queues, watchdogs, and signed OTA form production-grade embedded firmware.',
  },
];

export interface EmbeddedProject {
  id: string;
  name: string;
  boardId: BoardId;
  stage: 'Idea' | 'Design' | 'Coding' | 'Simulation' | 'Testing';
  files: GeneratedFile[];
  updated: number;
}

export function createStarterEmbeddedProjects(): EmbeddedProject[] {
  const water = generateEmbeddedFromPrompt('automatic water level controller', 'esp32-devkit-v1');
  const motor = generateEmbeddedFromPrompt('pwm motor speed control', 'arduino-uno');
  return [
    { id: 'emb-p1', name: water.title, boardId: water.boardId, stage: 'Coding', files: water.files, updated: Date.now() },
    { id: 'emb-p2', name: motor.title, boardId: motor.boardId, stage: 'Design', files: motor.files, updated: Date.now() - 3600_000 },
  ];
}

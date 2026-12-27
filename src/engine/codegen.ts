import { labels, Nets } from './nets';
import type { Bench } from './types';

export interface Generated { code: string; libs: string[]; notes: string[] }

/**
 * Arduino (ESP32 core 3.x) firmware from the actual wiring. Every pin number comes from the
 * bench: a device that is not fully wired is skipped and explained, never given a guessed GPIO.
 */
export function generate(bench: Bench): Generated {
  const nets = new Nets(bench);
  const lb = labels(bench);
  const notes: string[] = [];
  const inc = new Set<string>(), libs = new Set<string>();
  const defs: string[] = [], globals: string[] = [], fns: string[] = [], setup: string[] = [], fast: string[] = [], slow: string[] = [];
  const mcu = bench.parts.find((p) => p.partId === 'esp32-devkit-v1');
  if (!mcu) return { code: '// Add an ESP32 DevKit V1 to the bench, wire it up, then generate again.\nvoid setup() {}\nvoid loop() {}\n', libs: [], notes: ['There is no ESP32 on the bench.'] };

  const count: Record<string, number> = {};
  const pins = (uid: string, ...ids: string[]): number[] | null => {
    const out: number[] = [];
    for (const id of ids) {
      const g = nets.gpioFor(uid, id);
      if (!g) { notes.push(`${lb[uid]} was skipped: ${id} does not reach a GPIO.`); return null; }
      out.push(g.gpio);
    }
    return out;
  };
  const def = (name: string, v: number | string, c = '') => defs.push(`#define ${name.padEnd(14)} ${v}${c ? `  // ${c}` : ''}`);
  const nm = (base: string) => { count[base] = (count[base] ?? 0) + 1; return count[base] === 1 ? base : `${base}${count[base]}`; };
  const byId = (id: string) => bench.parts.filter((p) => p.partId === id);
  const have = { temp: '', dist: '', presence: '', angle: '', vib: '' };
  const oledLines: string[] = [];

  /* I2C bus */
  const i2c = bench.parts.filter((p) => ['bme280', 'mpu6050', 'ina219', 'ssd1306'].includes(p.partId));
  const bus = i2c.map((p) => ({ p, pin: pins(p.uid, 'SDA', 'SCL') })).filter((x) => x.pin);
  if (bus.length) {
    const [sda, scl] = bus[0]!.pin!;
    inc.add('<Wire.h>');
    def('I2C_SDA', sda!); def('I2C_SCL', scl!);
    setup.push('Wire.begin(I2C_SDA, I2C_SCL);');
    for (const b of bus) if (b.pin![0] !== sda || b.pin![1] !== scl) notes.push(`${lb[b.p.uid]} is on a different I²C bus and was skipped. Put all I²C parts on the same SDA and SCL pins.`);
  }
  const onBus = new Set(bus.filter((b) => b.pin![0] === bus[0]!.pin![0] && b.pin![1] === bus[0]!.pin![1]).map((b) => b.p.uid));

  for (const p of byId('dht22')) {
    const q = pins(p.uid, 'DATA'); if (!q) continue;
    const v = nm('dht'), D = v.toUpperCase() + '_PIN';
    inc.add('<DHT.h>'); libs.add('DHT sensor library (Adafruit)');
    def(D, q[0]!); globals.push(`DHT ${v}(${D}, DHT22);`); setup.push(`${v}.begin();`);
    slow.push(`float ${v}T = ${v}.readTemperature();`, `float ${v}H = ${v}.readHumidity();`, `if (isnan(${v}T) || isnan(${v}H)) {`, `  Serial.println("DHT22: no reading, check the DATA wire");`, `} else {`, `  Serial.printf("Temperature: %.1f C  Humidity: %.1f %%\\n", ${v}T, ${v}H);`, `}`);
    have.temp ||= `${v}T`; oledLines.push(`oled.printf("T %.1fC H %.0f%%\\n", ${v}T, ${v}H);`);
  }
  for (const p of byId('bme280')) {
    if (!onBus.has(p.uid)) continue;
    inc.add('<Adafruit_BME280.h>'); libs.add('Adafruit BME280 Library');
    globals.push('Adafruit_BME280 bme;', 'bool bmeOk = false;');
    setup.push('bmeOk = bme.begin(0x76);', 'if (!bmeOk) Serial.println("BME280 not found: check wiring, or try 0x77");');
    slow.push('float airT = NAN, airH = NAN, airP = NAN;', 'if (bmeOk) {', '  airT = bme.readTemperature();', '  airH = bme.readHumidity();', '  airP = bme.readPressure() / 100.0;', '  Serial.printf("Temperature: %.1f C  Humidity: %.1f %%  Pressure: %.1f hPa\\n", airT, airH, airP);', '}');
    have.temp ||= 'airT'; oledLines.push('oled.printf("Temp  %.1f C\\n", airT);', 'oled.printf("Humid %.0f %%\\n", airH);', 'oled.printf("Press %.0f hPa\\n", airP);');
    break;
  }
  for (const p of byId('mpu6050')) {
    if (!onBus.has(p.uid)) continue;
    inc.add('<Adafruit_MPU6050.h>'); inc.add('<Adafruit_Sensor.h>'); libs.add('Adafruit MPU6050');
    globals.push('Adafruit_MPU6050 mpu;', 'bool mpuOk = false;', 'const float VIB_LIMIT = 3.0;  // m/s2 away from 1 g: set from your own baseline');
    setup.push('mpuOk = mpu.begin();', 'if (mpuOk) mpu.setAccelerometerRange(MPU6050_RANGE_8_G);', 'else Serial.println("MPU-6050 not found: check wiring");');
    slow.push('float vibration = 0;', 'if (mpuOk) {', '  sensors_event_t a, g, t;', '  mpu.getEvent(&a, &g, &t);', '  float ax = a.acceleration.x, ay = a.acceleration.y, az = a.acceleration.z;', '  vibration = fabs(sqrt(ax * ax + ay * ay + az * az) - 9.81);', '  Serial.printf("Accel x %.2f  y %.2f  z %.2f  vibration %.2f m/s2\\n", ax, ay, az, vibration);', '}');
    have.vib = 'vibration > VIB_LIMIT'; oledLines.push('oled.printf("Vib %.2f\\n", vibration);');
    break;
  }
  for (const p of byId('ina219')) {
    if (!onBus.has(p.uid)) continue;
    inc.add('<Adafruit_INA219.h>'); libs.add('Adafruit INA219');
    globals.push('Adafruit_INA219 ina;', 'bool inaOk = false;');
    setup.push('inaOk = ina.begin();', 'if (!inaOk) Serial.println("INA219 not found: check wiring");');
    slow.push('if (inaOk) {', '  Serial.printf("Bus %.2f V  current %.1f mA\\n", ina.getBusVoltage_V(), ina.getCurrent_mA());', '}');
    break;
  }
  for (const p of byId('hc-sr04')) {
    const q = pins(p.uid, 'TRIG', 'ECHO'); if (!q) continue;
    const v = nm('dist'), T = `TRIG${v.slice(4)}_PIN`, C = `ECHO${v.slice(4)}_PIN`;
    def(T, q[0]!); def(C, q[1]!, nets.gpioFor(p.uid, 'ECHO')?.viaResistor ? 'through the divider' : '');
    setup.push(`pinMode(${T}, OUTPUT);`, `pinMode(${C}, INPUT);`);
    if (!fns.some((f) => f.includes('readCm'))) fns.push('// Distance in cm, or -1 when no echo returns within 25 ms (about 4 m).\nfloat readCm(int trig, int echo) {\n  digitalWrite(trig, LOW);\n  delayMicroseconds(2);\n  digitalWrite(trig, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(trig, LOW);\n  unsigned long us = pulseIn(echo, HIGH, 25000);\n  if (us == 0) return -1;\n  return us * 0.0343 / 2.0;\n}');
    slow.push(`float ${v} = readCm(${T}, ${C});`, `if (${v} < 0) Serial.println("Distance: no echo");`, `else Serial.printf("Distance: %.1f cm\\n", ${v});`);
    have.dist ||= v; oledLines.push(`oled.printf("Dist %.1f cm\\n", ${v});`);
  }
  for (const p of byId('hlk-ld2410c')) {
    if (nets.connected(p.uid, 'OUT')) {
      const q = pins(p.uid, 'OUT'); if (!q) continue;
      def('RADAR_OUT', q[0]!); setup.push('pinMode(RADAR_OUT, INPUT);'); globals.push('int lastPresence = -1;');
      fast.push('int presence = digitalRead(RADAR_OUT);', 'if (presence != lastPresence) {', '  lastPresence = presence;', '  Serial.println(presence ? "Presence: someone is here" : "Presence: clear");', '}');
      have.presence = 'presence';
    }
    if (nets.connected(p.uid, 'TX')) {
      const q = pins(p.uid, 'TX', 'RX'); if (!q) continue;
      def('RADAR_RX', q[0]!, 'from radar TX'); def('RADAR_TX', q[1]!, 'to radar RX');
      setup.push('Serial1.begin(256000, SERIAL_8N1, RADAR_RX, RADAR_TX);');
      globals.push('uint8_t frame[23];', 'int framePos = 0;', 'int radarCm = -1;');
      fns.push('// LD2410 basic report: F4 F3 F2 F1, length, 02 AA, state, moving cm, energy, still cm, energy, ...\nvoid pollRadar() {\n  while (Serial1.available()) {\n    uint8_t b = Serial1.read();\n    if (framePos == 0 && b != 0xF4) continue;\n    if (framePos == 1 && b != 0xF3) { framePos = 0; continue; }\n    frame[framePos++] = b;\n    if (framePos == 23) {\n      framePos = 0;\n      if (frame[6] == 0x02 && frame[7] == 0xAA) {\n        int moving = frame[9] | (frame[10] << 8);\n        int still = frame[12] | (frame[13] << 8);\n        radarCm = (frame[8] == 0) ? -1 : ((frame[8] & 1) ? moving : still);\n      }\n    }\n  }\n}');
      fast.push('pollRadar();');
      slow.push('if (radarCm >= 0) Serial.printf("Radar target at %d cm\\n", radarCm);');
    }
    break;
  }
  for (const p of byId('hx711')) {
    const q = pins(p.uid, 'DT', 'SCK'); if (!q) continue;
    inc.add('<HX711.h>'); libs.add('HX711 Arduino Library (Bogdan Necula)');
    def('HX_DT', q[0]!); def('HX_SCK', q[1]!);
    globals.push('HX711 scale;', 'const float SCALE = 420000.0;  // raw counts per kg: replace after calibration');
    setup.push('scale.begin(HX_DT, HX_SCK);', 'if (scale.wait_ready_timeout(1000)) {', '  scale.set_scale(SCALE);', '  Serial.println("Scale ready. Send t in the serial monitor to tare.");', '} else {', '  Serial.println("HX711 not ready: check DT and SCK");', '}');
    fast.push("if (Serial.available() && Serial.read() == 't') {", '  scale.tare();', '  Serial.println("Tared");', '}');
    slow.push('if (scale.wait_ready_timeout(200)) {', '  Serial.printf("Load: %.3f kg\\n", scale.get_units(3));', '} else {', '  Serial.println("Load: no data from HX711");', '}');
    break;
  }
  for (const p of byId('pot-10k')) {
    const q = pins(p.uid, 'W'); if (!q) continue;
    const v = nm('knob'); def(v.toUpperCase() + '_PIN', q[0]!);
    slow.push(`int ${v} = analogRead(${v.toUpperCase()}_PIN);  // 0 to 4095`, `Serial.printf("Knob: %d (%.2f V)\\n", ${v}, ${v} * 3.3 / 4095.0);`);
    have.angle ||= v;
  }
  for (const p of byId('button')) {
    const a = nets.gpioFor(p.uid, '1') ?? nets.gpioFor(p.uid, '2');
    if (!a) { notes.push(`${lb[p.uid]} was skipped: it does not reach a GPIO.`); continue; }
    const v = nm('button'), D = v.toUpperCase() + '_PIN';
    def(D, a.gpio); setup.push(`pinMode(${D}, INPUT_PULLUP);`); globals.push(`int ${v}Last = HIGH;`, `unsigned long ${v}At = 0;`);
    fast.push(`int ${v}Now = digitalRead(${D});`, `if (${v}Now != ${v}Last && millis() - ${v}At > 30) {  // 30 ms debounce`, `  ${v}Last = ${v}Now;`, `  ${v}At = millis();`, `  Serial.println(${v}Now == LOW ? "Button pressed" : "Button released");`, '}');
  }
  for (const p of bench.parts.filter((x) => x.partId === 'max3485' || x.partId === 'max485')) {
    const q = pins(p.uid, 'RO', 'DI', 'DE'); if (!q) continue;
    def('RS485_RX', q[0]!, 'from RO'); def('RS485_TX', q[1]!, 'to DI'); def('RS485_DE', q[2]!, 'DE and RE joined'); def('SLAVE_ID', 1, 'set to your meter’s address');
    setup.push('pinMode(RS485_DE, OUTPUT);', 'digitalWrite(RS485_DE, LOW);  // listen', 'Serial2.begin(9600, SERIAL_8N1, RS485_RX, RS485_TX);');
    fns.push('uint16_t crc16(const uint8_t *data, int len) {\n  uint16_t crc = 0xFFFF;\n  for (int i = 0; i < len; i++) {\n    crc ^= data[i];\n    for (int b = 0; b < 8; b++) {\n      if (crc & 1) crc = (crc >> 1) ^ 0xA001;\n      else crc = crc >> 1;\n    }\n  }\n  return crc;\n}');
    fns.push('uint16_t regs[8];\n\n// Modbus RTU function 4 (read input registers). Returns 0 on success.\n// 1 = timeout, 2 = bad CRC, 3 = the slave returned an exception.\nint readRegs(uint8_t id, uint16_t start, uint8_t count) {\n  uint8_t req[8];\n  req[0] = id;\n  req[1] = 4;\n  req[2] = start >> 8;\n  req[3] = start & 0xFF;\n  req[4] = 0;\n  req[5] = count;\n  uint16_t c = crc16(req, 6);\n  req[6] = c & 0xFF;\n  req[7] = c >> 8;\n\n  while (Serial2.available()) Serial2.read();  // drop old bytes\n  digitalWrite(RS485_DE, HIGH);\n  Serial2.write(req, 8);\n  Serial2.flush();  // wait until the last bit has left\n  digitalWrite(RS485_DE, LOW);\n\n  uint8_t rx[32];\n  int n = 0;\n  int want = 5 + 2 * count;\n  unsigned long t0 = millis();\n  while (millis() - t0 < 300 && n < want) {\n    if (Serial2.available()) {\n      rx[n++] = Serial2.read();\n      if (n == 5 && (rx[1] & 0x80)) return 3;\n    }\n  }\n  if (n < want) return 1;\n  uint16_t got = rx[n - 2] | (rx[n - 1] << 8);\n  if (crc16(rx, n - 2) != got) return 2;\n  for (int i = 0; i < count; i++) regs[i] = (rx[3 + 2 * i] << 8) | rx[4 + 2 * i];\n  return 0;\n}');
    slow.push('int err = readRegs(SLAVE_ID, 0, 3);', 'if (err == 0) {', '  Serial.printf("Meter: %.1f V  %.2f A  %d W\\n", regs[0] / 10.0, regs[1] / 100.0, regs[2]);', '} else {', '  Serial.printf("Meter: Modbus error %d (1 timeout, 2 CRC, 3 exception)\\n", err);', '}');
    notes.push('Registers 0 to 2 match the simulated meter. A real meter has its own register map: change the addresses and scaling from its manual.');
    break;
  }
  for (const p of byId('rfm95w')) {
    const q = pins(p.uid, 'NSS', 'RST', 'DIO0', 'SCK', 'MISO', 'MOSI'); if (!q) continue;
    inc.add('<SPI.h>'); inc.add('<LoRa.h>'); libs.add('LoRa (Sandeep Mistry)');
    def('LORA_SS', q[0]!); def('LORA_RST', q[1]!); def('LORA_DIO0', q[2]!); def('LORA_SCK', q[3]!); def('LORA_MISO', q[4]!); def('LORA_MOSI', q[5]!);
    globals.push('bool loraOk = false;', 'unsigned long lastTx = 0;', 'const unsigned long TX_EVERY = 30000;  // keep airtime low');
    setup.push('SPI.begin(LORA_SCK, LORA_MISO, LORA_MOSI, LORA_SS);', 'LoRa.setPins(LORA_SS, LORA_RST, LORA_DIO0);', 'loraOk = LoRa.begin(865062500);  // Hz, first IN865 channel', 'if (loraOk) { LoRa.setSpreadingFactor(9); LoRa.setTxPower(14); }', 'else Serial.println("LoRa radio not found: check SPI wiring and 3.3 V");');
    slow.push('if (loraOk && (lastTx == 0 || millis() - lastTx > TX_EVERY)) {', '  lastTx = millis();', '  LoRa.beginPacket();', `  LoRa.print(${have.temp ? `"T=" + String(${have.temp}, 1)` : '"hello"'});`, '  LoRa.endPacket();', '  Serial.println("LoRa: packet sent");', '}');
    notes.push('865.0625 MHz and 14 dBm are starting values. Confirm India’s current power and duty-cycle limits for your device class before you transmit.');
    break;
  }
  for (const p of byId('ssd1306')) {
    if (!onBus.has(p.uid)) continue;
    inc.add('<Adafruit_GFX.h>'); inc.add('<Adafruit_SSD1306.h>'); libs.add('Adafruit SSD1306');
    globals.push('Adafruit_SSD1306 oled(128, 64, &Wire, -1);', 'bool oledOk = false;');
    setup.push('oledOk = oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);', 'if (!oledOk) Serial.println("OLED not found: try 0x3D");');
    slow.push('if (oledOk) {', '  oled.clearDisplay();', '  oled.setTextColor(SSD1306_WHITE);', '  oled.setTextSize(1);', '  oled.setCursor(0, 0);', ...(oledLines.length ? oledLines : ['oled.println("EngineeringVerse");', 'oled.println(millis() / 1000);']).map((l) => '  ' + l), '  oled.display();', '}');
    break;
  }
  for (const p of byId('relay-1ch')) {
    const q = pins(p.uid, 'IN'); if (!q) continue;
    const D = nm('relay').toUpperCase() + '_PIN'; def(D, q[0]!);
    if (!defs.some((d) => d.includes('RELAY_ON'))) { def('RELAY_ON', 'LOW', 'most relay boards are active LOW'); def('RELAY_OFF', 'HIGH'); }
    setup.push(`digitalWrite(${D}, RELAY_OFF);  // set the level before the pin becomes an output`, `pinMode(${D}, OUTPUT);`);
    if (have.dist) {
      if (!globals.some((g) => g.includes('PUMP_ON'))) globals.push('const float PUMP_ON_CM = 80;   // water is low', 'const float PUMP_OFF_CM = 30;  // tank is full', 'bool pumpOn = false;');
      slow.push(`if (${have.dist} > PUMP_ON_CM) pumpOn = true;`, `if (${have.dist} < PUMP_OFF_CM) pumpOn = false;  // also stops when there is no echo`, `digitalWrite(${D}, pumpOn ? RELAY_ON : RELAY_OFF);`, 'Serial.println(pumpOn ? "Pump: ON" : "Pump: off");');
    } else if (have.temp) {
      globals.push('bool fanOn = false;');
      slow.push(`if (${have.temp} > 32.0) fanOn = true;`, `if (${have.temp} < 30.0) fanOn = false;  // 2 C of hysteresis`, `digitalWrite(${D}, fanOn ? RELAY_ON : RELAY_OFF);`, 'Serial.println(fanOn ? "Fan: ON" : "Fan: off");');
    } else notes.push(`${lb[p.uid]} is set up but stays off: there is no sensor to control it.`);
  }
  for (const p of byId('sg90')) {
    const q = pins(p.uid, 'SIG'); if (!q) continue;
    const v = nm('servo'), D = v.toUpperCase() + '_PIN';
    inc.add('<ESP32Servo.h>'); libs.add('ESP32Servo'); def(D, q[0]!); globals.push(`Servo ${v};`); setup.push(`${v}.attach(${D}, 500, 2400);`);
    if (have.angle) fast.push(`${v}.write(map(analogRead(${have.angle.toUpperCase()}_PIN), 0, 4095, 0, 180));`);
    else slow.push(`${v}.write((millis() / 1000) % 2 ? 150 : 30);`);
  }
  for (const p of byId('led-red')) {
    const g = nets.gpioFor(p.uid, 'A') ?? nets.gpioFor(p.uid, 'K');
    if (!g) { if (nets.connected(p.uid, 'A')) notes.push(`${lb[p.uid]} was skipped: it does not reach a GPIO.`); continue; }
    const v = nm('led'), D = v.toUpperCase() + '_PIN'; def(D, g.gpio); setup.push(`pinMode(${D}, OUTPUT);`);
    if (have.presence) fast.push(`digitalWrite(${D}, presence);`);
    else if (have.vib) slow.push(`digitalWrite(${D}, ${have.vib});`);
    else { globals.push(`unsigned long ${v}At = 0;`, `bool ${v}On = false;`); fast.push(`if (millis() - ${v}At >= 500) {`, `  ${v}At = millis();`, `  ${v}On = !${v}On;`, `  digitalWrite(${D}, ${v}On);`, `  Serial.println(${v}On ? "LED on" : "LED off");`, '}'); }
  }

  const ind = (a: string[], n: number) => a.map((l) => ' '.repeat(n) + l).join('\n');
  const interval = byId('sg90').length || byId('hx711').length ? 1000 : 2000;
  const code = [
    '// Generated by EngineeringVerse AI from the wiring on the bench.',
    '// Board: ESP32 DevKit V1 (Arduino board "DOIT ESP32 DEVKIT V1", ESP32 core 3.x)',
    ...(libs.size ? [`// Libraries: ${[...libs].join(', ')}`] : []), '',
    ...[...inc].map((i) => `#include ${i}`), ...(inc.size ? [''] : []),
    ...defs, ...(defs.length ? [''] : []), ...globals, ...(globals.length ? [''] : []),
    ...(slow.length ? [`const unsigned long INTERVAL = ${interval};  // ms between readings`, 'unsigned long lastRead = 0;', ''] : []),
    ...fns.flatMap((f) => [f, '']),
    'void setup() {', '  Serial.begin(115200);', '  delay(200);', ind(setup, 2), '  Serial.println("Ready");', '}', '',
    'void loop() {', ind(fast, 2), ...(slow.length ? ['', '  if (lastRead != 0 && millis() - lastRead < INTERVAL) return;', '  lastRead = millis();', ind(slow, 2)] : []), '}', '',
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
  if (!setup.length) notes.push('Nothing is wired to the ESP32 yet, so this is an empty sketch.');
  return { code, libs: [...libs], notes };
}

/** GPIO numbers a sketch uses that are not wired, or should not be used. */
export function lintPins(code: string, bench: Bench): string[] {
  const nets = new Nets(bench);
  const mcu = bench.parts.find((p) => p.partId === 'esp32-devkit-v1');
  if (!mcu) return [];
  const wired = new Map<number, string>();
  for (const l of nets.byNet.values()) for (const p of l) if (p.pin.gpio !== undefined && nets.connected(p.inst.uid, p.pin.id)) wired.set(p.pin.gpio, p.pin.label);
  const macro = new Map([...code.matchAll(/^\s*(?:#define\s+(\w+)\s+|(?:const\s+|static\s+|constexpr\s+)+(?:int|uint8_t|byte|gpio_num_t)\s+(\w+)\s*=\s*)(\d+)/gm)].map((m) => [m[1] ?? m[2]!, +m[3]!]));
  const used = new Set<number>();
  for (const m of code.matchAll(/\b(?:pinMode|digitalWrite|digitalRead|analogRead|analogWrite|ledcAttach|pulseIn)\s*\(\s*(\w+)/g)) {
    const n = /^\d+$/.test(m[1]!) ? +m[1]! : macro.get(m[1]!);
    if (n !== undefined) used.add(n);
  }
  const out: string[] = [];
  for (const n of [...used].sort((a, b) => a - b)) {
    if (n >= 6 && n <= 11) out.push(`GPIO${n} is connected to the flash chip inside the module. Using it will crash the board.`);
    else if (!wired.has(n) && n !== 2) out.push(`The code uses GPIO${n}, but nothing is wired to it on the bench.`);
  }
  return out;
}

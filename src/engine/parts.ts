import type { PartDef, PinDef } from './types';

/**
 * Component library.
 *
 * Rule: a rating is marked `datasheet` only if it was read in a published source during
 * this build (see `sources`). Everything else says what still needs checking. Do not
 * upgrade `trust` without adding the source that justifies it.
 */

const esp = (row: 'L' | 'R', id: string, label: string, gpio: number, extra: Partial<PinDef> = {}): PinDef => ({
  id, label, row, gpio, kind: 'io', vMax: 3.6, vHigh: 3.3, vIH: 2.475, ...extra,
});
const gnd = (row: PinDef['row'], id = 'GND', label = 'GND'): PinDef => ({ id, label, row, kind: 'gnd', required: true });

const ESP32: PartDef = {
  id: 'esp32-devkit-v1', name: 'ESP32 DevKit V1 (30-pin)', mfr: 'DOIT and clones; module by Espressif', mpn: 'ESP32-WROOM-32 on DevKit V1',
  category: 'Controllers', body: 'board', color: '#2a3a52',
  summary: 'Wi-Fi and Bluetooth microcontroller board with 25 usable GPIOs at 3.3 V.',
  definition: 'A development board that carries an ESP32-WROOM-32 module, a USB-to-serial chip and a 3.3 V regulator on two 15-pin headers.',
  working: 'USB or VIN feeds a linear regulator that makes 3.3 V for the module. Your firmware runs from 4 MB of flash. At reset the chip samples five strapping pins to decide how to boot, so what you connect to those pins matters before your code starts.',
  uses: ['Sensor nodes', 'Modbus-to-Wi-Fi gateways', 'Motor and relay control', 'Energy monitoring'],
  advantages: ['Wi-Fi and Bluetooth on one chip', 'Three UARTs whose pins can be remapped', 'Large Arduino and ESP-IDF ecosystem'],
  limits: ['GPIOs are not 5 V tolerant', 'ADC2 pins cannot be read while Wi-Fi is on', 'The WROOM-32 module is marked “not recommended for new designs” by Espressif'],
  safety: 'Never put more than 3.6 V on a GPIO. Do not power it from USB and from VIN at the same time unless you know your board isolates them.',
  faults: [
    { symptom: 'Resets or “brownout detector” messages when Wi-Fi starts', check: 'The supply must deliver at least 500 mA. Try a shorter USB cable or a stronger supply.' },
    { symptom: 'Will not boot with a circuit attached', check: 'Look for anything pulling GPIO12 high or GPIO0 low at reset.' },
    { symptom: 'Upload fails with “Failed to connect”', check: 'Hold BOOT while the upload starts, and use a data USB cable, not a charge-only one.' },
  ],
  exercise: 'Blink the on-board LED on GPIO2, then move the LED to GPIO23 with a 220 Ω resistor and change one line of code.',
  specs: [
    { k: 'Module supply', v: '3.0 – 3.6 V', src: 0 }, { k: 'Average current', v: '80 mA', src: 0 }, { k: 'Supply must deliver', v: '500 mA minimum', src: 0 },
    { k: 'Flash', v: '4 MB', src: 0 }, { k: 'Ambient', v: '−40 to +85 °C', src: 0 }, { k: 'Strapping pins', v: 'GPIO0, 2, 5, 12, 15', src: 0 },
    { k: 'GPIO broken out', v: '25', src: 1 }, { k: 'On-board LED', v: 'GPIO2', src: 1 },
  ],
  sources: [
    { label: 'Espressif ESP32-WROOM-32 datasheet', url: 'https://www.espressif.com/sites/default/files/documentation/esp32-wroom-32_datasheet_en.pdf' },
    { label: 'espboards.dev, DOIT DevKit V1', url: 'https://www.espboards.dev/esp32/esp32doit-devkit-v1/' },
    { label: 'DeepBlueMbedded, 30-pin pinout', url: 'https://deepbluembedded.com/esp32-pinout-devkit-v1-datasheet-schematic/' },
  ],
  trust: 'mixed', trustNote: 'Module ratings come from Espressif’s datasheet. The board is made by many vendors: the VIN range, regulator limit and header order can differ, so compare with the print on your own board.',
  dims: [28, 51.5, 5], dimsNote: 'Approximate. Published widths for this board disagree (23 to 28 mm).',
  mA: { typ: 80, peak: 500 },
  regulator: { in: 'VIN', out: '3V3', gnd: 'GND', vin: [4.5, 12], headroom: 1.1, maxA: 0.8 },
  internal: [['GND', 'GND2']],
  props: [{ key: 'usb', label: 'USB cable plugged in', options: [0, 1], def: 1 }],
  pins: [
    { id: 'EN', label: 'EN', row: 'L', kind: 'in', vMax: 3.6, note: 'Reset. Low stops the chip.' },
    esp('L', 'D36', 'VP 36', 36, { inputOnly: true, adc: 1 }), esp('L', 'D39', 'VN 39', 39, { inputOnly: true, adc: 1 }),
    esp('L', 'D34', 'D34', 34, { inputOnly: true, adc: 1 }), esp('L', 'D35', 'D35', 35, { inputOnly: true, adc: 1 }),
    esp('L', 'D32', 'D32', 32, { adc: 1 }), esp('L', 'D33', 'D33', 33, { adc: 1 }),
    esp('L', 'D25', 'D25', 25, { adc: 2 }), esp('L', 'D26', 'D26', 26, { adc: 2 }), esp('L', 'D27', 'D27', 27, { adc: 2 }),
    esp('L', 'D14', 'D14', 14, { adc: 2 }), esp('L', 'D12', 'D12', 12, { adc: 2, strap: 'must be low at reset, or the flash gets the wrong voltage and the board will not boot' }),
    esp('L', 'D13', 'D13', 13, { adc: 2 }), gnd('L', 'GND2'),
    { id: 'VIN', label: 'VIN', row: 'L', kind: 'power_in', range: [4.5, 12], note: '5 V input. Becomes a 5 V output when USB is plugged in.' },
    esp('R', 'D23', 'D23', 23), esp('R', 'D22', 'D22', 22), esp('R', 'TX0', 'TX0 1', 1, { note: 'Used by USB serial.' }), esp('R', 'RX0', 'RX0 3', 3, { note: 'Used by USB serial.' }),
    esp('R', 'D21', 'D21', 21), esp('R', 'D19', 'D19', 19), esp('R', 'D18', 'D18', 18), esp('R', 'D5', 'D5', 5, { strap: 'pulled high at reset; it affects SDIO timing only' }),
    esp('R', 'TX2', 'TX2 17', 17), esp('R', 'RX2', 'RX2 16', 16), esp('R', 'D4', 'D4', 4, { adc: 2 }),
    esp('R', 'D2', 'D2', 2, { adc: 2, strap: 'must be low or floating to enter upload mode; it also drives the on-board LED' }),
    esp('R', 'D15', 'D15', 15, { adc: 2, strap: 'low at reset silences the boot log' }), { ...gnd('R'), required: false }, { id: '3V3', label: '3V3', row: 'R', kind: 'power_out', note: 'Regulated output.' },
  ],
};

const LD2410: PartDef = {
  id: 'hlk-ld2410c', name: 'HLK-LD2410C presence radar', mfr: 'Hi-Link', mpn: 'HLK-LD2410C', category: 'Sensors', body: 'module', color: '#12324a',
  summary: '24 GHz FMCW radar that detects still and moving people.',
  definition: 'A millimetre-wave presence sensor with a logic output and a UART that reports target state and distance.',
  working: 'It transmits a 24 GHz chirp and mixes the echo with the outgoing signal. The difference frequency gives distance; small phase changes from breathing reveal a person who is sitting still.',
  uses: ['Room occupancy', 'Lighting control', 'Security presence detection'], advantages: ['Sees people who do not move', 'Works in darkness and through thin plastic'],
  limits: ['0.75 m distance steps', 'Fans, curtains and pets can trigger it', 'Not a certified safety device'],
  safety: 'Do not use it as the only protection around machinery.',
  faults: [{ symptom: 'Always reports presence', check: 'Look for fans or moving curtains in its ±60° view, then lower the gate sensitivity.' }, { symptom: 'No UART data', check: 'Use 256000 baud and cross TX with RX.' }],
  exercise: 'Connect only OUT first. Walk away and time how long the output stays high.',
  specs: [{ k: 'Supply', v: '5 – 12 V (5 V suggested)', src: 0 }, { k: 'Supply must deliver', v: 'over 200 mA', src: 0 }, { k: 'Average current', v: '80 mA', src: 1 }, { k: 'Signal level', v: '3.3 V', src: 0 }, { k: 'UART', v: '256000 baud, 8N1', src: 0 }, { k: 'Range', v: '0.75 – 6 m, ±60°', src: 1 }],
  sources: [{ label: 'Hi-Link LD2410C serial protocol v1.00', url: 'https://www.sudo.is/docs/esphome/components/ld2410/HLK-LD2410C_Serial_communication_protocol_v1.00.pdf' }, { label: 'DFRobot SEN0557 wiki', url: 'https://wiki.dfrobot.com/sen0557/' }],
  trust: 'datasheet', trustNote: 'Supply, current, levels and pin order were read in the listed sources.',
  dims: [22, 16, 3], dimsNote: 'Illustrative size.', mA: { typ: 80, peak: 200, supplyMin: 200 },
  pins: [
    { id: 'TX', label: 'TX', row: 'F', kind: 'out', role: 'TX', vHigh: 3.3 }, { id: 'RX', label: 'RX', row: 'F', kind: 'in', role: 'RX', vMax: 3.6, vIH: 2.0 },
    { id: 'OUT', label: 'OUT', row: 'F', kind: 'out', role: 'OUT', vHigh: 3.3 }, gnd('F'), { id: 'VCC', label: 'VCC', row: 'F', kind: 'power_in', range: [5, 12], required: true },
  ],
};

const HCSR04: PartDef = {
  id: 'hc-sr04', name: 'HC-SR04 ultrasonic sensor', mfr: 'Various', mpn: 'HC-SR04', category: 'Sensors', body: 'ultrasonic', color: '#17457a',
  summary: 'Measures distance from 2 cm to 4 m with sound.',
  definition: 'An ultrasonic rangefinder that returns distance as the width of a pulse.',
  working: 'A 10 µs pulse on TRIG sends eight 40 kHz bursts. ECHO stays high until the reflection returns, so distance = pulse time × speed of sound ÷ 2.',
  uses: ['Tank level', 'Parking aids', 'Robot obstacle detection'], advantages: ['Very cheap', 'Not affected by light or colour'],
  limits: ['ECHO is a 5 V signal', 'Soft or angled surfaces reflect poorly', '15° beam'],
  safety: 'ECHO swings to 5 V. Use a divider (for example 1 kΩ and 2 kΩ) before a 3.3 V GPIO.',
  faults: [{ symptom: 'Always reads 0', check: 'Check for 5 V on VCC and that TRIG and ECHO are not swapped.' }, { symptom: 'Jumpy readings', check: 'Leave at least 60 ms between measurements.' }],
  exercise: 'Load the tank level project, remove the 2 kΩ resistor and see what the checker reports.',
  specs: [{ k: 'Supply', v: '5 V (4.5 – 5.5 V)', src: 1 }, { k: 'Working current', v: '15 mA (20 mA max)', src: 1 }, { k: 'Range', v: '2 – 400 cm', src: 0 }, { k: 'Trigger', v: '10 µs TTL pulse', src: 0 }, { k: 'Size', v: '45 × 20 × 15 mm', src: 0 }],
  sources: [{ label: 'HC-SR04 datasheet', url: 'https://cse.unl.edu/~jfalkinburg/cse_courses/2019/236/HC-SR04.pdf' }, { label: 'Cytron HC-SR04 user manual', url: 'https://embedded.fel.cvut.cz/sites/default/files/kurzy/lpe/ultrasonic_hc-sr04/HCSR04_DS_Cytron.pdf' }],
  trust: 'datasheet', trustNote: 'Applies to the 5 V version. Newer 3.3 – 5 V versions exist; check the marking on yours.',
  dims: [45, 20, 3], dimsNote: 'From the datasheet.', mA: { typ: 15, peak: 20 },
  pins: [
    { id: 'VCC', label: 'VCC', row: 'F', kind: 'power_in', range: [4.5, 5.5], required: true }, { id: 'TRIG', label: 'TRIG', row: 'F', kind: 'in', role: 'TRIG', vMax: 5.5, vIH: 2.0, required: true },
    { id: 'ECHO', label: 'ECHO', row: 'F', kind: 'out', role: 'ECHO', vHigh: 5, required: true }, gnd('F'),
  ],
};

const DHT22: PartDef = {
  id: 'dht22', name: 'DHT22 temperature and humidity', mfr: 'Aosong', mpn: 'AM2302 / DHT22', category: 'Sensors', body: 'dht', color: '#e9edf0',
  summary: 'Digital temperature and humidity on one wire.',
  definition: 'A capacitive humidity sensor and thermistor with a small controller that sends 40 bits per reading.',
  working: 'The MCU pulls DATA low to ask for a reading. The sensor answers with 40 bits in which the length of each high pulse is a 0 or a 1.',
  uses: ['Room climate', 'Greenhouses', 'Panel temperature'], advantages: ['One data wire', 'Factory calibrated'],
  limits: ['One reading every 2 seconds', 'Not Dallas 1-Wire compatible'], safety: 'Low voltage only. Keep the vents dry.',
  faults: [{ symptom: 'Reads nan', check: 'Check the pull-up on DATA (about 5 to 10 kΩ) and wait 2 s between readings.' }],
  exercise: 'Read it every 2 s, then every 200 ms, and note when readings fail.',
  specs: [{ k: 'Supply', v: '3.3 – 6 V', src: 0 }, { k: 'Current while measuring', v: '1 – 1.5 mA', src: 1 }, { k: 'Range', v: '−40 to 80 °C, 0 – 100 % RH', src: 0 }, { k: 'Reading interval', v: '2 s or longer', src: 1 }],
  sources: [{ label: 'DHT22 datasheet (SparkFun copy)', url: 'https://cdn.sparkfun.com/assets/f/7/d/9/c/DHT22.pdf' }, { label: 'DHT22 datasheet, electrical table', url: 'https://vikiwat.com/userfiles/productimages/107818/files/dht22-datasheet-en.pdf' }],
  trust: 'datasheet', trustNote: 'Modelled as the 3-pin module that includes a pull-up resistor. A bare 4-pin sensor needs one added.',
  dims: [15, 20, 8], dimsNote: 'Illustrative size.', mA: { typ: 1, peak: 1.5 },
  pins: [{ id: 'VCC', label: 'VCC', row: 'F', kind: 'power_in', range: [3.3, 6], required: true }, { id: 'DATA', label: 'DATA', row: 'F', kind: 'io', role: 'DATA', vMax: 6, vHigh: -1, vIH: 2, required: true, note: 'Pulled up to VCC on the module.' }, gnd('F')],
};

const i2cPins = (range: [number, number], vMax: number): PinDef[] => [
  { id: 'VCC', label: 'VCC', row: 'F', kind: 'power_in', range, required: true }, gnd('F'),
  { id: 'SCL', label: 'SCL', row: 'F', kind: 'io', role: 'SCL', vMax, vIH: 2, required: true }, { id: 'SDA', label: 'SDA', row: 'F', kind: 'io', role: 'SDA', vMax, vIH: 2, required: true },
];

const BME280: PartDef = {
  id: 'bme280', name: 'BME280 climate sensor', mfr: 'Bosch Sensortec', mpn: 'BME280', category: 'Sensors', body: 'module', color: '#3b2a63',
  summary: 'Temperature, humidity and air pressure over I²C.',
  definition: 'A combined environmental sensor in a 2.5 × 2.5 mm package, normally used on a small breakout board.',
  working: 'Three sensing elements share one ADC. The MCU reads raw values over I²C and corrects them with calibration numbers stored in each chip.',
  uses: ['Weather stations', 'Altitude estimates', 'HVAC'], advantages: ['Three quantities in one part', 'Microamp current'], limits: ['Self-heating raises readings slightly', 'The chip is a 3.3 V part'],
  safety: 'Do not connect a bare BME280 to 5 V. Its absolute maximum supply is 4.25 V.',
  faults: [{ symptom: '“Sensor not found”', check: 'Try address 0x77 instead of 0x76, and check SDA and SCL are not swapped.' }, { symptom: 'No humidity reading', check: 'You may have a BMP280, which looks the same.' }],
  exercise: 'Hold the sensor at floor level and then above your head. Can you see the pressure change?',
  specs: [{ k: 'Supply (VDD)', v: '1.71 – 3.6 V', src: 0 }, { k: 'Absolute maximum supply', v: '4.25 V', src: 1 }, { k: 'I²C address', v: '0x76 or 0x77', src: 2 }, { k: 'Range', v: '300 – 1100 hPa, −40 to +85 °C', src: 3 }],
  sources: [{ label: 'Bosch BME280 datasheet', url: 'https://cdn.sparkfun.com/assets/5/3/0/f/7/BME280_Datasheet.pdf' }, { label: 'Bosch BME280 DS002, ratings', url: 'https://www.scribd.com/document/437310284/BST-BME280-DS002' }, { label: 'SparkFun BME280 guide', url: 'https://learn.sparkfun.com/tutorials/qwiic-atmospheric-sensor-bme280-hookup-guide/hardware-overview' }, { label: 'Bosch BME280 flyer', url: 'https://www.bosch-sensortec.com/media/boschsensortec/downloads/product_flyer/bst-bme280-fl000.pdf' }],
  trust: 'datasheet', trustNote: 'Chip ratings. Some breakout boards add a regulator and accept 5 V; the checker assumes yours does not.',
  dims: [12, 15, 2.5], dimsNote: 'Illustrative size.', mA: { typ: 0.7, peak: 1 }, i2c: 0x76, pins: i2cPins([1.71, 3.6], 3.6),
};

const MPU6050: PartDef = {
  id: 'mpu6050', name: 'MPU-6050 motion sensor', mfr: 'TDK InvenSense', mpn: 'MPU-6050', category: 'Sensors', body: 'module', color: '#1d3f7a',
  summary: 'Three-axis accelerometer and gyroscope over I²C.',
  definition: 'A six-axis MEMS inertial sensor with 16-bit converters.', working: 'Tiny silicon masses move under acceleration and rotation. The change in capacitance is digitised for each axis.',
  uses: ['Vibration trend monitoring', 'Tilt', 'Robot balancing'], advantages: ['Six axes in one part', 'Well supported'],
  limits: ['TDK lists it as end of life; ICM-42670-P is its suggested replacement', 'Too slow and noisy for bearing diagnostics'],
  safety: 'Vibration readings here are for learning, not machine protection.',
  faults: [{ symptom: 'Angles drift', check: 'Combine gyroscope and accelerometer with a complementary filter.' }, { symptom: 'Not found at 0x68', check: 'If AD0 is high, the address is 0x69.' }],
  exercise: 'Lay it flat and confirm the Z axis reads about 9.8 m/s².',
  specs: [{ k: 'Supply (VDD)', v: '2.375 – 3.46 V', src: 0 }, { k: 'Operating current', v: '3.8 – 3.9 mA', src: 0 }, { k: 'I²C address', v: '0x68, or 0x69 with AD0 high', src: 1 }],
  sources: [{ label: 'TDK MPU-6050 product page', url: 'https://invensense.tdk.com/?p=559' }, { label: 'Adafruit MPU6050 guide', url: 'https://learn.adafruit.com/mpu6050-6-dof-accelerometer-and-gyro/pinouts.md' }],
  trust: 'datasheet', trustNote: 'Chip ratings. The common GY-521 board has a regulator and is often fed 5 V; the checker uses the stricter chip limit.',
  dims: [16, 21, 2.5], dimsNote: 'Illustrative size.', mA: { typ: 3.9, peak: 5 }, i2c: 0x68, pins: i2cPins([2.375, 3.46], 3.6),
};

const INA219: PartDef = {
  id: 'ina219', name: 'INA219 current monitor', mfr: 'Texas Instruments', mpn: 'INA219', category: 'Sensors', body: 'module', color: '#5a2436',
  summary: 'Measures DC voltage, current and power up to 26 V.',
  definition: 'A high-side current shunt and power monitor with an I²C interface.', working: 'Current passes through a small shunt resistor. The chip measures the millivolts across it and the bus voltage, then multiplies them.',
  uses: ['Battery and solar monitoring', 'Finding what drains a battery'], advantages: ['High-side measurement', 'Reports power directly'],
  limits: ['DC only', '26 V maximum on the bus'], safety: 'Never use it on mains. The bus input must stay below 26 V.',
  faults: [{ symptom: 'Negative current', check: 'VIN+ and VIN− are swapped.' }, { symptom: 'Current always zero', check: 'The load current must pass through VIN+ to VIN−.' }],
  exercise: 'Measure your board’s current with Wi-Fi off and then on.',
  specs: [{ k: 'Supply', v: '3 – 5.5 V, 1 mA max', src: 0 }, { k: 'Bus voltage', v: '0 – 26 V', src: 0 }, { k: 'I²C addresses', v: '16 selectable; 0x40 by default on common boards', src: 0 }],
  sources: [{ label: 'TI INA219 product page', url: 'https://www.ti.com/product/ina219' }], trust: 'datasheet', trustNote: 'Supply and bus limits are from TI. The shunt value depends on the breakout board (often 0.1 Ω).',
  dims: [26, 22, 3], dimsNote: 'Illustrative size.', mA: { typ: 0.7, peak: 1 }, i2c: 0x40,
  internal: [['VIN+', 'VIN-']],
  pins: [...i2cPins([3, 5.5], 5.5), { id: 'VIN+', label: 'VIN+', row: 'B', kind: 'passive', note: 'Supply side of the shunt.' }, { id: 'VIN-', label: 'VIN−', row: 'B', kind: 'passive', note: 'Load side of the shunt.' }],
};

const HX711: PartDef = {
  id: 'hx711', name: 'HX711 bridge amplifier', mfr: 'Avia Semiconductor', mpn: 'HX711', category: 'Sensors', body: 'module', color: '#1f5136',
  summary: '24-bit ADC for load cells and strain gauges.',
  definition: 'A bridge amplifier and 24-bit converter made for weigh scales.', working: 'It powers the bridge, amplifies its millivolt output by 128 and converts it. The MCU clocks the 24 bits out on two wires.',
  uses: ['Weighing', 'Strain monitoring', 'Force measurement'], advantages: ['Reads millivolt signals directly', 'Two wires to the MCU'], limits: ['10 or 80 samples per second, so no fast vibration', 'Needs calibration with a known weight'],
  safety: 'A learning setup is not a certified weighing or structural system.',
  faults: [{ symptom: 'Reading falls when you add weight', check: 'Swap A+ and A−.' }, { symptom: 'Slow drift', check: 'Let it warm up for a few minutes, then tare again.' }],
  exercise: 'Tare, add a known 1 kg mass, and work out your scale factor.',
  specs: [{ k: 'Supply', v: '2.6 – 5.5 V', src: 0 }, { k: 'Current', v: 'under 1.5 mA', src: 0 }, { k: 'Gain', v: '32, 64 or 128', src: 0 }, { k: 'Rate', v: '10 or 80 samples/s', src: 1 }],
  sources: [{ label: 'Avia HX711 datasheet', url: 'https://e2e.ti.com/cfs-file/__key/communityserver-discussions-components-files/73/HX711.pdf' }, { label: 'Farnell HX711 module sheet', url: 'https://www.farnell.com/datasheets/4084191.pdf' }],
  trust: 'datasheet', trustNote: 'Ratings from Avia’s datasheet.', dims: [34, 21, 3], dimsNote: 'Illustrative size.', mA: { typ: 1.5, peak: 1.5 },
  pins: [
    gnd('F'), { id: 'DT', label: 'DT', row: 'F', kind: 'out', role: 'DT', vHigh: -1, required: true }, { id: 'SCK', label: 'SCK', row: 'F', kind: 'in', role: 'SCK', vMax: 5.5, vIH: 2, required: true },
    { id: 'VCC', label: 'VCC', row: 'F', kind: 'power_in', range: [2.6, 5.5], required: true },
    { id: 'E+', label: 'E+', row: 'B', kind: 'bridge', role: 'EPLUS', required: true }, { id: 'E-', label: 'E−', row: 'B', kind: 'bridge', role: 'EMINUS', required: true },
    { id: 'A-', label: 'A−', row: 'B', kind: 'bridge', role: 'SMINUS', required: true }, { id: 'A+', label: 'A+', row: 'B', kind: 'bridge', role: 'SPLUS', required: true },
  ],
};

const LOADCELL: PartDef = {
  id: 'load-cell', name: 'Load cell, 5 kg bar', mfr: 'Generic', mpn: 'Full-bridge bar type', category: 'Sensors', body: 'loadcell', color: '#b9c1c9',
  summary: 'Aluminium bar with four strain gauges in a full bridge.',
  definition: 'A force transducer whose strain gauges form a Wheatstone bridge.', working: 'Load bends the bar. Two gauges stretch and two compress, which unbalances the bridge by a few millivolts for each volt of excitation.',
  uses: ['Scales', 'Teaching strain measurement'], advantages: ['Temperature effects largely cancel'], limits: ['Overload bends it permanently', 'Wire colours vary by maker'],
  safety: 'Do not exceed the rated load, even briefly.', faults: [{ symptom: 'Reading never changes', check: 'Measure resistance between wires. The highest pair is usually E+ and E−.' }],
  exercise: 'Find the excitation pair with a multimeter before you wire anything.',
  specs: [{ k: 'Capacity', v: '5 kg (as modelled)' }, { k: 'Output', v: 'typically about 1 mV/V' }, { k: 'Wire colours', v: 'often red E+, black E−, white A−, green A+' }],
  sources: [], trust: 'unverified', trustNote: 'Generic part from general engineering knowledge. Use the calibration sheet that comes with yours.',
  dims: [80, 13, 13], dimsNote: 'Typical size.',
  pins: [{ id: 'E+', label: 'Red E+', row: 'F', kind: 'bridge', role: 'EPLUS', required: true }, { id: 'E-', label: 'Black E−', row: 'F', kind: 'bridge', role: 'EMINUS', required: true }, { id: 'A-', label: 'White A−', row: 'F', kind: 'bridge', role: 'SMINUS', required: true }, { id: 'A+', label: 'Green A+', row: 'F', kind: 'bridge', role: 'SPLUS', required: true }],
};

const POT: PartDef = {
  id: 'pot-10k', name: 'Potentiometer 10 kΩ', mfr: 'Generic', mpn: '10 kΩ linear', category: 'Sensors', body: 'pot', color: '#2a4d8f',
  summary: 'Adjustable voltage divider for testing analog inputs.', definition: 'A three-terminal resistor whose wiper position sets the division ratio.', working: 'With the ends on supply and ground, the wiper gives a voltage in proportion to its position.',
  uses: ['Set points', 'Simulating a 0 – 3.3 V sensor'], advantages: ['Simple'], limits: ['Wears out', 'Loads the source'], safety: 'Feed it from 3.3 V, not 5 V, when the wiper goes to an ESP32.',
  faults: [{ symptom: 'Reading jumps to maximum', check: 'One outer leg is probably disconnected.' }], exercise: 'Plot the ADC value against wiper position. Is it a straight line near the ends?',
  specs: [{ k: 'Resistance', v: '10 kΩ' }], sources: [], trust: 'unverified', trustNote: 'Generic passive part.', dims: [16, 16, 8], dimsNote: 'Typical size.',
  pins: [{ id: '1', label: 'End 1', row: 'F', kind: 'passive', required: true }, { id: 'W', label: 'Wiper', row: 'F', kind: 'passive', role: 'WIPER', required: true }, { id: '2', label: 'End 2', row: 'F', kind: 'passive', required: true }],
};

const BUTTON: PartDef = {
  id: 'button', name: 'Push button', mfr: 'Generic', mpn: '6 × 6 mm tactile', category: 'Sensors', body: 'button', color: '#2b2f36',
  summary: 'Momentary switch.', definition: 'A normally open contact that closes while pressed.', working: 'Wire it from a GPIO to ground and enable the internal pull-up. Pressed reads LOW.',
  uses: ['User input', 'Limit switch stand-in'], advantages: ['No extra parts with INPUT_PULLUP'], limits: ['Contacts bounce for a few milliseconds'], safety: 'Do not connect the other side to 5 V.',
  faults: [{ symptom: 'One press counts several times', check: 'Ignore changes for 20 to 50 ms after the first.' }], exercise: 'Count presses with and without debouncing.',
  specs: [{ k: 'Contact', v: 'normally open' }], sources: [], trust: 'unverified', trustNote: 'Generic part.', dims: [6, 6, 5], dimsNote: 'Typical size.',
  pins: [{ id: '1', label: '1', row: 'L', kind: 'passive', role: 'IN', required: true }, { id: '2', label: '2', row: 'R', kind: 'passive', required: true }],
};

const rs485 = (id: string, name: string, supply: [number, number], vMax: number, trust: Pick<PartDef, 'trustNote' | 'sources' | 'specs' | 'limits' | 'safety' | 'mfr' | 'exercise' | 'summary'>): PartDef => ({
  id, name, mpn: name.split(' ')[0]!, category: 'Communication', body: 'module', color: '#0f4a55', ...trust,
  definition: 'A half-duplex transceiver that converts logic-level serial to a balanced RS-485 pair.',
  working: 'DI is sent as a voltage difference between A and B, so noise picked up by both wires cancels. DE switches the driver on to send; RE̅ switches the receiver on when low. Tie them together and one GPIO controls direction.',
  uses: ['Modbus RTU meters', 'PLC links', 'Long cable runs'], advantages: ['Good noise immunity', 'Many devices on one pair'],
  faults: [{ symptom: 'No reply from the meter', check: 'Swap A and B first: makers label them differently. Then check slave ID and baud rate.' }, { symptom: 'First byte is lost', check: 'Raise DE a little before sending, and drop it only after flush().' }],
  trust: 'datasheet', dims: [44, 14, 3], dimsNote: 'Illustrative size.', mA: { typ: 1, peak: 60 },
  pins: [
    { id: 'RO', label: 'RO', row: 'F', kind: 'out', role: 'RO', vHigh: -1, required: true }, { id: 'RE', label: 'RE̅', row: 'F', kind: 'in', role: 'RE', vMax, vIH: 2, required: true },
    { id: 'DE', label: 'DE', row: 'F', kind: 'in', role: 'DE', vMax, vIH: 2, required: true }, { id: 'DI', label: 'DI', row: 'F', kind: 'in', role: 'DI', vMax, vIH: 2, required: true },
    { id: 'VCC', label: 'VCC', row: 'B', kind: 'power_in', range: supply, required: true }, { id: 'A', label: 'A', row: 'B', kind: 'bus', role: 'A', required: true }, { id: 'B', label: 'B', row: 'B', kind: 'bus', role: 'B', required: true }, gnd('B'),
  ],
});
const MAX3485 = rs485('max3485', 'MAX3485 RS-485 module (3.3 V)', [3.0, 3.6], 3.6, {
  mfr: 'Analog Devices (Maxim)', summary: 'RS-485 transceiver that suits 3.3 V controllers.', limits: ['3.3 V supply only', 'Half duplex'], safety: 'Add surge protection and consider isolation on long or outdoor runs.', exercise: 'Build the energy meter project and read voltage from the simulated meter.',
  specs: [{ k: 'Supply', v: '3.0 – 3.6 V', src: 0 }, { k: 'Input high level', v: '2.0 V', src: 0 }, { k: 'Speed', v: 'up to 10 Mbps', src: 1 }], trustNote: 'Ratings read in the maker’s datasheets.',
  sources: [{ label: 'Maxim MAX3485E datasheet', url: 'https://www-cce.cldnet.analog.com/media/cn/technical-documentation/data-sheets/2023.pdf' }, { label: 'Analog Devices MAX3485', url: 'https://www.analog.com/en/products/max3485.html' }],
});
const MAX485 = rs485('max485', 'MAX485 RS-485 module (5 V)', [4.75, 5.25], 5.5, {
  mfr: 'Analog Devices (Maxim) and clones', summary: 'The common 5 V RS-485 module. Needs care with an ESP32.', limits: ['5 V supply', 'RO drives up to 5 V, which is too high for an ESP32 GPIO', 'Half duplex'], safety: 'Put a divider on RO, or use the MAX3485 instead.', exercise: 'Replace the MAX3485 with this part in the energy meter project and read the findings.',
  specs: [{ k: 'Supply', v: '4.75 – 5.25 V', src: 0 }, { k: 'RO high level', v: '3.5 V minimum, up to VCC', src: 0 }], trustNote: 'Ratings read in a MAX485 datasheet.',
  sources: [{ label: 'MAX485 datasheet', url: 'https://akizukidenshi.com/goodsaffix/max485.pdf' }],
});

const METER: PartDef = {
  id: 'modbus-meter', name: 'Modbus energy meter (simulated)', mfr: 'Illustrative', mpn: 'Example register map', category: 'Communication', body: 'meter', color: '#d5dbe1',
  summary: 'A stand-in RS-485 slave with a simple register map.', definition: 'A teaching model of a DIN-rail energy meter. It is not a real product.', working: 'It answers Modbus RTU function 4 at slave ID 1, 9600 baud. Register 0 is voltage × 10, register 1 is current × 100, register 2 is power in watts.',
  uses: ['Learning Modbus requests and CRC'], advantages: ['Safe: no mains involved'], limits: ['Real meters use their own register maps, often 32-bit floats'],
  safety: 'A real meter connects to mains. Only a qualified electrician should wire that side.',
  faults: [{ symptom: 'Exception 02', check: 'The register address is not in the meter’s map. Check for off-by-one addressing.' }], exercise: 'Change the firmware to read only the power register.',
  specs: [{ k: 'Slave ID', v: '1 (example)' }, { k: 'Serial', v: '9600 baud, 8N1 (example)' }], sources: [], trust: 'unverified', trustNote: 'Invented example map, clearly not a product. Use your own meter’s manual for real work.',
  dims: [36, 60, 40], dimsNote: 'Illustrative size.', pins: [{ id: 'A', label: 'A', row: 'F', kind: 'bus', role: 'A', required: true }, { id: 'B', label: 'B', row: 'F', kind: 'bus', role: 'B', required: true }],
};

const RFM95: PartDef = {
  id: 'rfm95w', name: 'RFM95W LoRa radio', mfr: 'HopeRF', mpn: 'RFM95W-868S2', category: 'Communication', body: 'module', color: '#23303f',
  summary: 'Long-range LoRa radio on SPI for the 865 – 868 MHz band.', definition: 'A transceiver module built on the Semtech SX1276.', working: 'LoRa spreads each symbol over a chirp, so a receiver can recover signals well below the noise. Higher spreading factors reach further but take longer to send.',
  uses: ['Remote sensors', 'Farm and water monitoring'], advantages: ['Kilometres of range at low power'], limits: ['Very low data rate', 'Transmit limits apply in every country'],
  safety: 'Never transmit without an antenna: reflected power can damage the output stage.',
  faults: [{ symptom: '“Starting LoRa failed”', check: 'Check the 3.3 V supply, NSS and RST. Do not feed 5 V.' }], exercise: 'Use the airtime calculator to compare SF7 with SF12 for a 20-byte message.',
  specs: [{ k: 'Supply', v: '1.8 – 3.7 V', src: 0 }, { k: 'Transmit current', v: '120 mA at +20 dBm', src: 0 }, { k: 'Output', v: 'up to +20 dBm', src: 0 }, { k: 'Size', v: '16 × 16 × 1.8 mm', src: 1 }],
  sources: [{ label: 'RIT RFM95W parameters', url: 'https://rit-its.atlassian.net/wiki/spaces/ritlaunch/pages/59221268/RFM95W+Parameters' }, { label: 'RFM95W-868S2 data', url: 'https://www.datasheets.com/rf-solutions/rfm95w868s2' }],
  trust: 'datasheet', trustNote: 'Ratings from secondary copies of the datasheet. India’s 2021 rules for 865 – 868 MHz set power and duty-cycle limits by device class; check with WPC before you deploy.',
  dims: [16, 16, 2.5], dimsNote: 'From published data.', mA: { typ: 12, peak: 120 },
  pins: [
    { id: 'VCC', label: '3V3', row: 'F', kind: 'power_in', range: [1.8, 3.7], required: true }, gnd('F'),
    { id: 'SCK', label: 'SCK', row: 'F', kind: 'in', role: 'SCK', vMax: 3.7, vIH: 2, required: true }, { id: 'MISO', label: 'MISO', row: 'F', kind: 'out', role: 'MISO', vHigh: 3.3, required: true }, { id: 'MOSI', label: 'MOSI', row: 'F', kind: 'in', role: 'MOSI', vMax: 3.7, vIH: 2, required: true },
    { id: 'NSS', label: 'NSS', row: 'F', kind: 'in', role: 'CS', vMax: 3.7, vIH: 2, required: true }, { id: 'RST', label: 'RST', row: 'F', kind: 'in', role: 'RST', vMax: 3.7, vIH: 2, required: true }, { id: 'DIO0', label: 'DIO0', row: 'F', kind: 'out', role: 'DIO0', vHigh: 3.3, required: true },
    { id: 'ANT', label: 'ANT', row: 'B', kind: 'rf', required: true },
  ],
};
const ANT: PartDef = {
  id: 'antenna-865', name: '865 MHz whip antenna', mfr: 'Generic', mpn: '50 Ω, about 2 dBi', category: 'Antennas', body: 'antenna', color: '#15191f',
  summary: 'Omnidirectional antenna for IN865.', definition: 'A quarter- or half-wave radiator matched to 50 Ω.', working: 'It turns the module’s RF current into a radio wave. Its length is tied to wavelength, about 35 cm at 865 MHz.',
  uses: ['LoRa nodes'], advantages: ['Works in all horizontal directions'], limits: ['Performs poorly next to metal'], safety: 'Keep it clear of mains wiring and lightning exposure.',
  faults: [{ symptom: 'Range is only a few metres', check: 'Make sure it is an 865/868 MHz antenna, not 433 MHz or 2.4 GHz.' }], exercise: 'Compute the link budget for a 2 km path.',
  specs: [{ k: 'Impedance', v: '50 Ω' }, { k: 'Gain', v: 'about 2 dBi (typical)' }], sources: [], trust: 'unverified', trustNote: 'Generic antenna. Use the gain and VSWR from your part’s sheet.',
  dims: [8, 8, 95], dimsNote: 'Illustrative size.', pins: [{ id: 'RF', label: 'RF', row: 'F', kind: 'rf', required: true }],
};

const OLED: PartDef = {
  id: 'ssd1306', name: 'OLED display 128 × 64', mfr: 'Various (Solomon SSD1306)', mpn: '0.96 in I²C', category: 'Outputs', body: 'oled', color: '#0d1117',
  summary: 'Small bright display on I²C.', definition: 'A monochrome OLED driven by an SSD1306 controller.', working: 'The MCU draws into a 1 kB buffer, then display() sends it over I²C.', uses: ['Local readout', 'Menus'], advantages: ['No backlight', 'High contrast'], limits: ['Static images burn in over time'],
  safety: 'Some boards swap VCC and GND. Read the print before you connect power.', faults: [{ symptom: 'Blank screen', check: 'Did you call display() after drawing? Try address 0x3D.' }], exercise: 'Show temperature in large text and humidity below it.',
  specs: [{ k: 'Module supply', v: '3.3 – 5 V (typical module)' }, { k: 'I²C address', v: '0x3C (typical)' }], sources: [], trust: 'unverified', trustNote: 'Typical module values, not checked against a datasheet in this build.',
  dims: [27, 27, 3], dimsNote: 'Typical size.', mA: { typ: 15, peak: 30 }, i2c: 0x3c, pins: i2cPins([3.3, 5.5], 5.5),
};
const LED: PartDef = {
  id: 'led-red', name: 'LED, red 5 mm', mfr: 'Generic', mpn: '5 mm red', category: 'Outputs', body: 'led', color: '#ff4a3d',
  summary: 'Indicator LED. Always needs a series resistor.', definition: 'A diode that emits light when current flows from anode to cathode.', working: 'Its voltage stays near 2 V, so the series resistor sets the current: I = (supply − 2 V) ÷ R.', uses: ['Status lights'], advantages: ['Cheap and long lived'], limits: ['Damaged by excess current'],
  safety: 'Without a resistor, it can damage both the LED and the GPIO.', faults: [{ symptom: 'Does not light', check: 'Turn it round. The longer leg is the anode.' }], exercise: 'Calculate the resistor for 5 mA at 3.3 V, then compare it with the solver.',
  specs: [{ k: 'Forward voltage', v: 'about 1.8 – 2.2 V (typical)' }, { k: 'Continuous current', v: '20 mA (typical limit)' }], sources: [], trust: 'unverified', trustNote: 'Typical values for red 5 mm LEDs.', dims: [5, 5, 9], dimsNote: 'Typical size.',
  pins: [{ id: 'A', label: 'Anode +', row: 'L', kind: 'passive', role: 'ANODE', required: true }, { id: 'K', label: 'Cathode −', row: 'R', kind: 'passive', role: 'CATHODE', required: true }],
};
const RELAY: PartDef = {
  id: 'relay-1ch', name: 'Relay module, 1 channel', mfr: 'Generic', mpn: '5 V coil, opto input', category: 'Outputs', body: 'relay', color: '#1259a6',
  summary: 'Switches a separate circuit from a GPIO.', definition: 'An electromechanical switch with a driver transistor and optocoupler on the board.', working: 'Pulling IN low lights the optocoupler, which turns on the coil. The coil pulls the contact from NC to NO.', uses: ['Pumps', 'Lamps', 'Alarms'], advantages: ['The load is isolated from the logic'], limits: ['Slow and wears out', 'Many boards are active LOW'],
  safety: 'Practise with a low-voltage load. Mains on the contacts can kill: leave that to a qualified electrician.', faults: [{ symptom: 'Relay is on when it should be off', check: 'It is an active-LOW board. Write HIGH before setting pinMode.' }, { symptom: 'Never switches off from a 3.3 V pin', check: 'With a 5 V supply, 3.3 V may not fully turn the input off. Use a board with separate JD-VCC.' }], exercise: 'Add 5 °C of hysteresis so the relay does not chatter.',
  specs: [{ k: 'Coil supply', v: '5 V (typical)' }, { k: 'Coil current', v: 'about 70 – 80 mA (typical)' }, { k: 'Input', v: 'active LOW (as modelled)' }], sources: [], trust: 'unverified', trustNote: 'Typical module values. Boards differ in input polarity and current.', dims: [26, 50, 17], dimsNote: 'Typical size.', mA: { typ: 75, peak: 90 },
  pins: [{ id: 'VCC', label: 'VCC', row: 'F', kind: 'power_in', range: [4.5, 5.5], required: true }, gnd('F'), { id: 'IN', label: 'IN', row: 'F', kind: 'in', role: 'IN', vMax: 5.5, vIH: 2, required: true }],
};
const SERVO: PartDef = {
  id: 'sg90', name: 'SG90 micro servo', mfr: 'TowerPro and clones', mpn: 'SG90', category: 'Outputs', body: 'servo', color: '#2a6fd6',
  summary: 'Small position-controlled motor, 0 – 180°.', definition: 'A geared DC motor with a feedback potentiometer and controller.', working: 'A pulse of about 1 to 2 ms every 20 ms sets the angle. The controller drives the motor until the potentiometer matches.', uses: ['Robot joints', 'Valves and flaps'], advantages: ['One signal wire'], limits: ['Large current peaks when it starts or stalls'],
  safety: 'Do not power it from the 3V3 pin.', faults: [{ symptom: 'ESP32 resets when it moves', check: 'Give the servo its own 5 V supply and join the grounds.' }], exercise: 'Sweep it from the potentiometer.',
  specs: [{ k: 'Supply', v: '4.8 – 6 V (typical)' }, { k: 'Stall current', v: 'about 650 mA (typical)' }], sources: [], trust: 'unverified', trustNote: 'Typical values; clones vary widely.', dims: [23, 12, 23], dimsNote: 'Typical size.', mA: { typ: 150, peak: 650 },
  pins: [gnd('F'), { id: 'VCC', label: 'V+', row: 'F', kind: 'power_in', range: [4.5, 6], required: true }, { id: 'SIG', label: 'SIG', row: 'F', kind: 'in', role: 'PWM', vMax: 6, vIH: 2, required: true }],
};
const RESISTOR: PartDef = {
  id: 'resistor', name: 'Resistor', mfr: 'Generic', mpn: '1/4 W axial', category: 'Passives', body: 'resistor', color: '#d9bd8b',
  summary: 'Limits current and divides voltage.', definition: 'A part whose voltage is proportional to its current: V = I × R.', working: 'It turns electrical energy into heat. Power = I² × R must stay under its rating.', uses: ['LED current limiting', 'Voltage dividers', 'Pull-ups', 'RS-485 termination'], advantages: ['Cheap, no polarity'], limits: ['Tolerance is usually ±1 % or ±5 %'],
  safety: 'It gets hot near its power rating.', faults: [{ symptom: 'Divider voltage is wrong', check: 'Measure each resistor out of circuit. Colour bands are easy to misread.' }], exercise: 'Make a 5 V to 3.3 V divider from 1 kΩ and 2 kΩ.',
  specs: [{ k: 'Power rating', v: '0.25 W (as modelled)' }], sources: [], trust: 'unverified', trustNote: 'Generic passive part.', dims: [7, 2.5, 2.5], dimsNote: 'Typical size.',
  props: [{ key: 'ohms', label: 'Resistance', unit: 'Ω', options: [100, 120, 220, 330, 470, 1000, 2000, 2200, 4700, 10000, 22000, 47000, 100000], def: 220 }],
  pins: [{ id: '1', label: '1', row: 'L', kind: 'passive', required: true }, { id: '2', label: '2', row: 'R', kind: 'passive', required: true }],
};
const BUCK: PartDef = {
  id: 'lm2596', name: 'LM2596 buck converter', mfr: 'Texas Instruments (module: generic)', mpn: 'LM2596-ADJ module', category: 'Power', body: 'board', color: '#17416e',
  summary: 'Adjustable step-down converter, up to 40 V in.', definition: 'A 150 kHz switching regulator that lowers a DC voltage efficiently.', working: 'It switches the input on and off through an inductor. Feedback changes the on-time so the average equals the set voltage.', uses: ['12 V or 24 V to 5 V'], advantages: ['Far less heat than a linear regulator'], limits: ['Output must be below the input by about 1.5 V', 'Modules need a heatsink near full current'],
  safety: 'Set the output with a multimeter before you connect anything to it.', faults: [{ symptom: 'Output will not adjust', check: 'The input must be above the target. Turn the trimmer many times.' }], exercise: 'Set 5.0 V from a 12 V supply and check it with and without load.',
  specs: [{ k: 'Input', v: '4.5 – 40 V', src: 0 }, { k: 'Output', v: '1.2 – 37 V adjustable', src: 0 }, { k: 'Current', v: '3 A chip limit', src: 0 }],
  sources: [{ label: 'TI LM2596 product page', url: 'https://www.ti.com/product/LM2596' }], trust: 'mixed', trustNote: 'Chip limits from TI. The checker limits the module to 2 A, a cautious figure for boards without a heatsink.',
  dims: [21, 43, 14], dimsNote: 'Typical size.', regulator: { in: 'IN+', out: 'OUT+', gnd: 'IN-', vin: [4.5, 40], headroom: 1.5, maxA: 2 }, internal: [['IN-', 'OUT-']],
  props: [{ key: 'vout', label: 'Output set to', unit: 'V', min: 1.2, max: 24, def: 5 }],
  pins: [{ id: 'IN+', label: 'IN+', row: 'F', kind: 'power_in', range: [4.5, 40], required: true }, gnd('F', 'IN-', 'IN−'), { id: 'OUT+', label: 'OUT+', row: 'B', kind: 'power_out', required: true }, { ...gnd('B', 'OUT-', 'OUT−'), required: false }],
};
const supply = (id: string, name: string, v: number, maxA: number, o: Partial<PartDef>): PartDef => ({
  id, name, mfr: 'Generic', mpn: name, category: 'Power', body: 'psu', color: '#39424e', summary: `${v} V DC supply.`, definition: 'An isolated mains adapter that gives a fixed DC voltage.', working: 'It rectifies mains, switches it through a transformer and regulates the output.', uses: ['Bench and panel power'], advantages: ['Isolated from mains'], limits: ['Fixed output'],
  safety: 'Buy a certified unit. Do not open it: capacitors inside stay charged.', faults: [{ symptom: 'Voltage sags under load', check: 'The load needs more current than the label states.' }], exercise: 'Measure the output with no load and with your project running.', specs: [{ k: 'Output', v: `${v} V, ${maxA} A (as modelled)` }], sources: [], trust: 'unverified', trustNote: 'Generic supply. Use the label on yours.',
  dims: [34, 46, 17], dimsNote: 'Drawn smaller than a real supply to save space.', source: { vMin: v, vMax: v, maxA, plus: '+', minus: '-' }, pins: [{ id: '+', label: '+', row: 'F', kind: 'power_out', required: true }, { ...gnd('F', '-', '−') }], ...o,
});
const BATT = supply('liion-18650', 'Li-ion cell 18650', 3.7, 2, {
  body: 'battery', color: '#2f8f6b', summary: 'Rechargeable cell, 3.0 – 4.2 V.', definition: 'A cylindrical lithium-ion cell, 18 mm across and 65 mm long.', working: 'Lithium ions move between electrodes. The voltage falls from 4.2 V when full to about 3.0 V when empty.', uses: ['Portable sensors'], advantages: ['High energy density'], limits: ['Voltage changes as it discharges'],
  safety: 'Always use a protection circuit and a proper Li-ion charger. A short circuit can start a fire.', faults: [{ symptom: 'ESP32 fails when half empty', check: 'The DevKit’s regulator needs about 4.5 V on VIN. Use a boost converter.' }], exercise: 'Estimate run time from capacity and average current.',
  specs: [{ k: 'Voltage', v: '3.0 – 4.2 V' }], dims: [18, 65, 18], source: { vMin: 3.0, vMax: 4.2, maxA: 2, plus: '+', minus: '-' }, trustNote: 'Typical Li-ion values. Use your cell’s datasheet for current limits.',
});

export const PARTS: PartDef[] = [
  ESP32, LD2410, HCSR04, DHT22, BME280, MPU6050, INA219, HX711, LOADCELL, POT, BUTTON, MAX3485, MAX485, METER, RFM95, ANT,
  OLED, LED, RELAY, SERVO, RESISTOR, BUCK, supply('psu-5v', '5 V 3 A supply', 5, 3, {}), supply('psu-12v', '12 V 2 A supply', 12, 2, {}), supply('psu-24v', '24 V 2.5 A DIN supply', 24, 2.5, { color: '#5b6570' }), BATT,
];
export const PART: Record<string, PartDef> = Object.fromEntries(PARTS.map((p) => [p.id, p]));
export const pinOf = (partId: string, pin: string) => PART[partId]?.pins.find((p) => p.id === pin);
export const defaultProps = (partId: string) => Object.fromEntries((PART[partId]?.props ?? []).map((p) => [p.key, p.def]));

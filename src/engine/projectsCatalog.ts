import { DEFAULT_PUMP_CONFIG, generateWaterPumpIno, PUMP_WIRING_TABLE } from './deltav/waterPump';
import type { Lang } from './lessons';

export interface ProjectCategory {
  id: string;
  code: string;
  name: Record<Lang, string>;
}

export interface ProjectLessonCard {
  no: string;
  title: string;
  summary: string;
}

export interface ProjectEntry {
  id: string;
  category: string;
  title: Record<Lang, string>;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Professional';
  estimatedTime: string;
  featured?: boolean;
  objective: string;
  problem: string;
  applications: string[];
  components: Array<{ id: string; name: string; model: string; voltage: string; current: string; purpose: string }>;
  pinout: Array<{ esp32: string; component: string; note: string }>;
  wiringSteps: string[];
  code: string;
  specs: string[];
  workingPrinciple: string;
  troubleshooting: Array<{ symptom: string; cause: string; fix: string }>;
  datasheets: Array<{ name: string; ref: string }>;
  lessons: ProjectLessonCard[];
}

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  { id: 'cat-a', code: 'A', name: { en: 'ESP32 and Embedded Systems', te: 'ESP32 & ఎంబెడెడ్ సిస్టమ్స్', hi: 'ESP32 और एम्बेडेड सिस्टम' } },
  { id: 'cat-b', code: 'B', name: { en: 'IoT and Industrial IoT', te: 'IoT & ఇండస్ట్రియల్ IoT', hi: 'IoT और इंडस्ट्रियल IoT' } },
  { id: 'cat-c', code: 'C', name: { en: 'Sensors and Instrumentation', te: 'సెన్సార్లు & ఇన్స్ట్రుమెంటేషన్', hi: 'सेंसर और इंस्ट्रूमेंटेशन' } },
  { id: 'cat-d', code: 'D', name: { en: 'Water Management and Smart Water Meters', te: 'వాటర్ మేనేజ్‌మెంట్ & స్మార్ట్ మీటర్లు', hi: 'वाटर मैनेजमेंट और स्मार्ट मीटर' } },
  { id: 'cat-e', code: 'E', name: { en: 'Radar and Detection Projects', te: 'రాడార్ & డిటెక్షన్ ప్రాజెక్టులు', hi: 'रडार और डिटेक्शन प्रोजेक्ट्स' } },
  { id: 'cat-f', code: 'F', name: { en: 'Robotics', te: 'రోబోటిక్స్', hi: 'रोबोटिक्स' } },
  { id: 'cat-g', code: 'G', name: { en: 'Automotive and EV Engineering', te: 'ఆటోమోటివ్ & EV ఇంజనీరింగ్', hi: 'ऑटोमोटिव और EV इंजीनियरिंग' } },
  { id: 'cat-h', code: 'H', name: { en: 'Electrical Engineering & Industrial Automation', te: 'ఎలక్ట్రికల్ & ఇండస్ట్రియల్ ఆటోమేషన్', hi: 'इलेक्ट्रिकल और इंडस्ट्रियल ऑटोमेशन' } },
  { id: 'cat-i', code: 'I', name: { en: 'LoRaWAN and Communication Systems', te: 'LoRaWAN & కమ్యూనికేషన్ సిస్టమ్స్', hi: 'LoRaWAN और कम्युनिकेशन सिस्टम' } },
  { id: 'cat-j', code: 'J', name: { en: 'Railway, Bridge and Structural Monitoring', te: 'రైల్వే, బ్రిడ్జ్ & స్ట్రక్చరల్ మానిటరింగ్', hi: 'रेलवे, ब्रिज और स्ट्रक्चरल मॉनिटरिंग' } },
];

const STANDARD_LESSONS = (name: string): ProjectLessonCard[] => [
  { no: '01', title: 'Introduction', summary: `Overview, problem statement, and real-world scope of ${name}.` },
  { no: '02', title: 'Required Components', summary: `Identify verified hardware modules, power supply, and protection devices.` },
  { no: '03', title: 'Hardware Connections', summary: `Review GPIO pinout, voltage levels (3.3 V vs 5 V), and common GND.` },
  { no: '04', title: 'Wiring', summary: `Assemble colour-coded wiring and run continuity/short-circuit checks.` },
  { no: '05', title: 'Programming', summary: `Understand non-blocking Arduino/ESP32 firmware line by line.` },
  { no: '06', title: 'Simulation', summary: `Run the virtual 3D simulation and monitor live sensor telemetry.` },
  { no: '07', title: 'Testing', summary: `Execute functional, threshold, and fault-injection test cases.` },
  { no: '08', title: 'Troubleshooting', summary: `Diagnose open wires, sensor timeouts, and power brownouts.` },
  { no: '09', title: 'Real-World Applications', summary: `Review industrial safety, enclosure IP ratings, and deployment.` },
  { no: '10', title: 'Final Project', summary: `Verify full end-to-end operation and export documentation.` },
];

const WATER_PUMP_PROJECT: ProjectEntry = {
  id: 'esp32-water-pump',
  category: 'cat-a',
  featured: true,
  title: {
    en: 'ESP32 Automatic Water Pump Controller',
    te: 'ESP32 ఆటోమేటిక్ వాటర్ పంప్ కంట్రోలర్',
    hi: 'ESP32 ऑटोमैटिक वाटर पंप कंट्रोलर',
  },
  difficulty: 'Intermediate',
  estimatedTime: '3 hours',
  objective: 'Measure tank water level non-contact with a JSN-SR04T ultrasonic sensor, control a pump via relay with 25%–90% hysteresis, protect against sensor faults and max runtime, and monitor live over a Wi-Fi dashboard.',
  problem: 'Manual water tank pumping causes frequent dry-running or tank overflow, wasting water and electricity.',
  applications: ['Residential overhead tanks', 'Commercial building sumps', 'Agricultural irrigation reservoirs', 'Industrial process water tanks'],
  components: [
    { id: 'esp32', name: 'ESP32 DevKit V1', model: 'ESP-WROOM-32', voltage: '5 V USB / 3.3 V GPIO', current: '80–240 mA', purpose: 'Main Wi-Fi microcontroller & hysteresis controller' },
    { id: 'sensor', name: 'JSN-SR04T Ultrasonic Probe', model: 'JSN-SR04T-V3.0', voltage: '3.3–5 V (verify board)', current: '30 mA peak', purpose: 'Waterproof non-contact tank level measurement' },
    { id: 'relay', name: '1-Channel 5V Relay Module', model: 'SRD-05VDC-SL-C', voltage: '5 V coil', current: '~70 mA coil', purpose: 'Switches 12 V DC test pump via GPIO 27' },
    { id: 'pump', name: '12V DC Water Pump', model: '12V Brushless/DC', voltage: '12 V DC', current: '0.5–1.5 A', purpose: 'Safe low-voltage demonstration pump' },
    { id: 'psu', name: 'Regulated 12V / 5V Supply', model: '12V 2A + 5V Buck', voltage: '12 V / 5 V DC', current: '2 A', purpose: 'Powers pump, relay, and ESP32 safely' },
  ],
  pinout: PUMP_WIRING_TABLE,
  wiringSteps: [
    'Connect ESP32 GND, Sensor GND, Relay GND, and 12V Supply GND together.',
    'Wire ESP32 GPIO 18 to JSN-SR04T TRIG.',
    'Wire JSN-SR04T ECHO through a 1 kΩ + 2 kΩ voltage divider to ESP32 GPIO 19 (if 5 V ECHO).',
    'Wire ESP32 GPIO 27 to Relay IN (verify active-HIGH vs active-LOW polarity).',
    'Wire 12 V+ through Relay COM → NO to the 12 V DC pump (+), and pump (−) to 12 V GND.',
  ],
  code: generateWaterPumpIno(DEFAULT_PUMP_CONFIG),
  specs: [
    'EMPTY_CM = 150 cm (0%), FULL_CM = 30 cm (100%)',
    'Hysteresis: Pump ON <= 25%, Pump OFF >= 90%',
    'Echo Timeout: 30,000 µs (Distance = Echo_us / 58)',
    'Safety: Sensor timeout/disconnect forces Pump OFF; Max continuous runtime cutoff',
  ],
  workingPrinciple: 'ESP32 triggers a 10 µs pulse on GPIO 18 and times the returning echo on GPIO 19. Distance is mapped to 0–100% tank level. Hysteresis prevents relay chatter between 25% and 90%, while sensor timeouts, max runtime, and an independent high-high float switch enforce fail-safe shutoff.',
  troubleshooting: [
    { symptom: 'Pump stays OFF at 20% level', cause: 'Sensor timeout/disconnected or MANUAL_STOP active', fix: 'Check ECHO divider wiring, sensor power, and acknowledge fault.' },
    { symptom: 'Relay LED ON but pump does not spin', cause: 'Relay polarity inverted or 12 V supply missing', fix: 'Check COM–NO wiring and 12 V supply voltage.' },
    { symptom: 'Erratic distance readings', cause: 'Target inside 20–25 cm blind zone or water turbulence', fix: 'Mount probe >= 30 cm above max water level.' },
  ],
  datasheets: [
    { name: 'Espressif ESP32 Datasheet', ref: 'https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf' },
    { name: 'JSN-SR04T Waterproof Ultrasonic', ref: 'Check exact board revision (V2.0 vs V3.0) for 3.3V/5V tolerance' },
  ],
  lessons: STANDARD_LESSONS('ESP32 Automatic Water Pump Controller'),
};

const CATEGORY_PROJECTS: Array<[string, string[]]> = [
  ['cat-a', [
    'ESP32 Introduction and GPIO', 'ESP32 LED Control', 'ESP32 Wi-Fi Control', 'ESP32 Bluetooth Control',
    'ESP32 Web Server', 'ESP32 MQTT Communication', 'ESP32 Temperature Monitoring', 'ESP32 Humidity Monitoring',
    'ESP32 Ultrasonic Distance Measurement', 'ESP32 Smart Irrigation', 'ESP32 Smart Parking',
    'ESP32 RFID Access Control', 'ESP32 Keypad Door Lock', 'ESP32 Energy Monitoring', 'ESP32 Current and Voltage Monitoring',
    'ESP32 GPS Tracking', 'ESP32 Gas Detection', 'ESP32 Radar-Based Detection', 'ESP32 Industrial Monitoring',
  ]],
  ['cat-b', [
    'Industrial IoT Monitoring System', 'Smart Energy Meter', 'Smart Water Meter', 'Ultrasonic Water Level Monitoring',
    'Water Flow and Total Volume Meter', 'Industrial Temperature Monitoring', 'Industrial Pressure Monitoring',
    'Industrial Vibration Monitoring', 'Motor Health Monitoring', 'Predictive Maintenance', 'LoRaWAN Sensor Monitoring',
    'LoRaWAN Water Meter', 'LoRaWAN Energy Meter', 'RS485 Data Acquisition', 'Modbus RTU Monitoring',
    'MQTT Monitoring Dashboard', 'AWS IoT Monitoring', 'Raspberry Pi IoT Gateway', '4G Industrial Monitoring', 'Industrial Remote Monitoring System',
  ]],
  ['cat-c', [
    'Ultrasonic Sensor', 'Radar Sensor', 'PIR Sensor', 'IR Sensor', 'Temperature Sensor', 'Humidity Sensor',
    'Pressure Sensor', 'Flow Sensor', 'Water Level Sensor', 'Load Cell', 'Strain Gauge', 'Piezoelectric Vibration Sensor',
    'Industrial Accelerometer', 'Current Transformer', 'Voltage Sensor', 'Proximity Sensor', 'Inductive Sensor',
    'Capacitive Sensor', 'Optical Sensor', 'Gas Sensor', 'RTD Sensor', 'Thermocouple', '4–20 mA Transmitter', 'Hall Effect Sensor', 'Encoder',
  ]],
  ['cat-d', [
    'Digital Water Flow Meter', 'Smart Water Meter', 'Ultrasonic Water Meter', 'Water Level Monitoring',
    'Automatic Water Pump Controller', 'Solar Water Pump', 'Tank Overflow Prevention', 'Leakage Detection System',
    'Pipeline Flow Monitoring', 'Water Quality Monitoring', 'Remote Water Meter Reading', 'Industrial Water Consumption Monitoring',
    'LoRaWAN Water Meter', '4G Water Meter', 'IoT Water Management Dashboard',
  ]],
  ['cat-e', [
    'Radar-Based Object Detection', 'Human Presence Detection', 'Motion Detection', 'Distance Measurement',
    'Vehicle Detection', 'Smart Parking Detection', 'Industrial Safety Detection', 'Radar-Based Security System',
    'ESP32 Radar Integration', 'Raspberry Pi Radar Integration', 'Radar Sensor Data Visualization', 'Multi-Sensor Detection System',
  ]],
  ['cat-f', [
    'Arduino Robot', 'ESP32 Robot', 'Obstacle Avoidance Robot', 'Line Following Robot', 'Bluetooth Controlled Robot',
    'Wi-Fi Controlled Robot', 'Four-Wheel Robot', 'Robotic Arm', 'Pick and Place Robot', 'Industrial Robot Arm',
    'Mobile Robot', 'Autonomous Robot', 'LiDAR Robot', 'ROS 2 Robot', 'Computer Vision Robot',
    'Object Tracking Robot', 'SLAM Mobile Robot', 'AGV', 'AMR', 'Robotic Inspection System',
  ]],
  ['cat-g', [
    'Automotive Electrical System', 'Vehicle Battery Monitoring', 'EV Battery Management System', 'Battery Cell Monitoring',
    'EV Motor Control', 'BLDC Motor Control', 'Vehicle CAN Bus Communication', 'OBD-II Data Monitoring',
    'GPS Vehicle Tracking', '4G Vehicle Tracking', 'Vehicle Temperature Monitoring', 'Tyre Pressure Monitoring',
    'Parking Assistance', 'Reverse Obstacle Detection', 'Automotive Radar', 'EV Charging Station Monitoring',
    'Solar EV Charging', 'Vehicle Sensor Integration', 'Automotive IoT Dashboard', 'Fleet Monitoring System',
  ]],
  ['cat-h', [
    'Electrical Fundamentals', 'Single-Phase Electrical System', 'Three-Phase Electrical System', 'AC and DC Motors',
    'Motor Starter', 'DOL Starter', 'Star-Delta Starter', 'VFD Motor Control', 'Electrical Protection',
    'Relay Logic', 'PLC Motor Control', 'HMI Monitoring', 'SCADA System', 'Industrial Control Panel',
    'Energy Meter Monitoring', 'Power Factor Monitoring', 'Transformer Monitoring', 'Solar Power Monitoring',
    'Generator Monitoring', 'Industrial Automation',
  ]],
  ['cat-i', [
    'LoRaWAN Fundamentals', 'ESP32 LoRa Communication', 'RAK3172 Integration', 'RAK7268V2 Gateway',
    'ChirpStack v4', 'IN865 Configuration', 'Dragino RS485-LN', 'Modbus RTU over RS485', 'MQTT Communication',
    '4G LTE IoT Gateway', '5G IoT Communication', 'BLE Communication', 'CAN Bus', 'Raspberry Pi Gateway', 'AWS IoT Integration',
  ]],
  ['cat-j', [
    'Railway Bridge Monitoring', 'Strain Gauge Measurement', 'Bridge Vibration Monitoring', 'Train Movement Detection',
    'Load Measurement', 'Structural Health Monitoring', 'Wireless Sensor Networks', 'ESP32 Data Acquisition',
    'Raspberry Pi Monitoring', 'Cloud-Based Railway Monitoring',
  ]],
];

function makeProject(catId: string, name: string, idx: number): ProjectEntry {
  const id = `${catId}-p${idx + 1}`;
  return {
    id,
    category: catId,
    title: { en: name, te: name, hi: name },
    difficulty: idx < 5 ? 'Beginner' : idx < 12 ? 'Intermediate' : 'Advanced',
    estimatedTime: '2–3 hours',
    objective: `Design, wire, program, simulate, and troubleshoot ${name} using verified component specifications and safe low-voltage practices.`,
    problem: `Need a reliable, measurable, and maintainable engineering implementation for ${name}.`,
    applications: ['Industrial automation', 'Smart infrastructure', 'Field telemetry & diagnostics'],
    components: WATER_PUMP_PROJECT.components,
    pinout: WATER_PUMP_PROJECT.pinout,
    wiringSteps: [
      'Verify supply voltage (3.3 V / 5 V / 12 V / 24 V) and tie all low-voltage GNDs together.',
      `Connect sensor/bus lines for ${name} following datasheet pinouts.`,
      'Run continuity and short-circuit checks before energizing.',
    ],
    code: `// ${name} — Engineering Lab Starter Sketch\nvoid setup() {\n  Serial.begin(115200);\n  Serial.println("${name} initialized");\n}\nvoid loop() {\n  delay(1000);\n}`,
    specs: [`Educational simulation model for ${name}`, '3.3 V ESP32 logic / 12–24 V safe bench supply'],
    workingPrinciple: `${name} acquires physical or electrical measurements, processes them deterministically in firmware or control logic, and drives outputs/telemetry with fault protection.`,
    troubleshooting: [
      { symptom: 'No response on Serial/bus', cause: 'Missing common GND or wrong baud rate', fix: 'Check common GND and 115200 baud.' },
      { symptom: 'Unstable readings', cause: 'Floating input or noisy power rail', fix: 'Add pull-up/pull-down and decoupling capacitor.' },
    ],
    datasheets: WATER_PUMP_PROJECT.datasheets,
    lessons: STANDARD_LESSONS(name),
  };
}

export const PROJECT_LIBRARY: ProjectEntry[] = [
  WATER_PUMP_PROJECT,
  ...CATEGORY_PROJECTS.flatMap(([catId, names]) => names.map((name, i) => makeProject(catId, name, i))),
];

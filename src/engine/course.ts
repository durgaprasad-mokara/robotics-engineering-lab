import type { Lang } from './lessons';

export interface CourseSession {
  num: number;
  title: string;
  minutes: number;
  items: string[];
}

export interface CourseDay {
  day: number;
  week: 1 | 2 | 3 | 4;
  weekTitle: string;
  title: string;
  topics: string[];
  components?: string[];
  practical: string[];
  assignment: string;
  deliverables?: string[];
  partIds?: string[];
  projectId?: string;
}

export const COURSE_LANGS: { id: Lang; label: string; promptName: string }[] = [
  { id: 'en', label: 'English', promptName: 'English' },
  { id: 'te', label: 'తెలుగు', promptName: 'Telugu (తెలుగు)' },
  { id: 'hi', label: 'हिन्दी', promptName: 'Hindi (हिन्दी)' },
];

export const DAILY_SCHEDULE: CourseSession[] = [
  {
    num: 1,
    title: 'Theory and Fundamentals',
    minutes: 45,
    items: ['Topic introduction', 'Basic definition', 'Working principle', 'Technical terminology', 'Types', 'Important specifications', 'Real-world examples'],
  },
  {
    num: 2,
    title: 'Component Identification and 3D Learning',
    minutes: 30,
    items: ['Actual component photographs', 'Component identification', '3D models', 'Internal structure', 'Pinout', 'Terminal identification', 'Datasheet reading'],
  },
  {
    num: 3,
    title: 'Practical Laboratory',
    minutes: 60,
    items: ['Equipment setup', 'Wiring', 'Power connections', 'Configuration', 'Programming', 'Testing', 'Simulation'],
  },
  {
    num: 4,
    title: 'Assessment and Project Work',
    minutes: 45,
    items: ['Practical assignment', 'Real-time engineering scenario', 'Technical interview questions', 'Quiz', 'Troubleshooting', 'Daily progress evaluation'],
  },
];

export const SAFETY_RULES: string[] = [
  'Start with safe extra-low-voltage experiments.',
  'Explain electrical hazards before practical work.',
  'Do not experiment directly with live mains electricity.',
  'Never bypass protection devices.',
  'Check voltage and current compatibility.',
  'Follow manufacturer datasheets.',
  'Include appropriate isolation, fusing and grounding requirements.',
  'Require qualified supervision for hazardous industrial work.',
  'Treat simulations as educational models, not safety certification.',
];

const W1 = 'WEEK 1 – ELECTRICAL AND ELECTRONICS FUNDAMENTALS';
const W2 = 'WEEK 2 – EMBEDDED SYSTEMS AND COMMUNICATION';
const W3 = 'WEEK 3 – INDUSTRIAL IoT, RADAR, ANTENNAS AND GATEWAYS';
const W4 = 'WEEK 4 – INDUSTRIAL AUTOMATION, SOLAR, ROBOTICS AND PROJECT IMPLEMENTATION';

export const COURSE_DAYS: CourseDay[] = [
  {
    day: 1, week: 1, weekTitle: W1, title: 'Electrical Engineering Fundamentals',
    topics: ['What is electricity?', 'Voltage', 'Current', 'Resistance', 'Power', 'Energy', 'AC and DC', 'Conductors and insulators', 'Electrical units', "Ohm's Law", 'Electrical symbols', 'Basic electrical measurements'],
    practical: ['Identify a power supply', 'Identify multimeter terminals', 'Measure safe low-voltage DC', 'Calculate voltage, current and resistance', 'Understand a basic LED circuit'],
    assignment: 'Calculate the current through a 220-ohm resistor connected to a 5V supply, assuming a 2V LED forward drop.',
    partIds: ['resistor', 'led-red', 'psu-5v'], projectId: 'blink',
  },
  {
    day: 2, week: 1, weekTitle: W1, title: 'Electrical Components and Protection',
    topics: ['Resistors', 'Capacitors', 'Inductors', 'Diodes', 'LEDs', 'Fuses', 'MCB', 'MCCB', 'RCCB', 'Relays', 'Contactors', 'Circuit breakers', 'Earthing', 'Electrical protection'],
    practical: ['Identify each component', 'Study ratings and markings', 'Create a basic low-voltage protection circuit', 'Understand a relay switching circuit'],
    assignment: 'Explain the difference between MCB, MCCB and RCCB.',
    partIds: ['resistor', 'led-red', 'relay-1ch'], projectId: 'tank',
  },
  {
    day: 3, week: 1, weekTitle: W1, title: 'Electronics Fundamentals',
    topics: ['Semiconductor basics', 'PN junction', 'Diodes', 'Zener diodes', 'Transistors', 'MOSFETs', 'IGBTs', 'Rectifiers', 'Voltage regulators', 'Operational amplifiers', 'Integrated circuits'],
    practical: ['LED control', 'Transistor switching', 'Voltage regulation', 'Read basic circuit diagrams'],
    assignment: 'Design a low-voltage LED switching circuit.',
    partIds: ['resistor', 'led-red'],
  },
  {
    day: 4, week: 1, weekTitle: W1, title: 'Power Supply and Power Electronics',
    topics: ['AC to DC conversion', 'Rectification', 'Filtering', 'Regulation', 'SMPS', 'Linear power supplies', 'Buck converter', 'Boost converter', 'Buck-boost converter', 'DC-DC converters', 'Battery systems'],
    practical: ['Identify converter modules', 'Understand input and output ratings', 'Measure safe low-voltage outputs', 'Understand power distribution'],
    assignment: 'Explain how a buck converter changes voltage from 12V to 5V.',
    partIds: ['lm2596', 'psu-5v', 'liion-18650'],
  },
  {
    day: 5, week: 1, weekTitle: W1, title: 'Electrical Measuring Instruments',
    topics: ['Digital multimeter', 'Clamp meter', 'Oscilloscope', 'LCR meter', 'Megger', 'Power meter', 'Energy meter', 'Voltage measurement', 'Current measurement', 'Continuity testing', 'Resistance measurement', 'Calibration fundamentals'],
    practical: ['Use virtual measuring instruments', 'Measure voltage and resistance', 'Interpret readings', 'Understand instrument safety'],
    assignment: 'Prepare an electrical measurement report.',
    partIds: ['ina219', 'modbus-meter'],
  },
  {
    day: 6, week: 1, weekTitle: W1, title: 'Motors and Industrial Electrical Equipment',
    topics: ['DC motors', 'AC motors', 'Single-phase motors', 'Three-phase motors', 'Induction motors', 'Synchronous motors', 'BLDC motors', 'Servo motors', 'Stepper motors', 'Motor starters', 'Contactors', 'Overload relays', 'VFDs'],
    practical: ['Identify motor nameplates', 'Study motor ratings', 'Understand motor control diagrams', 'Explore a virtual motor control panel'],
    assignment: 'Explain how a VFD controls motor speed.',
    partIds: ['sg90', 'relay-1ch'], projectId: 'servo',
  },
  {
    day: 7, week: 1, weekTitle: W1, title: 'Week 1 Assessment and Mini Project',
    topics: ['Electrical fundamentals revision', 'Electronics revision', 'Protection revision', 'Power supplies revision', 'Measuring instruments revision', 'Motors revision'],
    practical: ['Build Low-Voltage DC Power Supply and LED Control System', 'Conduct weekly examination'],
    assignment: 'Complete Low-Voltage DC Power Supply and LED Control System mini project.',
    deliverables: ['Circuit diagram', 'Component list', 'Wiring', 'Calculations', 'Testing report', 'Project documentation'],
    projectId: 'blink',
  },
  {
    day: 8, week: 2, weekTitle: W2, title: 'Microcontroller Fundamentals',
    topics: ['What is a microcontroller?', 'What is a microprocessor?', 'CPU', 'Memory', 'GPIO', 'Analog input', 'Digital input', 'Digital output', 'ADC', 'DAC', 'PWM', 'Clock frequency', 'Firmware'],
    components: ['ESP32', 'ESP8266', 'Arduino Uno', 'Arduino Mega', 'Raspberry Pi Pico', 'STM32'],
    practical: ['Identify microcontroller boards and understand their pinouts'],
    assignment: 'Compare ESP32 and Arduino Uno specifications and GPIO capabilities.',
    partIds: ['esp32-devkit-v1'],
  },
  {
    day: 9, week: 2, weekTitle: W2, title: 'ESP32 Complete Practical',
    topics: ['ESP32 architecture', 'ESP32 DevKit V1', 'ESP32-S3', 'ESP32-C3', 'GPIO pins', 'ADC', 'PWM', 'UART', 'I2C', 'SPI', 'Wi-Fi', 'Bluetooth', 'Power requirements', 'USB programming'],
    practical: ['Install Arduino IDE', 'Connect ESP32', 'Configure board', 'Upload Blink program', 'Read GPIO input', 'Control an LED'],
    assignment: 'Build an ESP32 LED control system.',
    partIds: ['esp32-devkit-v1', 'led-red', 'button'], projectId: 'blink',
  },
  {
    day: 10, week: 2, weekTitle: W2, title: 'Embedded Programming',
    topics: ['C and C++ fundamentals', 'Variables', 'Data types', 'Functions', 'Conditions', 'Loops', 'Arrays', 'DigitalRead', 'DigitalWrite', 'AnalogRead', 'PWM', 'Serial communication', 'Debugging'],
    practical: ['Write and upload ESP32 programs'],
    assignment: 'Develop a multi-LED control program.',
    partIds: ['esp32-devkit-v1', 'led-red'], projectId: 'blink',
  },
  {
    day: 11, week: 2, weekTitle: W2, title: 'UART, TTL, RS232 and RS485',
    topics: ['Serial communication', 'UART', 'TTL logic levels', 'RS232', 'RS485', 'Half duplex', 'Full duplex', 'Differential signaling', 'A and B lines', 'Termination resistors', 'Biasing', 'Baud rate', 'Data bits', 'Parity', 'Stop bits', 'CRC'],
    practical: ['Identify RS485 converters', 'Connect ESP32 with an RS485 module', 'Understand UART-to-RS485 conversion', 'Configure serial parameters'],
    assignment: 'Prepare a complete RS485 wiring diagram.',
    partIds: ['max3485', 'esp32-devkit-v1'], projectId: 'modbus',
  },
  {
    day: 12, week: 2, weekTitle: W2, title: 'Modbus RTU and Modbus TCP',
    topics: ['What is Modbus?', 'Master and slave terminology', 'Client and server terminology', 'Slave ID', 'Device address', 'Function codes', 'Holding registers', 'Input registers', 'Coil', 'Discrete input', 'Register mapping', 'Modbus RTU', 'Modbus TCP', 'CRC'],
    practical: ['Configure a Modbus device', 'Read registers using a Modbus master', 'Understand energy meter communication', 'Interpret register values'],
    assignment: 'Create an ESP32 and Modbus energy meter communication example.',
    partIds: ['modbus-meter', 'max3485'], projectId: 'modbus',
  },
  {
    day: 13, week: 2, weekTitle: W2, title: 'Sensors and Instrumentation',
    topics: ['What is a sensor?', 'Sensor versus transducer', 'Analog sensors', 'Digital sensors', 'Active and passive sensors', 'Temperature sensors', 'Pressure sensors', 'Humidity sensors', 'Flow sensors', 'Level sensors', 'Proximity sensors', 'Ultrasonic sensors', 'Vibration sensors', 'Current sensors', 'Voltage sensors', '4–20mA', '0–10V'],
    practical: ['Identify sensor types', 'Read datasheets', 'Understand wiring', 'Interpret analog and digital outputs'],
    assignment: 'Prepare a sensor selection comparison table.',
    partIds: ['bme280', 'hc-sr04', 'ina219'], projectId: 'climate',
  },
  {
    day: 14, week: 2, weekTitle: W2, title: 'Week 2 Assessment and Mini Project',
    topics: ['ESP32', 'Temperature sensor', 'Proximity sensor', 'LED indicator', 'Power supply', 'Firmware', 'Serial monitoring', 'Optional RS485 integration'],
    practical: ['Build ESP32-Based Sensor Monitoring System', 'Conduct technical examination'],
    assignment: 'Complete ESP32-Based Sensor Monitoring System mini project.',
    deliverables: ['Hardware diagram', 'Pinout', 'Firmware', 'Testing', 'Documentation'],
    projectId: 'climate',
  },
  {
    day: 15, week: 3, weekTitle: W3, title: 'Radar Sensor Engineering',
    topics: ['What is radar?', 'Radar working principle', 'Electromagnetic waves', 'FMCW radar', 'Doppler radar', 'mmWave radar', 'Microwave radar', 'Motion detection', 'Presence detection', 'Distance measurement', 'Range', 'Accuracy', 'Field of view', 'Detection zones'],
    practical: ['Identify different radar modules', 'Inspect physical models', 'Study radar interfaces', 'Connect a supported radar sensor to ESP32', 'Read detection output'],
    assignment: 'Compare three different radar sensors.',
    partIds: ['hlk-ld2410c', 'esp32-devkit-v1'], projectId: 'radar',
  },
  {
    day: 16, week: 3, weekTitle: W3, title: 'Advanced Sensors and Strain Gauge',
    topics: ['Strain gauge', 'Load cell', 'Wheatstone bridge', 'Quarter bridge', 'Half bridge', 'Full bridge', 'Instrumentation amplifier', 'HX711', 'ADC', 'Sensitivity', 'Gauge factor', 'Calibration', 'Vibration sensors', 'Accelerometers', 'Gyroscopes'],
    practical: ['Study strain gauge construction', 'Understand load measurement', 'Explore Wheatstone bridge simulation', 'Connect a supported load cell interface'],
    assignment: 'Build Basic Load Measurement System.',
    partIds: ['hx711', 'load-cell', 'mpu6050'], projectId: 'strain',
  },
  {
    day: 17, week: 3, weekTitle: W3, title: 'Antenna Engineering',
    topics: ['What is an antenna?', 'RF fundamentals', 'Frequency', 'Wavelength', 'Gain', 'Polarization', 'Radiation pattern', 'Impedance', 'VSWR', 'SMA', 'RP-SMA', 'U.FL', 'IPEX'],
    components: ['Rubber duck', 'Dipole', 'Monopole', 'Whip', 'Yagi', 'Patch', 'PCB', 'Ceramic', 'Helical', 'Omni-directional', 'Directional', '4G antenna', '5G antenna', 'LoRaWAN antenna', 'GPS antenna'],
    practical: ['Identify antennas', 'Compare antenna specifications', 'Select an antenna for a particular project', 'Understand antenna installation'],
    assignment: 'Choose an antenna for an industrial LoRaWAN monitoring project.',
    partIds: ['antenna-865'],
  },
  {
    day: 18, week: 3, weekTitle: W3, title: 'LoRaWAN and Wireless Communication',
    topics: ['LoRa', 'LoRaWAN', 'Gateway', 'End device', 'Network server', 'Application server', 'Frequency bands', 'IN865', 'EU868', 'US915', 'Spreading factor', 'Bandwidth', 'Coding rate', 'ADR', 'OTAA', 'ABP', 'MQTT integration'],
    practical: ['Understand a LoRaWAN architecture', 'Explore ChirpStack', 'Configure a simulated device', 'Understand telemetry transmission'],
    assignment: 'Draw a complete LoRaWAN architecture.',
    partIds: ['rfm95w', 'antenna-865'], projectId: 'lora',
  },
  {
    day: 19, week: 3, weekTitle: W3, title: 'Industrial Gateways and Modems',
    topics: ['What is a gateway?', 'Why is a gateway required?', 'Protocol conversion', 'Edge computing', 'RS485 gateway', 'Modbus gateway', 'LoRaWAN gateway', '4G gateway', '5G gateway', 'Ethernet gateway', 'Cellular modem', 'SIM configuration', 'APN', 'Network connectivity', 'Antenna installation'],
    components: ['RAKwireless', 'Dragino', 'Milesight', 'Moxa', 'Advantech', 'Teltonika', 'Siemens'],
    practical: ['Identify gateways', 'Study installation requirements', 'Configure network architecture', 'Explore gateway monitoring'],
    assignment: 'Prepare a gateway installation checklist.',
  },
  {
    day: 20, week: 3, weekTitle: W3, title: 'MQTT, Cloud and Industrial IoT',
    topics: ['Internet of Things', 'MQTT', 'Broker', 'Publisher', 'Subscriber', 'Topics', 'QoS', 'Retained messages', 'Node-RED', 'API', 'JSON', 'Database', 'Cloud', 'AWS IoT Core', 'Device monitoring', 'Telemetry'],
    practical: ['Create a simulated MQTT publisher', 'Subscribe to sensor data', 'Display readings', 'Build a basic monitoring dashboard'],
    assignment: 'Create a complete IoT data-flow diagram.',
  },
  {
    day: 21, week: 3, weekTitle: W3, title: 'Week 3 Assessment and Industrial Mini Project',
    topics: ['ESP32 + Sensor + LoRaWAN / MQTT Monitoring Architecture'],
    practical: ['Build ESP32 + Sensor + LoRaWAN / MQTT Monitoring Architecture', 'Conduct weekly assessment'],
    assignment: 'Complete Week 3 Industrial Mini Project.',
    deliverables: ['Architecture', 'Hardware list', 'Sensor connections', 'Communication', 'Data flow', 'Dashboard', 'Testing report'],
    projectId: 'lora',
  },
  {
    day: 22, week: 4, weekTitle: W4, title: 'PLC and Industrial Automation',
    topics: ['What is PLC?', 'PLC architecture', 'CPU', 'Digital inputs', 'Digital outputs', 'Analog inputs', 'Analog outputs', 'Ladder logic', 'Timers', 'Counters', 'Relays', 'Contactors', 'Interlocks', 'Industrial control panels'],
    practical: ['Explore a PLC simulator', 'Create basic ladder logic', 'Simulate a motor start/stop sequence'],
    assignment: 'Build a motor control ladder logic example.',
  },
  {
    day: 23, week: 4, weekTitle: W4, title: 'SCADA and HMI',
    topics: ['What is SCADA?', 'What is HMI?', 'PLC communication', 'Industrial monitoring', 'Alarms', 'Trends', 'Historical data', 'Data acquisition', 'Modbus integration', 'Industrial dashboards'],
    practical: ['Design a basic HMI screen', 'Display sensor values', 'Create alarms', 'Build a virtual industrial monitoring dashboard'],
    assignment: 'Create an HMI for an industrial motor.',
  },
  {
    day: 24, week: 4, weekTitle: W4, title: 'Solar Energy and Power Systems',
    topics: ['Solar energy fundamentals', 'Solar photovoltaic panels', 'Solar cells', 'Solar panel ratings', 'Voc', 'Isc', 'Vmp', 'Imp', 'MPPT', 'PWM controllers', 'Solar inverters', 'Hybrid inverters', 'Batteries', 'BMS', 'Energy meters', 'Solar monitoring'],
    practical: ['Study solar system architecture', 'Calculate basic solar power requirements', 'Explore virtual PV configurations', 'Monitor solar energy parameters'],
    assignment: 'Design a basic solar monitoring system.',
    partIds: ['liion-18650', 'ina219'],
  },
  {
    day: 25, week: 4, weekTitle: W4, title: 'Robotics and Motor Control',
    topics: ['What is robotics?', 'Robot architecture', 'Robot controller', 'DC motor', 'Servo motor', 'Stepper motor', 'BLDC motor', 'Motor driver', 'Encoder', 'Actuator', 'Robotic arm', 'Sensors', 'ROS and ROS2 introduction'],
    practical: ['Control a virtual motor', 'Study motor drivers', 'Build a basic robotic movement simulation'],
    assignment: 'Create an ESP32-based robotic motor-control design.',
    partIds: ['sg90', 'pot-10k'], projectId: 'servo',
  },
  {
    day: 26, week: 4, weekTitle: W4, title: 'Mechanical and Industrial Monitoring',
    topics: ['Industrial vibration', 'Vibration measurement', 'Acceleration', 'Velocity', 'Displacement', 'RMS', 'Frequency spectrum', 'Machine condition monitoring', 'Predictive maintenance', 'Strain measurement', 'Structural health monitoring', 'Railway bridge monitoring'],
    practical: ['Understand vibration sensor installation', 'Study motor mounting positions', 'Explore vibration data', 'Understand load and strain measurements'],
    assignment: 'Prepare an industrial motor monitoring design.',
    partIds: ['mpu6050', 'hx711', 'load-cell'], projectId: 'vibration',
  },
  {
    day: 27, week: 4, weekTitle: W4, title: 'Hardware Testing and Quality Control',
    topics: ['Hardware quality control', 'Visual inspection', 'PCB inspection', 'Soldering inspection', 'Continuity testing', 'Voltage testing', 'Functional testing', 'Communication testing', 'Firmware testing', 'Calibration', 'Test reports', 'Failure analysis', 'Root cause analysis', 'FMEA', 'Preventive maintenance'],
    practical: ['Create a hardware inspection checklist', 'Test a virtual PCB', 'Record measurements', 'Prepare a quality test report'],
    assignment: 'Create a complete ESP32 and RS485 hardware test report.',
  },
  {
    day: 28, week: 4, weekTitle: W4, title: 'Complete Industrial IoT Integration',
    topics: ['System architecture', 'Hardware selection', 'Power design', 'Sensor integration', 'Communication protocols', 'Gateway selection', 'Firmware', 'MQTT', 'Cloud', 'Database', 'Dashboard', 'Security', 'Testing', 'Deployment'],
    practical: ['Integrate ESP32, Radar sensor, RS485 module, Buck converter, Antenna, MQTT, and Monitoring dashboard'],
    assignment: 'Complete the architecture and integration documentation.',
    partIds: ['esp32-devkit-v1', 'hlk-ld2410c', 'max3485', 'lm2596', 'antenna-865'], projectId: 'radar',
  },
  {
    day: 29, week: 4, weekTitle: W4, title: 'Final Industrial Project Development',
    topics: ['Industrial Smart Monitoring and Automation System (ESP32, Radar, Industrial Sensor, RS485/Modbus, Power, Gateway/Network, MQTT, Dashboard, Firmware, Testing)'],
    practical: ['Build and test the complete Industrial Smart Monitoring and Automation System'],
    assignment: 'Complete all 11 project deliverables.',
    deliverables: ['Problem statement', 'Architecture diagram', 'Bill of materials', 'Circuit diagram', 'Wiring', '3D model', 'Firmware', 'Communication configuration', 'Dashboard', 'Testing report', 'Troubleshooting document'],
    projectId: 'radar',
  },
  {
    day: 30, week: 4, weekTitle: W4, title: 'Final Examination and Engineering Project Presentation',
    topics: ['Complete technical examination', 'Electrical fundamentals assessment', 'Component identification test', 'Wiring assessment', 'Communication protocol test', 'Programming assessment', 'Troubleshooting exercise', 'Final project demonstration', 'Technical documentation', 'Project presentation'],
    practical: ['Complete final examination and present final project'],
    assignment: 'Prepare final report with topics completed, skills demonstrated, assessment scores, and next 60-day advanced learning roadmap.',
  },
];

export function buildTrainerPrompt(day: CourseDay, lang: Lang, completedTopics: string[]): string {
  const langName = COURSE_LANGS.find((l) => l.id === lang)?.promptName ?? 'English';
  const pending = day.topics.filter((t) => !completedTopics.includes(t));
  return `You are an AI Engineering Trainer. Always respond entirely in the user's currently selected language: English, Telugu, or Hindi. Do not default to Telugu. Do not mix languages unless the user explicitly requests it. Maintain technical accuracy and preserve standard technical terms such as ESP32, GPIO, voltage, current, resistor, buck converter, and LM2596 where appropriate.

CURRENTLY SELECTED LANGUAGE: ${langName}

CURRENT LESSON:
DAY ${day.day} – ${day.title} (${day.weekTitle})
Topics: ${day.topics.join(', ')}
Pending topics: ${pending.length ? pending.join(', ') : 'All topics checked — review or run assessment'}
${day.components ? `Components: ${day.components.join(', ')}\n` : ''}Practical: ${day.practical.join('; ')}
Assignment: ${day.assignment}

TEACHING RULES (STRICT):
1. Respond ENTIRELY in ${langName}. Never switch to another language unless asked.
2. Teach ONE topic at a time. Do NOT dump all topics at once.
3. For components, cover: what it is, why used, how it works, types, specs, wiring, programming, testing, common errors, industrial uses.
4. After each topic:
   - Give one practical example.
   - Ask whether the learner understood.
   - Ask one short knowledge question.
   - Wait for the learner's response before moving to the next topic.
5. Safety: always start with safe extra-low-voltage experiments, explain electrical hazards before practical work, never instruct live mains experiments, and treat simulations as educational models only.
6. Do not fabricate video links or datasheet numbers.`;
}

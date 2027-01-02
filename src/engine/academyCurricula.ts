import type { LearningLevel } from './coursesAZ';
import { HUB_ROBOTICS_PROJECTS, type HubRoboticsProject } from './roboticsHub';

export interface AcademyLevelSpec {
  id: string;
  levelNumber: number;
  title: string;
  topics: string[];
  linkedVideoIds: string[];
  isProjectLibrary?: boolean;
  note?: string;
}

export interface ElectronicsProjectSpec {
  id: string;
  number: number;
  title: string;
  difficulty: LearningLevel;
  overview: string;
  objectives: string[];
  components: Array<{ name: string; model: string; qty: number; datasheetNote: string }>;
  wiring: Array<{ from: string; to: string; signal: string }>;
  pinConfig: string[];
  code: string;
  codeExplanation: string;
  testingProcedure: string[];
  expectedResults: string;
  troubleshooting: string[];
  safety: string;
  improvements: string[];
}

export const ELECTRONICS_ACADEMY_LEVELS: AcademyLevelSpec[] = [
  {
    id: 'elec-l01',
    levelNumber: 1,
    title: 'Electronics Fundamentals',
    topics: [
      'Introduction to Electronics', 'What is Electricity?', 'Voltage', 'Current', 'Resistance',
      'Electrical Power', 'Electrical Energy', "Ohm's Law", 'Conductors and Insulators',
      'AC and DC', 'Frequency', 'Electrical Grounding', 'Series Circuits', 'Parallel Circuits',
      "Kirchhoff's Laws", 'Basic Circuit Analysis',
    ],
    linkedVideoIds: ['seed-elec-01', 'seed-elec-02'],
  },
  {
    id: 'elec-l02',
    levelNumber: 2,
    title: 'Electronic Components',
    topics: [
      'Resistors', 'Capacitors', 'Inductors', 'Transformers', 'Diodes', 'LEDs', 'Zener Diodes',
      'Rectifier Diodes', 'Transistors', 'BJT', 'MOSFET', 'JFET', 'Relays', 'Switches',
      'Fuses', 'Connectors', 'Potentiometers', 'Crystals and Oscillators',
    ],
    linkedVideoIds: ['seed-elec-02', 'seed-elec-04'],
  },
  {
    id: 'elec-l03',
    levelNumber: 3,
    title: 'Semiconductor Electronics',
    topics: [
      'Semiconductor Fundamentals', 'Intrinsic and Extrinsic Semiconductors', 'PN Junction',
      'Forward and Reverse Bias', 'Diode Characteristics', 'BJT Operation', 'Transistor Configurations',
      'MOSFET Operation', 'JFET Characteristics', 'Switching Applications', 'Amplification',
      'Semiconductor Applications',
    ],
    linkedVideoIds: ['seed-elec-01', 'seed-elec-04'],
  },
  {
    id: 'elec-l04',
    levelNumber: 4,
    title: 'Analog Electronics',
    topics: [
      'Analog Signals', 'Operational Amplifiers', 'Inverting Amplifiers', 'Non-Inverting Amplifiers',
      'Comparators', 'Filters', 'Active and Passive Filters', 'Oscillators', 'Voltage Regulators',
      'Signal Conditioning', 'Amplifier Circuits',
    ],
    linkedVideoIds: ['seed-elec-01', 'seed-elec-05'],
  },
  {
    id: 'elec-l05',
    levelNumber: 5,
    title: 'Digital Electronics',
    topics: [
      'Binary Number System', 'Decimal and Hexadecimal', 'Logic Gates', 'Boolean Algebra',
      'Karnaugh Maps', 'Combinational Circuits', 'Multiplexers', 'Demultiplexers', 'Encoders',
      'Decoders', 'Flip-Flops', 'Registers', 'Counters', 'ADC', 'DAC', 'Digital Logic Design',
    ],
    linkedVideoIds: ['seed-elec-03'],
  },
  {
    id: 'elec-l06',
    levelNumber: 6,
    title: 'Power Electronics',
    topics: [
      'Power Electronics Fundamentals', 'Rectifiers', 'Half-Wave Rectifier', 'Full-Wave Rectifier',
      'Bridge Rectifier', 'DC-DC Converters', 'Buck Converter', 'Boost Converter',
      'Buck-Boost Converter', 'Inverters', 'PWM', 'SMPS', 'Battery Charging',
      'Power Semiconductor Devices', 'Motor Drives',
    ],
    linkedVideoIds: ['seed-elec-02', 'seed-elec-05'],
  },
  {
    id: 'elec-l07',
    levelNumber: 7,
    title: 'Microcontrollers and Development Boards',
    topics: [
      'Microcontroller Fundamentals', 'Microprocessor vs Microcontroller', 'Arduino', 'ESP32',
      'STM32', 'Raspberry Pi', 'GPIO', 'Digital Input and Output', 'Analog Input', 'PWM',
      'Interrupts', 'Timers', 'ADC', 'DAC', 'Memory', 'Peripheral Interfacing',
    ],
    linkedVideoIds: ['seed-esp32-07', 'seed-esp32-06', 'seed-esp32-09'],
  },
  {
    id: 'elec-l08',
    levelNumber: 8,
    title: 'Embedded Systems',
    topics: [
      'Embedded Systems Fundamentals', 'Embedded C', 'C Programming', 'Python for Hardware',
      'Firmware Development', 'Hardware and Software Integration', 'Real-Time Operating Systems',
      'FreeRTOS', 'Embedded Debugging', 'Bootloaders', 'Watchdog Timers', 'Low-Power Embedded Systems',
    ],
    linkedVideoIds: ['seed-esp32-07', 'seed-esp32-06'],
  },
  {
    id: 'elec-l09',
    levelNumber: 9,
    title: 'Communication Protocols',
    topics: [
      'UART', 'USART', 'I2C', 'SPI', 'RS232', 'RS485', 'CAN Bus', 'Modbus RTU',
      'Modbus TCP', 'Ethernet', 'Wi-Fi', 'Bluetooth', 'MQTT', 'HTTP', 'TCP/IP',
    ],
    linkedVideoIds: ['seed-iot-14', 'seed-iot-12'],
  },
  {
    id: 'elec-l10',
    levelNumber: 10,
    title: 'Sensors and Instrumentation',
    topics: [
      'Sensor Fundamentals', 'Temperature Sensors', 'Pressure Sensors', 'Humidity Sensors',
      'Proximity Sensors', 'IR Sensors', 'Ultrasonic Sensors', 'Radar Sensors', 'LiDAR Sensors',
      'Vibration Sensors', 'Current Sensors', 'Voltage Sensors', 'Flow Sensors', 'Level Sensors',
      'Accelerometers', 'Gyroscopes', 'Signal Conditioning', 'Sensor Calibration',
    ],
    linkedVideoIds: ['seed-esp32-08'],
  },
  {
    id: 'elec-l11',
    levelNumber: 11,
    title: 'PCB Design and Manufacturing',
    topics: [
      'PCB Fundamentals', 'Electronic Schematics', 'Circuit Design', 'PCB Layout', 'PCB Routing',
      'Single-Layer PCB', 'Double-Layer PCB', 'Multilayer PCB', 'KiCad', 'EasyEDA',
      'Gerber Files', 'PCB Manufacturing', 'Soldering', 'PCB Testing', 'PCB Troubleshooting',
    ],
    linkedVideoIds: [],
  },
  {
    id: 'elec-l12',
    levelNumber: 12,
    title: 'IoT Electronics',
    topics: [
      'IoT Fundamentals', 'IoT Architecture', 'ESP32 IoT Development', 'Arduino IoT',
      'Wi-Fi Communication', 'Bluetooth Communication', 'MQTT Protocol', 'HTTP Communication',
      'MQTT Brokers', 'Node-RED', 'Cloud Integration', 'Database Integration',
      'Remote Monitoring', 'Industrial IoT', 'LoRa and LoRaWAN', 'IoT Security',
    ],
    linkedVideoIds: ['seed-iot-11', 'seed-iot-13', 'seed-esp32-10'],
  },
  {
    id: 'elec-l13',
    levelNumber: 13,
    title: 'Industrial Electronics and Automation',
    topics: [
      'Industrial Electronics Fundamentals', 'PLC Fundamentals', 'PLC Programming',
      'Digital and Analog I/O', 'HMI', 'SCADA', 'Industrial Sensors', 'Industrial Controllers',
      'VFD', 'Motor Control', 'Industrial Communication', 'Modbus', 'Industrial Ethernet',
      'Energy Monitoring', 'Industrial IoT Architecture', 'Industrial Troubleshooting',
    ],
    linkedVideoIds: ['seed-iot-14', 'seed-iot-15'],
  },
  {
    id: 'elec-l14',
    levelNumber: 14,
    title: 'Testing and Measurement',
    topics: [
      'Digital Multimeter', 'Analog Multimeter', 'Oscilloscope', 'Logic Analyzer',
      'Function Generator', 'Power Supply Testing', 'Continuity Testing', 'Component Testing',
      'PCB Testing', 'Circuit Troubleshooting', 'Electrical Safety', 'Electronic Measurement Techniques',
    ],
    linkedVideoIds: [],
  },
  {
    id: 'elec-l15',
    levelNumber: 15,
    title: 'Advanced Electronics',
    topics: [
      'FPGA Fundamentals', 'Verilog Basics', 'VHDL Fundamentals', 'Digital Signal Processing',
      'Advanced Embedded Systems', 'Wireless Electronics', 'Power Management ICs',
      'Battery Management Systems', 'Advanced PCB Design', 'Hardware Security',
      'Edge Computing', 'AI at the Edge',
    ],
    linkedVideoIds: ['seed-esp32-06'],
  },
  {
    id: 'elec-l16',
    levelNumber: 16,
    title: 'Electronics Practical Projects (22 Builds)',
    topics: [
      'LED Blinking Circuit', 'Traffic Light Controller', 'Automatic Street Light',
      'Temperature Monitoring System', 'Digital Voltmeter', 'Digital Ammeter',
      'Battery Monitoring System', 'Automatic Water Level Controller', 'Arduino Sensor Monitoring',
      'ESP32 Wi-Fi Monitoring', 'Bluetooth-Controlled Device', 'MQTT IoT Monitoring',
      'Smart Home Automation', 'Solar Charge Controller', 'DC Motor Speed Controller',
      'Energy Meter Monitoring', 'RS485 Modbus Monitoring', 'Industrial Vibration Monitoring',
      'LoRaWAN Sensor Monitoring', 'Industrial IoT Gateway', 'Custom PCB Development',
      'Embedded Monitoring System',
    ],
    linkedVideoIds: ['seed-esp32-07', 'seed-esp32-10'],
    isProjectLibrary: true,
  },
];

const mkElecProj = (
  number: number,
  title: string,
  difficulty: LearningLevel,
  part: string,
  pins: string[],
  code: string,
): ElectronicsProjectSpec => ({
  id: `elec-proj-${String(number).padStart(2, '0')}`,
  number,
  title,
  difficulty,
  overview: `Hands-on ${title} design covering schematic capture, BOM selection, wiring, firmware, and bench verification.`,
  objectives: [
    `Wire and verify ${part} safely on a breadboard or PCB`,
    `Read/control signals on ${pins.join(', ')}`,
    'Validate expected electrical readings with multimeter / Serial Monitor',
  ],
  components: [
    { name: 'Controller / Logic', model: 'ESP32 DevKit V1 / Arduino Uno', qty: 1, datasheetNote: '3.3 V / 5 V GPIO' },
    { name: 'Primary Stage', model: part, qty: 1, datasheetNote: 'Verify Vmax & Imax before powering' },
    { name: 'Protection', model: '220 Ω–10 kΩ Resistors & Decoupling Caps', qty: 2, datasheetNote: 'Current limiting & filtering' },
  ],
  wiring: [
    { from: 'Supply VCC (3.3V/5V)', to: `${part} VCC`, signal: 'Regulated DC Rail' },
    { from: 'Common GND', to: `${part} GND`, signal: '0 V Reference' },
    { from: pins[0] ?? 'GPIO 26', to: `${part} SIG`, signal: 'Signal / Control' },
  ],
  pinConfig: pins,
  code,
  codeExplanation: `Configures ${pins.join(', ')} and executes deterministic sampling/control for ${title}.`,
  testingProcedure: [
    'Verify continuity and absence of VCC-to-GND shorts before applying power.',
    'Measure rail voltage with a digital multimeter.',
    'Observe live output in Serial Monitor at 115200 baud.',
  ],
  expectedResults: `${title} operates stably with expected voltage/serial telemetry and zero overheating.`,
  troubleshooting: [
    'Check common ground between sensor/module and controller.',
    'Confirm logic level compatibility (3.3 V ESP32 vs 5 V peripherals).',
  ],
  safety: 'Keep bench experiments <=24 V DC unless using isolated industrial instrumentation.',
  improvements: ['Export schematic to KiCad/EasyEDA for custom 2-layer PCB', 'Add MQTT or Modbus telemetry'],
});

export const ELECTRONICS_PRACTICAL_PROJECTS: ElectronicsProjectSpec[] = [
  mkElecProj(1, 'LED Blinking Circuit', 'Beginner', '5mm Red LED + 220 Ω Resistor', ['GPIO 26 (LED)', 'GND'], `void setup(){ pinMode(26, OUTPUT); }\nvoid loop(){ digitalWrite(26, HIGH); delay(500); digitalWrite(26, LOW); delay(500); }`),
  mkElecProj(2, 'Traffic Light Controller', 'Beginner', 'Red/Yellow/Green LEDs + 220 Ω', ['GPIO 25 (R)', 'GPIO 26 (Y)', 'GPIO 27 (G)'], `// R -> G -> Y state machine with deterministic timings`),
  mkElecProj(3, 'Automatic Street Light', 'Beginner', 'LDR + 10 kΩ Divider + Relay/LED', ['GPIO 34 (ADC LDR)', 'GPIO 26 (Lamp)'], `int ldr = analogRead(34); digitalWrite(26, ldr < 1200 ? HIGH : LOW);`),
  mkElecProj(4, 'Temperature Monitoring System', 'Beginner', 'DHT22 / DS18B20 / PT100', ['GPIO 4 (DATA)'], `float t = dht.readTemperature(); Serial.println(t);`),
  mkElecProj(5, 'Digital Voltmeter', 'Intermediate', 'Precision Voltage Divider (R1/R2)', ['GPIO 34 (ADC)'], `float v = (analogRead(34) / 4095.0) * 3.3 * ((R1 + R2) / R2);`),
  mkElecProj(6, 'Digital Ammeter', 'Intermediate', 'ACS712 / INA219 Current Sensor', ['GPIO 21 (SDA)', 'GPIO 22 (SCL)'], `float amps = ina219.getCurrent_mA() / 1000.0;`),
  mkElecProj(7, 'Battery Monitoring System', 'Intermediate', 'Voltage Divider + NTC Thermistor', ['GPIO 34 (Vbat)', 'GPIO 35 (Temp)'], `// Monitor Li-Ion cell voltage (3.0V-4.2V) & over-temp threshold`),
  mkElecProj(8, 'Automatic Water Level Controller', 'Intermediate', 'HC-SR04 Ultrasonic + Relay Pump', ['GPIO 5 (TRIG)', 'GPIO 18 (ECHO)', 'GPIO 26 (Relay)'], `if (levelPct < 20) digitalWrite(26, HIGH); else if (levelPct > 85) digitalWrite(26, LOW);`),
  mkElecProj(9, 'Arduino Sensor Monitoring', 'Beginner', 'Arduino Uno + Analog/Digital Sensors', ['A0 (Sensor)', 'D13 (Status)'], `int raw = analogRead(A0); Serial.println(raw);`),
  mkElecProj(10, 'ESP32 Wi-Fi Monitoring', 'Intermediate', 'ESP32 DevKit V1 + Web Server', ['Wi-Fi STA', 'GPIO 4 (Sensor)'], `server.on("/telemetry", [](){ server.send(200, "application/json", json); });`),
  mkElecProj(11, 'Bluetooth-Controlled Device', 'Intermediate', 'ESP32 BLE GATT + Relay Module', ['BLE Characteristic', 'GPIO 26 (Load)'], `if (rxVal == "ON") digitalWrite(26, HIGH);`),
  mkElecProj(12, 'MQTT IoT Monitoring', 'Intermediate', 'ESP32 + PubSubClient + Broker', ['Wi-Fi', 'MQTT 1883/8883'], `mqtt.publish("lab/node1/telemetry", payload);`),
  mkElecProj(13, 'Smart Home Automation', 'Intermediate', 'ESP32 + 4-Ch Opto-Isolated Relay', ['GPIO 25/26/27/14'], `// Toggle 4 isolated relay channels via MQTT/Web UI`),
  mkElecProj(14, 'Solar Charge Controller', 'Advanced', 'Buck MOSFET Stage + Current/Voltage Sense', ['GPIO 25 (PWM)', 'GPIO 34/35 (V/I)'], `// Perturb & Observe MPPT duty-cycle control`),
  mkElecProj(15, 'DC Motor Speed Controller', 'Intermediate', 'MOSFET / L298N PWM Driver', ['GPIO 25 (PWM 20kHz)', 'GPIO 34 (Pot)'], `ledcWrite(0, map(analogRead(34), 0, 4095, 0, 255));`),
  mkElecProj(16, 'Energy Meter Monitoring', 'Advanced', 'PZEM-004T / ElMeasure LG+ 5310', ['UART / RS485'], `// Poll V, I, W, PF, Hz, kWh over Modbus`),
  mkElecProj(17, 'RS485 Modbus Monitoring', 'Advanced', 'MAX485 Transceiver + ModbusRTU', ['GPIO 16 (RX)', 'GPIO 17 (TX)', 'GPIO 4 (DE/RE)'], `// Read Holding Registers FC 03 with CRC-16/MODBUS validation`),
  mkElecProj(18, 'Industrial Vibration Monitoring', 'Advanced', 'MPU6050 / ADXL345 Accelerometer', ['GPIO 21 (SDA)', 'GPIO 22 (SCL)'], `// Compute RMS acceleration & FFT peak alert`),
  mkElecProj(19, 'LoRaWAN Sensor Monitoring', 'Advanced', 'SX1276 / RAK3172 LoRaWAN Node', ['SPI / UART', 'OTAA Keys'], `// Transmit compact CayenneLPP payload to LoRaWAN gateway`),
  mkElecProj(20, 'Industrial IoT Gateway', 'Professional', 'ESP32/RPi + RS485 + Ethernet/Wi-Fi MQTT', ['RS485 Bus', 'MQTT/TLS'], `// Bridge Modbus RTU slaves to cloud MQTT topics`),
  mkElecProj(21, 'Custom PCB Development', 'Professional', 'KiCad 2-Layer ESP32 Carrier PCB', ['USB-C', '3.3V LDO', 'Headers'], `// Schematic -> DRC -> Routing -> Gerber export -> Assembly test`),
  mkElecProj(22, 'Embedded Monitoring System', 'Professional', 'FreeRTOS Multi-Task Node + Watchdog', ['Task_Sense', 'Task_Comms', 'WDT'], `// Deterministic RTOS queues with hardware watchdog recovery`),
];

export const ROBOTICS_ACADEMY_LEVELS: AcademyLevelSpec[] = [
  {
    id: 'rob-l01',
    levelNumber: 1,
    title: 'Robotics Fundamentals',
    topics: [
      'Introduction to Robotics', 'History of Robotics', 'Robotics Applications', 'Types of Robots',
      'Robot Anatomy', 'Robot Base', 'Links and Joints', 'Degrees of Freedom', 'Workspace',
      'End Effectors', 'Sensors and Actuators', 'Robot Controllers', 'Robot Power Systems', 'Robot Safety',
    ],
    linkedVideoIds: ['rh-beg-nptel-intro', 'rh-feat-nptel-iitm', 'rh-feat-nptel-iitkgp'],
  },
  {
    id: 'rob-l02',
    levelNumber: 2,
    title: 'Mechanical Robotics',
    topics: [
      'Mechanical Engineering for Robotics', 'Robot Frames', 'Mechanical Joints', 'Bearings',
      'Gears', 'Belts and Pulleys', 'Shafts', 'Couplings', 'Gearboxes', 'Robot Chassis',
      'Structural Design', 'Mechanical CAD', '3D Printing', 'Mechanical Assembly',
    ],
    linkedVideoIds: [],
  },
  {
    id: 'rob-l03',
    levelNumber: 3,
    title: 'Robotics Electronics',
    topics: [
      'DC Motors', 'Servo Motors', 'Stepper Motors', 'BLDC Motors', 'Motor Drivers',
      'H-Bridge', 'Motor Controllers', 'Encoders', 'PWM', 'Battery Systems',
      'Power Distribution', 'Voltage Regulation', 'Robot Wiring', 'Electronic Protection',
    ],
    linkedVideoIds: ['rh-elec-espressif', 'rh-elec-arduino', 'rh-elec-disc'],
  },
  {
    id: 'rob-l04',
    levelNumber: 4,
    title: 'Robotics Sensors',
    topics: [
      'IR Sensors', 'Ultrasonic Sensors', 'LiDAR', 'Radar Sensors', 'IMU', 'Accelerometers',
      'Gyroscopes', 'Magnetic Encoders', 'Rotary Encoders', 'Limit Switches', 'Touch Sensors',
      'Force Sensors', 'Torque Sensors', 'Cameras', 'Depth Cameras', 'Sensor Fusion',
    ],
    linkedVideoIds: ['rh-elec-disc'],
  },
  {
    id: 'rob-l05',
    levelNumber: 5,
    title: 'Microcontrollers and Hardware',
    topics: [
      'Arduino', 'ESP32', 'STM32', 'Raspberry Pi', 'GPIO', 'PWM', 'Interrupts', 'Timers',
      'ADC', 'UART', 'I2C', 'SPI', 'CAN', 'Motor Driver Integration', 'Sensor Interfacing',
    ],
    linkedVideoIds: ['rh-elec-espressif', 'rh-elec-arduino'],
  },
  {
    id: 'rob-l06',
    levelNumber: 6,
    title: 'Robotics Programming',
    topics: [
      'C Programming', 'C++ Programming', 'Python Programming', 'Embedded C', 'Arduino IDE',
      'ESP-IDF', 'GPIO Programming', 'Motor Control Programming', 'Sensor Programming',
      'Encoder Feedback', 'Robot Motion Algorithms', 'Serial Communication', 'Debugging',
      'Hardware-Software Integration',
    ],
    linkedVideoIds: ['rh-prog-cpp', 'rh-prog-py'],
  },
  {
    id: 'rob-l07',
    levelNumber: 7,
    title: 'Mobile Robotics',
    topics: [
      'Mobile Robot Fundamentals', 'Differential Drive', 'Two-Wheel Robots', 'Four-Wheel Robots',
      'Omni-Directional Robots', 'Mecanum Wheels', 'Wheel Encoders', 'Odometry', 'Motion Control',
      'Obstacle Avoidance', 'Line Following', 'Robot Navigation', 'Autonomous Movement',
    ],
    linkedVideoIds: ['rh-feat-amr-mastery'],
  },
  {
    id: 'rob-l08',
    levelNumber: 8,
    title: 'Robotic Arms',
    topics: [
      'Robotic Arm Fundamentals', 'Types of Robotic Arms', 'Joint Design', 'Servo-Based Robotic Arms',
      'Grippers', 'End Effectors', 'Pick-and-Place Systems', 'Robot Arm Calibration',
      'Forward Kinematics', 'Inverse Kinematics', 'Motion Planning', 'Robotic Arm Programming',
    ],
    linkedVideoIds: ['rh-feat-nptel-iitm', 'rh-ind-iitb'],
  },
  {
    id: 'rob-l09',
    levelNumber: 9,
    title: 'Robotics Mathematics and Kinematics',
    topics: [
      'Mathematics for Robotics', 'Linear Algebra', 'Vectors and Matrices', 'Coordinate Systems',
      'Rotation and Translation', 'Homogeneous Transformations', 'Forward Kinematics',
      'Inverse Kinematics', 'Denavit-Hartenberg Parameters', 'Jacobian', 'Workspace Analysis',
      'Robot Dynamics', 'Trajectory Planning', 'Motion Control', 'Singularities',
    ],
    linkedVideoIds: ['rh-kin-nptel', 'rh-feat-nptel-iitm'],
  },
  {
    id: 'rob-l10',
    levelNumber: 10,
    title: 'Robot Control Systems',
    topics: [
      'Control Systems Fundamentals', 'Open-Loop Control', 'Closed-Loop Control', 'Feedback Systems',
      'PID Control', 'Position Control', 'Velocity Control', 'Torque Control', 'Motor Control',
      'Trajectory Tracking', 'Stability', 'Advanced Motion Control',
    ],
    linkedVideoIds: ['rh-kin-nptel', 'rh-feat-nptel-iitkgp'],
  },
  {
    id: 'rob-l11',
    levelNumber: 11,
    title: 'Computer Vision',
    topics: [
      'Computer Vision Fundamentals', 'OpenCV', 'Image Processing', 'Image Filtering',
      'Object Detection', 'Object Tracking', 'Feature Detection', 'Camera Calibration',
      'Depth Estimation', 'Visual Navigation', 'AI-Based Vision', 'Real-Time Vision Systems',
    ],
    linkedVideoIds: ['rh-feat-nptel-iitkgp'],
  },
  {
    id: 'rob-l12',
    levelNumber: 12,
    title: 'ROS 2',
    topics: [
      'Linux and Ubuntu', 'ROS Fundamentals', 'ROS 2 Architecture', 'ROS 2 Installation',
      'Nodes', 'Topics', 'Publishers and Subscribers', 'Services', 'Actions', 'Messages',
      'Packages', 'Launch Files', 'Parameters', 'TF2', 'URDF', 'Xacro', 'RViz', 'Gazebo',
      'ros2_control', 'MoveIt 2',
    ],
    linkedVideoIds: ['rh-ros2-playlist', 'rh-feat-amr-mastery', 'rh-ros2-mechamind', 'rh-ros2-construct'],
  },
  {
    id: 'rob-l13',
    levelNumber: 13,
    title: 'Simulation and Autonomous Robotics',
    topics: [
      'Robotics Simulation Fundamentals', 'Gazebo Simulation', 'RViz Visualization', 'Robot Models',
      'URDF and Xacro', 'Robot Sensor Simulation', 'Differential Drive Simulation', 'SLAM',
      'Mapping', 'Localization', 'AMCL', 'Navigation2', 'Path Planning', 'Obstacle Avoidance',
      'Autonomous Mobile Robots', 'Simulation-to-Real Integration',
    ],
    linkedVideoIds: ['rh-feat-amr-mastery', 'rh-ros2-playlist'],
  },
  {
    id: 'rob-l14',
    levelNumber: 14,
    title: 'Industrial Robotics',
    topics: [
      'Industrial Robotics Fundamentals', 'Industrial Robot Types', 'Cartesian Robots',
      'SCARA Robots', 'Delta Robots', 'Articulated Robots', 'Collaborative Robots',
      'ABB Robotics', 'FANUC Robotics', 'KUKA Robotics', 'Yaskawa Robotics', 'Industrial Grippers',
      'Robot Calibration', 'Industrial Robot Programming', 'Pick-and-Place Automation',
      'Machine Tending', 'Material Handling', 'Robot Safety', 'Industrial Commissioning',
    ],
    linkedVideoIds: ['rh-ind-iitb', 'rh-ind-disc'],
  },
  {
    id: 'rob-l15',
    levelNumber: 15,
    title: 'AI and Advanced Robotics',
    topics: [
      'Artificial Intelligence for Robotics', 'Machine Learning', 'Deep Learning', 'Neural Networks',
      'Reinforcement Learning', 'AI-Based Robot Control', 'Autonomous Decision Making',
      'Vision-Language Models', 'Vision-Language-Action Models', 'Embodied AI',
      'Robot Foundation Models', 'AI-Powered Manipulation', 'Tactile Sensing',
      'Dexterous Robotic Hands', 'Humanoid Robotics', 'Swarm Robotics', 'Soft Robotics',
      'Drone Robotics', 'Medical Robotics', 'Agricultural Robotics', 'Space Robotics', 'Digital Twins',
    ],
    linkedVideoIds: ['rh-ai-disc'],
    note: 'Clearly distinguishes established commercial systems (cobots, AMRs, surgical systems) from experimental research (VLA models, general-purpose foundation policies, soft/swarm prototypes).',
  },
  {
    id: 'rob-l16',
    levelNumber: 16,
    title: 'Robotics Practical Projects (20 Builds)',
    topics: [
      'LED Robot Indicator', 'Line Following Robot', 'Obstacle Avoidance Robot',
      'Bluetooth-Controlled Robot', 'Wi-Fi-Controlled Robot', 'Two-Wheel Robot', 'Four-Wheel Robot',
      'Encoder-Based Robot', 'Servo Robotic Arm', 'Pick-and-Place Robot', 'Voice-Controlled Robot',
      'Camera-Based Object Detection Robot', 'LiDAR-Based Mobile Robot', 'Autonomous Mobile Robot',
      'ROS 2 Robot Simulation', 'SLAM Navigation Robot', 'Industrial Robotic Arm Simulation',
      'AI Object Recognition Robot', 'IoT-Connected Robot', 'Advanced Autonomous Robotics Project',
    ],
    linkedVideoIds: ['rh-proj-arduino', 'rh-feat-amr-mastery', 'rh-ros2-playlist'],
    isProjectLibrary: true,
  },
];

const EXTRA_ROBOTICS_PROJECTS: HubRoboticsProject[] = [
  {
    ...HUB_ROBOTICS_PROJECTS[0]!,
    id: 'rob-hub-p16',
    number: 16,
    title: 'LED Robot Indicator',
    level: 'Beginner',
    objective: 'Build a multi-state robot status indicator (Idle, Moving, Obstacle, Fault) using addressable or RGB LEDs.',
    pinConfig: ['GPIO 25 (Status Red)', 'GPIO 26 (Status Green)', 'GPIO 27 (Status Blue)'],
    code: `// Robot Status Indicator\nvoid setRobotState(int s){ digitalWrite(25, s==3); digitalWrite(26, s==1); digitalWrite(27, s==0); }`,
  },
  {
    ...HUB_ROBOTICS_PROJECTS[14]!,
    id: 'rob-hub-p17',
    number: 17,
    title: 'ROS 2 Robot Simulation (URDF + Gazebo)',
    level: 'Advanced',
    objective: 'Model a differential-drive robot in URDF/Xacro and spawn it in Gazebo with /cmd_vel and /scan.',
    pinConfig: ['URDF/Xacro', 'Gazebo DiffDrive Plugin', 'RViz2 TF2'],
    code: `ros2 launch my_robot_sim gazebo.launch.py`,
  },
  {
    ...HUB_ROBOTICS_PROJECTS[12]!,
    id: 'rob-hub-p18',
    number: 18,
    title: 'SLAM Navigation Robot (Nav2)',
    level: 'Advanced',
    objective: 'Build a 2D occupancy grid map using slam_toolbox and navigate autonomously with Nav2.',
    pinConfig: ['/scan (LiDAR)', '/odom (Encoders)', 'slam_toolbox + Nav2'],
    code: `ros2 launch slam_toolbox online_async_launch.py`,
  },
  {
    ...HUB_ROBOTICS_PROJECTS[6]!,
    id: 'rob-hub-p19',
    number: 19,
    title: 'Industrial Robotic Arm Simulation (MoveIt 2)',
    level: 'Professional',
    objective: 'Plan collision-free 6-DOF manipulator trajectories in MoveIt 2 and RViz.',
    pinConfig: ['MoveIt 2', 'ros2_control', 'JointTrajectoryController'],
    code: `ros2 launch moveit2_arm_config demo.launch.py`,
  },
  {
    ...HUB_ROBOTICS_PROJECTS[10]!,
    id: 'rob-hub-p20',
    number: 20,
    title: 'Advanced Autonomous AI Robotics Project',
    level: 'Professional',
    objective: 'Integrate vision-based object recognition, LiDAR SLAM, and autonomous task execution in ROS 2.',
    pinConfig: ['Camera + OpenCV/YOLO', 'LiDAR /scan', 'Nav2 Action Client'],
    code: `// Action client dispatching autonomous pick/inspect goals from vision detections`,
  },
];

export const ROBOTICS_PRACTICAL_PROJECTS: HubRoboticsProject[] = [
  ...HUB_ROBOTICS_PROJECTS,
  ...EXTRA_ROBOTICS_PROJECTS,
];

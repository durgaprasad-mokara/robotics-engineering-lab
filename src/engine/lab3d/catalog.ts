export type EquipmentCategory =
  | 'Testing Equipment'
  | 'Prototyping Equipment'
  | 'Programming Equipment'
  | 'Power Equipment'
  | 'Industrial Equipment';

export interface EquipmentEntry {
  id: string;
  name: string;
  category: EquipmentCategory;
  manufacturer: string;
  model: string;
  purpose: string;
  specs: string;
  interfaces: string[];
  compatibleDevices: string[];
  connectionNotes: string;
  safetyInfo: string;
  datasheetUrl?: string;
}

export const EQUIPMENT_CATEGORIES: EquipmentCategory[] = [
  'Testing Equipment',
  'Prototyping Equipment',
  'Programming Equipment',
  'Power Equipment',
  'Industrial Equipment',
];

export const ELECTRONICS_EQUIPMENT_LIBRARY: EquipmentEntry[] = [
  {
    id: 'eq-dmm',
    name: 'Digital Multimeter (True RMS)',
    category: 'Testing Equipment',
    manufacturer: 'Fluke / UNI-T (Representative)',
    model: 'True-RMS DMM (CAT III 600V)',
    purpose: 'Measure AC/DC voltage, current, resistance, continuity, and diode drop.',
    specs: '6000 counts, CAT III 600V, 10 A fused current input',
    interfaces: ['Banana Test Leads'],
    compatibleDevices: ['All circuits & panels'],
    connectionNotes: 'Voltage in parallel; current in series; resistance only on de-energized circuits.',
    safetyInfo: 'Verify probe jack (V vs 10A) before probing mains circuits.',
  },
  {
    id: 'eq-scope',
    name: 'Digital Storage Oscilloscope',
    category: 'Testing Equipment',
    manufacturer: 'Rigol / Siglent (Representative)',
    model: '2/4-Channel 100 MHz DSO',
    purpose: 'Visualize PWM, UART, I2C, SPI, RS485 differential signals, and power ripple.',
    specs: '100 MHz bandwidth, 1 GSa/s, 1×/10× probes',
    interfaces: ['BNC Probes'],
    compatibleDevices: ['ESP32', 'STM32', 'MAX485', 'Buck Converters'],
    connectionNotes: 'Probe ground clips share earth reference—use differential probing for mains/RS485.',
    safetyInfo: 'Never clip standard DSO ground to live AC mains.',
  },
  {
    id: 'eq-logic',
    name: 'USB Logic Analyzer (8-Ch)',
    category: 'Testing Equipment',
    manufacturer: 'Saleae / Generic FX2',
    model: '8-Channel 24 MHz Analyzer',
    purpose: 'Decode UART, I2C, SPI, and Modbus RTU frames at bit level.',
    specs: '8 digital channels, 0–5.5 V logic',
    interfaces: ['USB', 'Dupont Clips'],
    compatibleDevices: ['ESP32', 'Arduino', 'STM32', 'MAX485'],
    connectionNotes: 'Connect GND first, then signal channels to 3.3V/5V logic pins.',
    safetyInfo: 'Logic inputs are NOT isolated—do not connect to >5.5 V.',
  },
  {
    id: 'eq-funcgen',
    name: 'Function / Signal Generator',
    category: 'Testing Equipment',
    manufacturer: 'Siglent / UNI-T',
    model: 'DDS Signal Generator',
    purpose: 'Inject sine, square, triangle, and pulse test signals into analog/filter circuits.',
    specs: '1 µHz – 25 MHz, 50Ω output',
    interfaces: ['BNC'],
    compatibleDevices: ['Op-Amps', 'Filters', 'ADC inputs'],
    connectionNotes: 'Set amplitude and DC offset within target circuit limits before enabling output.',
    safetyInfo: 'Verify target input impedance and max voltage.',
  },
  {
    id: 'eq-benchpsu',
    name: 'Adjustable DC Bench Power Supply',
    category: 'Testing Equipment',
    manufacturer: 'Korad / Rigol',
    model: '0–30 V / 0–5 A CC/CV PSU',
    purpose: 'Provide current-limited regulated DC power during prototyping.',
    specs: '0–30 V DC, 0–5 A with adjustable OCP',
    interfaces: ['Banana Plugs'],
    compatibleDevices: ['ESP32', 'Sensors', 'Relays', '24V Industrial Loops'],
    connectionNotes: 'Set voltage and current limit with output OFF before connecting load.',
    safetyInfo: 'Never exceed device VCC rating.',
  },
  {
    id: 'eq-lcr',
    name: 'LCR Meter & Clamp Meter',
    category: 'Testing Equipment',
    manufacturer: 'UNI-T / Fluke',
    model: 'LCR + AC/DC Clamp',
    purpose: 'Measure inductance/capacitance/ESR (LCR) and non-contact AC/DC current (Clamp).',
    specs: 'L/C/R @ 100Hz–100kHz; Clamp 0–400 A',
    interfaces: ['Kelvin Clips / Clamp Jaw'],
    compatibleDevices: ['Inductors', 'Capacitors', '3-phase feeders'],
    connectionNotes: 'Clamp only ONE conductor (not whole cable) to measure current.',
    safetyInfo: 'Discharge capacitors before connecting LCR meter.',
  },
  {
    id: 'eq-proto',
    name: 'Solderless Breadboard & Jumper Kit',
    category: 'Prototyping Equipment',
    manufacturer: 'Standard 830-Point',
    model: '830-Tie Breadboard + M-M / M-F / F-F Jumpers',
    purpose: 'Rapid non-soldered low-voltage prototyping.',
    specs: 'Max 5–12 V DC, < 1 A per row',
    interfaces: ['2.54 mm Pitch'],
    compatibleDevices: ['ESP32', 'Arduino', 'Sensors', 'ICs'],
    connectionNotes: 'Use red/black for power rails; verify power rail continuity.',
    safetyInfo: 'Never route mains AC or >1 A motor currents through breadboards.',
  },
  {
    id: 'eq-solder',
    name: 'Temperature-Controlled Soldering & Hot Air Station',
    category: 'Prototyping Equipment',
    manufacturer: 'Hakko / Pinecil / Atten',
    model: 'ESD-Safe Soldering + Hot Air',
    purpose: 'Assemble PCBs, headers, and SMD components.',
    specs: '200–450 °C, ESD-safe tip',
    interfaces: ['Mains AC'],
    compatibleDevices: ['PCBs', 'Terminal Blocks', 'SMD ICs'],
    connectionNotes: 'Use fume extractor and lead-free/rosin flux safely.',
    safetyInfo: 'Hot tip/nozzle (>350 °C); always return to stand.',
  },
  {
    id: 'eq-usbrs485',
    name: 'Isolated USB-to-RS485 Converter',
    category: 'Programming Equipment',
    manufacturer: 'Waveshare / FTDI',
    model: 'USB-to-RS485 (Galvanic Isolated)',
    purpose: 'Connect laptop USB port to industrial RS485 A/B Modbus RTU bus.',
    specs: '2500 Vrms isolation, TVS surge protection, 300–115200 bps',
    interfaces: ['USB', 'RS485 A/B/GND'],
    compatibleDevices: ['ElMeasure LG+ 5310', 'Dragino RS485-LN', 'VFDs', 'PLCs'],
    connectionNotes: 'Connect A(+) to A(+), B(-) to B(-); add 120Ω termination at bus ends.',
    safetyInfo: 'Use isolated adapter on panels with ground potential differences.',
  },
  {
    id: 'eq-usbttl',
    name: 'USB-to-TTL UART Adapter & ST-Link SWD',
    category: 'Programming Equipment',
    manufacturer: 'FTDI / STMicroelectronics',
    model: 'FT232RL (3.3V/5V) & ST-Link V2',
    purpose: 'Flash and debug ESP32, RAK3172, STM32, and serial UART devices.',
    specs: '3.3 V / 5 V selectable, TX/RX/SWDIO/SWCLK',
    interfaces: ['USB', 'UART-TTL', 'SWD/JTAG'],
    compatibleDevices: ['ESP32', 'STM32', 'RAK3172'],
    connectionNotes: 'Cross TX→RX and RX→TX; always connect GND; verify 3.3V jumper!',
    safetyInfo: 'Never set 5V mode when flashing 3.3V-only ESP32/STM32/RAK3172.',
  },
  {
    id: 'eq-rak7268',
    name: 'RAK7268V2 WisGate Edge Lite 2 (LoRaWAN Gateway)',
    category: 'Industrial Equipment',
    manufacturer: 'RAKwireless',
    model: 'RAK7268V2 (8-Channel Indoor)',
    purpose: '8-channel LoRaWAN gateway forwarding sensor uplinks to ChirpStack / MQTT.',
    specs: '8-ch LoRaWAN (IN865/EU868/US915), Ethernet PoE / 12V DC, Wi-Fi, built-in NS/MQTT',
    interfaces: ['LoRaWAN RF', 'Ethernet', 'Wi-Fi', 'MQTT'],
    compatibleDevices: ['RAK3172', 'Dragino RS485-LN', 'ChirpStack'],
    connectionNotes: 'Attach LoRa antenna BEFORE powering on; configure regional frequency plan (e.g. IN865).',
    safetyInfo: 'Never transmit without antenna attached (can damage RF PA).',
  },
  {
    id: 'eq-rs485ln',
    name: 'Dragino RS485-LN / RAK3172 LoRaWAN Node',
    category: 'Industrial Equipment',
    manufacturer: 'Dragino / RAKwireless',
    model: 'RS485-LN / RAK3172',
    purpose: 'Read RS485/Modbus or 4–20 mA sensors and transmit LoRaWAN uplinks.',
    specs: 'RS485 Modbus RTU master (RS485-LN) / STM32WL LoRaWAN SoC (RAK3172)',
    interfaces: ['RS485', 'Modbus RTU', 'UART', 'LoRaWAN'],
    compatibleDevices: ['RS485 Radar Level Sensors', 'ElMeasure LG+ 5310', 'RAK7268V2'],
    connectionNotes: 'Configure DevEUI, AppEUI, AppKey (OTAA) and regional band matching gateway.',
    safetyInfo: 'Verify external 12–24V sensor supply isolation.',
  },
];

export type ProjectAdvisorCategory =
  | 'Electronics'
  | 'Embedded Systems'
  | 'Robotics'
  | 'IoT'
  | 'Industrial IoT'
  | 'Telemetry'
  | 'Radar'
  | 'Automation'
  | 'Energy Monitoring'
  | 'Environmental Monitoring';

export interface AdvisorPlanItem {
  id: string;
  name: string;
  model: string;
  qty: number;
  purpose: string;
  shopList: 'Shop List 1 — Essential' | 'Shop List 2 — Additional' | 'Shop List 3 — Optional Upgrades';
  approved: boolean;
}

export interface AdvisorPlan {
  tier: 'Plan A — Beginner' | 'Plan B — Intermediate' | 'Plan C — Industrial';
  summary: string;
  architecture: string;
  advantages: string[];
  limitations: string[];
  safetyNotes: string;
  items: AdvisorPlanItem[];
}

export function generateEquipmentPlans(category: ProjectAdvisorCategory, requirements: string): AdvisorPlan[] {
  const low = requirements.toLowerCase();
  const isTankOrRadar = low.includes('tank') || low.includes('radar') || low.includes('level') || category === 'Radar';
  const isModbusOrEnergy = low.includes('modbus') || low.includes('energy') || low.includes('meter') || category === 'Energy Monitoring';

  if (isTankOrRadar) {
    const qtyMatch = requirements.match(/\b(\d+)\b/);
    const sensorQty = Math.min(20, Math.max(1, qtyMatch ? Number(qtyMatch[1]) : 5));
    return [
      {
        tier: 'Plan A — Beginner',
        summary: 'Low-voltage bench prototype using ultrasonic/radar breakout sensors and ESP32 Wi-Fi.',
        architecture: `${sensorQty}× Level Sensor → ESP32 DevKit V1 (Wi-Fi/MQTT) → Local Dashboard`,
        advantages: ['Low cost', 'Easy USB programming', 'Safe 5V bench operation'],
        limitations: ['Wi-Fi range only (~30m)', 'Not IP67 weatherproof'],
        safetyNotes: 'Use 5V DC supply; keep electronics away from water.',
        items: [
          { id: 'pa-1', name: 'Ultrasonic / 24GHz Radar Breakout', model: 'HC-SR04 / HLK-LD2410', qty: sensorQty, purpose: 'Prototype level/distance sensing', shopList: 'Shop List 1 — Essential', approved: true },
          { id: 'pa-2', name: 'ESP32 DevKit V1', model: 'ESP-WROOM-32', qty: 1, purpose: 'Acquire sensor readings and publish MQTT/HTTP', shopList: 'Shop List 1 — Essential', approved: true },
          { id: 'pa-3', name: 'Breadboard & Jumper Kit', model: '830-tie + M-F/M-M', qty: 1, purpose: 'Bench wiring', shopList: 'Shop List 2 — Additional', approved: true },
          { id: 'pa-4', name: '5V 2A DC Power Adapter', model: 'Regulated 5V USB', qty: 1, purpose: 'Controller power', shopList: 'Shop List 2 — Additional', approved: true },
        ],
      },
      {
        tier: 'Plan B — Intermediate',
        summary: 'RS485 Modbus RTU field sensors bridged by RAK3172 / ESP32-RS485 to a LoRaWAN or Wi-Fi gateway.',
        architecture: `${sensorQty}× RS485 Radar Sensors → MAX485 + RAK3172 Node → RAK7268V2 Gateway → ChirpStack/MQTT`,
        advantages: ['Long-range LoRaWAN (km+)', 'Multi-drop RS485 bus', 'Real industrial protocol'],
        limitations: ['Requires regional LoRaWAN antenna & gateway setup'],
        safetyNotes: 'Verify 3.3V UART-TTL levels on RAK3172 and add 120Ω RS485 termination.',
        items: [
          { id: 'pb-1', name: 'RS485 Radar Level Sensor', model: '26/80 GHz RS485 Modbus', qty: sensorQty, purpose: 'Non-contact tank level measurement', shopList: 'Shop List 1 — Essential', approved: true },
          { id: 'pb-2', name: 'RAK3172 LoRaWAN Node + MAX485', model: 'RAK3172 WisDuo', qty: Math.min(sensorQty, 2), purpose: 'Poll RS485 sensors and transmit LoRaWAN uplinks', shopList: 'Shop List 1 — Essential', approved: true },
          { id: 'pb-3', name: 'RAK7268V2 LoRaWAN Gateway', model: 'RAK7268V2', qty: 1, purpose: 'Receive LoRaWAN packets & forward via MQTT', shopList: 'Shop List 1 — Essential', approved: true },
          { id: 'pb-4', name: 'Isolated USB-to-RS485 Adapter', model: 'FTDI Isolated', qty: 1, purpose: 'Commission & test radar sensors on laptop', shopList: 'Shop List 2 — Additional', approved: true },
          { id: 'pb-5', name: '12V/24V DC Power Supply + IP65 Box', model: 'DIN-rail 24V', qty: 1, purpose: 'Field power & enclosure', shopList: 'Shop List 3 — Optional Upgrades', approved: true },
        ],
      },
      {
        tier: 'Plan C — Industrial',
        summary: 'Full industrial architecture with 80 GHz radar, Dragino RS485-LN nodes, isolated RS485, surge protection, and RAK7268V2.',
        architecture: `${sensorQty}× Industrial Radar (RS485) → ${sensorQty}× Dragino RS485-LN → RAK7268V2 Gateway → ChirpStack → Cloud`,
        advantages: ['Galvanic isolation & surge protection', 'Per-tank LoRaWAN redundancy', 'IP66/IP67 field-ready'],
        limitations: ['Higher upfront cost', 'Requires qualified electrical installation'],
        safetyNotes: 'Install MCB, 24V DC SPD, and shielded twisted-pair cabling per local electrical codes.',
        items: [
          { id: 'pc-1', name: '80 GHz Industrial Radar Level Transmitter', model: 'RS485 / 4–20 mA IP67', qty: sensorQty, purpose: 'Millimeter-accurate tank level', shopList: 'Shop List 1 — Essential', approved: true },
          { id: 'pc-2', name: 'Dragino RS485-LN LoRaWAN Converter', model: 'RS485-LN', qty: sensorQty, purpose: 'Industrial Modbus RTU to LoRaWAN bridge', shopList: 'Shop List 1 — Essential', approved: true },
          { id: 'pc-3', name: 'RAK7268V2 Gateway + External Antenna', model: 'RAK7268V2', qty: 1, purpose: '8-channel LoRaWAN gateway with Ethernet PoE', shopList: 'Shop List 1 — Essential', approved: true },
          { id: 'pc-4', name: '24V DIN-Rail SMPS + MCB + RS485 SPD', model: 'Industrial Protection Kit', qty: 1, purpose: 'Surge, overcurrent & isolated power', shopList: 'Shop List 2 — Additional', approved: true },
          { id: 'pc-5', name: 'Isolated USB-to-RS485 + True-RMS DMM', model: 'Commissioning Kit', qty: 1, purpose: 'Field commissioning & diagnostics', shopList: 'Shop List 3 — Optional Upgrades', approved: true },
        ],
      },
    ];
  }

  return [
    {
      tier: 'Plan A — Beginner',
      summary: `Cost-conscious ${category} learning prototype.`,
      architecture: 'Sensor/Load → ESP32 DevKit V1 → USB Serial / Wi-Fi Dashboard',
      advantages: ['Fast setup', 'Low cost'],
      limitations: ['Not industrially isolated'],
      safetyNotes: 'Keep voltages <= 12 V DC on breadboard.',
      items: [
        { id: 'ga-1', name: 'ESP32 DevKit V1', model: 'ESP-WROOM-32', qty: 1, purpose: 'Main controller', shopList: 'Shop List 1 — Essential', approved: true },
        { id: 'ga-2', name: isModbusOrEnergy ? 'INA219 DC Power Sensor' : 'Sensor Breakout Kit', model: 'I2C / GPIO', qty: 1, purpose: 'Measurement input', shopList: 'Shop List 1 — Essential', approved: true },
        { id: 'ga-3', name: 'Breadboard + Jumper Wires', model: '830-tie', qty: 1, purpose: 'Prototyping', shopList: 'Shop List 2 — Additional', approved: true },
      ],
    },
    {
      tier: 'Plan B — Intermediate',
      summary: `Advanced ${category} prototype with isolated communication.`,
      architecture: 'Field Device → Isolated USB-RS485 / MAX485 + ESP32 → MQTT / Modbus Dashboard',
      advantages: ['Noise-immune RS485', 'Reusable firmware'],
      limitations: ['Requires manual enclosure'],
      safetyNotes: 'Verify logic voltage (3.3V vs 5V) and RS485 A/B polarity.',
      items: [
        { id: 'gb-1', name: isModbusOrEnergy ? 'ElMeasure LG+ 5310 Energy Meter' : 'Industrial Sensor', model: 'RS485 Modbus RTU', qty: 1, purpose: 'Primary measurement', shopList: 'Shop List 1 — Essential', approved: true },
        { id: 'gb-2', name: 'Isolated USB-to-RS485 Adapter', model: 'FTDI Isolated', qty: 1, purpose: 'Laptop Modbus RTU link', shopList: 'Shop List 1 — Essential', approved: true },
        { id: 'gb-3', name: '120Ω Termination Resistors', model: '0.5W Metal Film', qty: 2, purpose: 'RS485 bus termination', shopList: 'Shop List 2 — Additional', approved: true },
      ],
    },
    {
      tier: 'Plan C — Industrial',
      summary: `Industrial-grade ${category} deployment with gateway, isolation, and protection.`,
      architecture: 'Industrial Instruments → RS485 Bus → Industrial Gateway → Cloud SCADA/Dashboard',
      advantages: ['2000 VAC isolation', 'Continuous 24/7 reliability'],
      limitations: ['Requires qualified panel electrician'],
      safetyNotes: 'De-energize mains/CT/PT circuits and install MCB + fuses.',
      items: [
        { id: 'gc-1', name: isModbusOrEnergy ? 'ElMeasure LG+ 5310' : 'Industrial PLC / RTU', model: 'DIN / Panel Mount', qty: 1, purpose: 'Industrial telemetry source', shopList: 'Shop List 1 — Essential', approved: true },
        { id: 'gc-2', name: 'Industrial Modbus/LoRaWAN Gateway', model: 'RAK7268V2 / RS485-GW', qty: 1, purpose: 'Edge-to-cloud gateway', shopList: 'Shop List 1 — Essential', approved: true },
        { id: 'gc-3', name: '24V DIN SMPS + MCB + SPD', model: 'Protection Kit', qty: 1, purpose: 'Panel safety & isolation', shopList: 'Shop List 2 — Additional', approved: true },
      ],
    },
  ];
}

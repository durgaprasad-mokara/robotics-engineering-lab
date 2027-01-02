import { DASHBOARD_SECTIONS, type DashboardSectionId } from './topicAssistant';

export interface OverviewSectionItem {
  id: DashboardSectionId;
  icon: string;
  description: string;
}

export interface OverviewCategoryGroup {
  id: string;
  title: string;
  description: string;
  items: OverviewSectionItem[];
}

export const OVERVIEW_DIRECTORY_GROUPS: OverviewCategoryGroup[] = [
  {
    id: 'projects-execution',
    title: 'Projects & Execution',
    description: 'Manage engineering projects, 3D hardware benches, tasks, attendance, timetable, QA, and reports.',
    items: [
      { id: 'workspace', icon: '📋', description: 'Master execution hub for tasks, 2h–4h daily planner, attendance, feedback, QA & reports.' },
      { id: 'projects', icon: '🧩', description: 'Browse saved 3D projects, starter templates, and IoT/industrial project blueprints.' },
      { id: 'bench', icon: '🛠️', description: 'Interactive 3D workbench for wiring ESP32, sensors, relays, and running live simulations.' },
    ],
  },
  {
    id: 'learning-education',
    title: 'Learning & Education',
    description: 'Structured engineering courses, robotics & embedded curricula, industrial protocols, and assessments.',
    items: [
      { id: 'courses', icon: '🎓', description: '14 complete A–Z engineering courses (253 topics) in English, Telugu, and Hindi.' },
      { id: 'learning', icon: '📖', description: 'Interactive learning modules, study notes, quizzes, and progress tracking.' },
      { id: 'videoacademy', icon: '🎬', description: 'Curated YouTube lectures, playlists, NPTEL courses, and official vendor channels.' },
      { id: 'robotics', icon: '🤖', description: 'Robotics Engineering curriculum: kinematics, actuators, sensors, and control.' },
      { id: 'embedded', icon: '⚡', description: 'Embedded Systems Studio with Monaco IDE, code validator, and Web Serial flashing.' },
      { id: 'iot', icon: '🌐', description: 'IoT & Industrial IoT protocols, telemetry architectures, and cloud/edge gateways.' },
      { id: 'comms', icon: '📶', description: 'Industrial communication systems: RS232, RS485, CAN, LoRaWAN, and fieldbuses.' },
      { id: 'automotive', icon: '🚗', description: 'Automotive & EV powertrains, battery management, and vehicle diagnostics.' },
      { id: 'plc', icon: '🎛️', description: 'PLC ladder logic, HMI visualization, and SCADA industrial automation.' },
    ],
  },
  {
    id: 'engineering-labs',
    title: 'Engineering Labs & Technical Tools',
    description: 'Real hardware communication, protocol analyzers, circuit solvers, components, and calculators.',
    items: [
      { id: 'modbus', icon: '📡', description: 'Modbus Engineering Studio: ModScan32 scanner, USB-RS485, LG+ 5310 & 52-topic guide.' },
      { id: 'lab3d', icon: '🧊', description: 'Interactive 3D Engineering Lab: 5-Tank Radar & LoRaWAN, Equipment Advisor & BOM.' },
      { id: 'converter', icon: '🔄', description: 'Binary-Hex-Decimal-Base64 Converter, CRC32/MD5/SHA-1/RIPEMD-128/GOST & CRC-16.' },
      { id: 'hexanalyzer', icon: '🔬', description: 'Industrial Hex Analyzer & Endianness Converter (ABCD, DCBA, BADC, CDAB).' },
      { id: 'electrical', icon: '🏭', description: 'Electrical Engineering & GridLab power systems simulation.' },
      { id: 'electronics', icon: '🔌', description: 'Electronics engineering fundamentals, analog circuits, and semiconductor labs.' },
      { id: 'circuits', icon: '〰️', description: 'Interactive SPICE circuit solver with ngspice-verified presets and waveform plots.' },
      { id: 'components', icon: '🧱', description: 'Verified 3D & electrical component library with pinouts, specs, and safety limits.' },
      { id: 'sensors', icon: '📐', description: 'Industrial sensors & instrumentation reference (ultrasonic, radar, strain, temp).' },
      { id: 'esp32', icon: '🧠', description: 'ESP32 DevKit V1 workbench configuration, GPIO pinout, and firmware simulation.' },
      { id: 'water', icon: '💧', description: 'Water metering & automatic pump control 3D engineering project.' },
      { id: 'calculators', icon: '🧮', description: 'Engineering calculators for Ohm’s law, voltage dividers, RC/RL, and power.' },
    ],
  },
  {
    id: 'docs-system',
    title: 'Documentation & System',
    description: 'Technical documentation, datasheets, language preferences, and platform configuration.',
    items: [
      { id: 'links', icon: '📚', description: 'Central documentation, technical guides, datasheets, and reference links.' },
      { id: 'settings', icon: '⚙️', description: 'Language (EN/TE/HI), visible navigation sections, backup export, and reset.' },
    ],
  },
];

export function getMissingNavigationSections(): DashboardSectionId[] {
  const covered = new Set<DashboardSectionId>(['overview']);
  for (const g of OVERVIEW_DIRECTORY_GROUPS) {
    for (const item of g.items) covered.add(item.id);
  }
  return DASHBOARD_SECTIONS.map((s) => s.id).filter((id) => !covered.has(id));
}

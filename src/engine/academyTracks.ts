import { AZ_COURSES, type AzCourse, type AzModule, type AzTopic, type LearningLevel } from './coursesAZ';
import { buildDomainTopicContent } from './coursesAZ_builder';
import type { Tr } from './coursesAZ_samples';
import type { Lang } from './lessons';

const tr3 = (en: string, te = en, hi = en): Tr => ({ en, te, hi });

function makeTrack(
  id: string,
  number: number,
  domainIndex: number,
  title: Tr,
  moduleSpecs: Array<{
    id: string;
    title: Tr;
    level: LearningLevel;
    topics: Array<[string, Tr, string[]?, string?]>;
  }>,
): AzCourse {
  let n = 1;
  const flat: AzTopic[] = [];
  const modules: AzModule[] = moduleSpecs.map((ms) => {
    const topics: AzTopic[] = ms.topics.map(([tid, tTitle, partIds, projectId]) => {
      const tp: AzTopic = {
        id: tid,
        number: n++,
        title: tTitle,
        level: ms.level,
        estimatedMinutes: projectId ? 35 : 25,
        status: 'complete',
        diagram: domainIndex === 9 ? 'motor' : 'microcontroller',
        content: buildDomainTopicContent(domainIndex, tTitle, partIds),
        partIds,
        projectId,
      };
      flat.push(tp);
      return tp;
    });
    return { id: ms.id, title: ms.title, topics };
  });

  for (let i = 0; i < flat.length; i++) {
    if (i > 0) flat[i]!.prerequisite = flat[i - 1]!.title.en;
    if (i < flat.length - 1) flat[i]!.nextTopicId = flat[i + 1]!.id;
  }

  return { id, number, title, modules };
}

export const ESP32_MASTER_COURSE: AzCourse = makeTrack(
  'az-c13',
  13,
  3,
  tr3(
    'ESP32 Master Course & 25 Practical Projects',
    'ESP32 మాస్టర్ కోర్సు & 25 ప్రాక్టికల్ ప్రాజెక్టులు',
    'ESP32 मास्टर कोर्स और 25 प्रैक्टिकल प्रोजेक्ट्स',
  ),
  [
    {
      id: 'az-c13-m1',
      title: tr3('Module 1: ESP32 Fundamentals & Hardware', 'మాడ్యూల్ 1: ESP32 ప్రాథమికాలు', 'मॉड्यूल 1: ESP32 मूल बातें'),
      level: 'Beginner',
      topics: [
        ['esp32-intro', tr3('What is ESP32? Architecture & Variants'), ['esp32']],
        ['esp32-devkit', tr3('ESP32 DevKit V1 Pinout, Boot Pins & Power Supply'), ['esp32']],
        ['esp32-ide', tr3('Arduino IDE, ESP32 Board Setup, Drivers & Serial Monitor'), ['esp32']],
        ['esp32-gpio', tr3('ESP32 GPIO, Digital I/O, Analog ADC, PWM & Interrupts'), ['esp32', 'resistor', 'led-red']],
      ],
    },
    {
      id: 'az-c13-m2',
      title: tr3('Module 2: Communication, Sensors & FreeRTOS', 'మాడ్యూల్ 2: కమ్యూనికేషన్, సెన్సార్లు & FreeRTOS', 'मॉड्यूल 2: संचार, सेंसर और FreeRTOS'),
      level: 'Intermediate',
      topics: [
        ['esp32-buses', tr3('ESP32 UART, I2C, SPI & Serial Debugging'), ['esp32']],
        ['esp32-wireless', tr3('ESP32 Wi-Fi, BLE, HTTP REST APIs, WebSockets & MQTT'), ['esp32']],
        ['esp32-rtos', tr3('ESP-IDF, FreeRTOS Multitasking, Deep Sleep & OTA Updates'), ['esp32']],
      ],
    },
    {
      id: 'az-c13-m3',
      title: tr3('Module 3: 25 Step-by-Step ESP32 Practical Projects', 'మాడ్యూల్ 3: 25 ESP32 ప్రాక్టికల్ ప్రాజెక్టులు', 'मॉड्यूल 3: 25 ESP32 प्रैक्टिकल प्रोजेक्ट्स'),
      level: 'Professional',
      topics: [
        ['esp32-p01', tr3('Project 01: ESP32 LED Blinking'), ['esp32', 'resistor', 'led-red'], 'blink'],
        ['esp32-p02', tr3('Project 02: Traffic Light Controller'), ['esp32', 'led-red']],
        ['esp32-p03', tr3('Project 03: Push-Button Monitoring with Debounce'), ['esp32', 'btn']],
        ['esp32-p04', tr3('Project 04: PWM LED Dimmer'), ['esp32', 'led-red', 'pot']],
        ['esp32-p05', tr3('Project 05: Temperature Monitoring'), ['esp32', 'dht22'], 'climate'],
        ['esp32-p06', tr3('Project 06: Temperature & Humidity Monitoring'), ['esp32', 'dht22'], 'climate'],
        ['esp32-p07', tr3('Project 07: Ultrasonic Distance Measurement'), ['esp32', 'hcsr04'], 'tank'],
        ['esp32-p08', tr3('Project 08: PIR Motion Detection'), ['esp32']],
        ['esp32-p09', tr3('Project 09: Wi-Fi Network Scanner'), ['esp32']],
        ['esp32-p10', tr3('Project 10: Bluetooth Control'), ['esp32']],
        ['esp32-p11', tr3('Project 11: ESP32 Local Web Server'), ['esp32']],
        ['esp32-p12', tr3('Project 12: ESP32 IoT Dashboard'), ['esp32', 'dht22']],
        ['esp32-p13', tr3('Project 13: MQTT Sensor Monitoring'), ['esp32', 'dht22']],
        ['esp32-p14', tr3('Project 14: ESP32 Energy Monitoring'), ['esp32']],
        ['esp32-p15', tr3('Project 15: Current and Voltage Monitoring'), ['esp32']],
        ['esp32-p16', tr3('Project 16: Smart Energy Meter Prototype'), ['esp32']],
        ['esp32-p17', tr3('Project 17: RS485 Modbus RTU Communication'), ['esp32', 'max485'], 'modbus'],
        ['esp32-p18', tr3('Project 18: ESP32 with OLED Display'), ['esp32']],
        ['esp32-p19', tr3('Project 19: ESP32 Data Logger'), ['esp32']],
        ['esp32-p20', tr3('Project 20: ESP32 OTA Firmware Update'), ['esp32']],
        ['esp32-p21', tr3('Project 21: Industrial Vibration Monitoring'), ['esp32'], 'vibration'],
        ['esp32-p22', tr3('Project 22: Wireless Water-Level Monitoring'), ['esp32', 'hcsr04'], 'tank'],
        ['esp32-p23', tr3('Project 23: LoRa Sensor Node'), ['esp32'], 'lora'],
        ['esp32-p24', tr3('Project 24: Smart Agriculture Monitoring'), ['esp32', 'dht22']],
        ['esp32-p25', tr3('Project 25: Industrial Machine Monitoring'), ['esp32', 'max485'], 'modbus'],
      ],
    },
  ],
);

export const FUTURE_ROBOTICS_COURSE: AzCourse = makeTrack(
  'az-c14',
  14,
  9,
  tr3(
    'Future Robotics & Physical AI',
    'భవిష్యత్ రోబోటిక్స్ & ఫిజికల్ AI',
    'फ्यूचर रोबोटिक्स और फिजिकल AI',
  ),
  [
    {
      id: 'az-c14-m1',
      title: tr3('Module 1: Embodied AI, Humanoids & Foundation Models', 'మాడ్యూల్ 1: ఎంబాడీడ్ AI & హ్యూమనాయిడ్ రోబోటిక్స్', 'मॉड्यूल 1: एंबॉडीड AI और ह्यूमनॉइड रोबोटिक्स'),
      level: 'Advanced',
      topics: [
        ['frai-humanoid', tr3('Humanoid Robotics & Bipedal Locomotion')],
        ['frai-embodied', tr3('Embodied AI & Vision-Language-Action (VLA) Models')],
        ['frai-foundation', tr3('AI Robot Foundation Models & Robot Learning (RL)')],
        ['frai-dexterous', tr3('Autonomous Manipulation, Dexterous Hands & Tactile Sensing')],
      ],
    },
    {
      id: 'az-c14-m2',
      title: tr3('Module 2: Swarm, Digital Twins & Domain Robotics', 'మాడ్యూల్ 2: డిజిటల్ ట్విన్స్ & డొమైన్ రోబోటిక్స్', 'मॉड्यूल 2: डिजिटल ट्विन्स और डोमेन रोबोटिक्स'),
      level: 'Professional',
      topics: [
        ['frai-soft', tr3('Soft Robotics & Bio-Inspired Robotics')],
        ['frai-swarm', tr3('Swarm Robotics & Human-Robot Interaction (HRI)')],
        ['frai-twins', tr3('Digital Twins, Edge AI & AI-Assisted Industrial Robotics')],
        ['frai-domains', tr3('Autonomous Drones, Medical, Agricultural & Space Robotics')],
      ],
    },
  ],
);

export const ACADEMY_EXTRA_COURSES: AzCourse[] = [ESP32_MASTER_COURSE, FUTURE_ROBOTICS_COURSE];
export const ALL_ACADEMY_COURSES: AzCourse[] = [...AZ_COURSES, ...ACADEMY_EXTRA_COURSES];

export type LessonContentType = 'Theory' | 'Practical' | 'Project';

export function classifyTopicType(tp: AzTopic): LessonContentType {
  if (tp.projectId || tp.id.includes('-p') || tp.title.en.toLowerCase().startsWith('project ')) {
    return 'Project';
  }
  if (tp.partIds && tp.partIds.length > 0) return 'Practical';
  return 'Theory';
}

export interface YouTubeVideoResource {
  id: string;
  youtubeId: string;
  title: string;
  url: string;
  channel: string;
  language: Lang;
  duration: string;
  level: LearningLevel;
  topicId: string;
  verifiedDate: string;
  captionsAvailable: boolean;
  status: 'verified' | 'unavailable';
}

export const RECOMMENDED_ENGINEERING_CHANNELS = [
  'NPTEL / IIT Madras & IIT Kharagpur',
  'Espressif Systems',
  'Arduino Official',
  'DroneBot Workshop',
  'Random Nerd Tutorials',
  'All About Electronics',
  'Neso Academy',
  'GreatScott!',
  'EEVblog',
  'ROS / The Construct',
] as const;

export function parseYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace(/^\//, '').split('/')[0] ?? '';
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (u.hostname.includes('youtube.com') || u.hostname.includes('youtube-nocookie.com')) {
      const v = u.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[A-Za-z0-9_-]{11}$/.test(parts[embedIdx + 1]!)) {
        return parts[embedIdx + 1]!;
      }
    }
  } catch {
    return null;
  }
  return null;
}

const VIDEO_STORAGE_KEY = 'ev_verified_youtube_videos_v1';
const VIDEO_BOOKMARK_KEY = 'ev_bookmarked_videos_v1';

export function loadVerifiedVideos(): YouTubeVideoResource[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(VIDEO_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as YouTubeVideoResource[]) : [];
  } catch {
    return [];
  }
}

export function saveVerifiedVideos(videos: YouTubeVideoResource[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(VIDEO_STORAGE_KEY, JSON.stringify(videos));
  } catch {
    /* ignore */
  }
}

export function loadBookmarkedVideos(): Record<string, boolean> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(VIDEO_BOOKMARK_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function saveBookmarkedVideos(map: Record<string, boolean>): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(VIDEO_BOOKMARK_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

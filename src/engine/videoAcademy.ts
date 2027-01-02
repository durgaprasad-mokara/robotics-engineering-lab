import { parseYouTubeId } from './academyTracks';
import type { LearningLevel } from './coursesAZ';
import type { Lang } from './lessons';

export type VideoSourceType =
  | 'Official manufacturer'
  | 'University'
  | 'NPTEL'
  | 'Engineering educator'
  | 'Research laboratory'
  | 'Technical demonstration';

export type VideoResourceKind =
  | 'video'
  | 'playlist'
  | 'channel'
  | 'course_portal'
  | 'discovery_search';

export type VideoVerificationStatus =
  | 'verified'
  | 'discovery'
  | 'unavailable'
  | 'outdated';

export interface AcademyVideoRecord {
  video_id: string;
  title: string;
  youtube_url: string;
  youtube_video_id?: string;
  playlist_id?: string;
  thumbnail_url?: string;
  channel_name: string;
  channel_url: string;
  course_id: string;
  module_id?: string;
  lesson_id?: string;
  category: string;
  difficulty_level: LearningLevel;
  language: Lang;
  duration: string;
  publication_date: string;
  verification_status: VideoVerificationStatus;
  last_verified_at: string;
  captions_available: boolean;
  description: string;
  learning_objectives: string[];
  source_type: VideoSourceType;
  resource_kind: VideoResourceKind;
}

export function parsePlaylistId(input: string): string | null {
  try {
    const u = new URL(input.trim());
    const list = u.searchParams.get('list');
    return list && /^[A-Za-z0-9_-]{10,}$/.test(list) ? list : null;
  } catch {
    return null;
  }
}

export function getAcademyEmbedUrl(v: AcademyVideoRecord): string | null {
  if (v.verification_status === 'unavailable') return null;
  if (v.resource_kind === 'video' && v.youtube_video_id) {
    return `https://www.youtube-nocookie.com/embed/${v.youtube_video_id}?rel=0`;
  }
  if (v.resource_kind === 'playlist' && v.playlist_id) {
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${v.playlist_id}`;
  }
  return null;
}

export const SEED_ACADEMY_VIDEOS: AcademyVideoRecord[] = [
  // ELECTRONICS VIDEO RESOURCES
  {
    video_id: 'seed-elec-01',
    title: 'IIT Madras – Fundamentals of Electronics (Full Playlist)',
    youtube_url: 'https://youtube.com/playlist?list=PLah6faXAgguOeMUIxS22ZU4w5nDvCl5gs',
    playlist_id: 'PLah6faXAgguOeMUIxS22ZU4w5nDvCl5gs',
    channel_name: 'NPTEL / IIT Madras',
    channel_url: 'https://youtube.com/playlist?list=PLah6faXAgguOeMUIxS22ZU4w5nDvCl5gs',
    course_id: 'az-c2',
    category: 'Electronics Engineering',
    difficulty_level: 'Beginner',
    language: 'en',
    duration: 'Playlist',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'University-level lectures covering semiconductor fundamentals, diodes, BJTs, amplifiers, and circuit analysis.',
    learning_objectives: ['Understand PN junctions and diodes', 'Analyze BJT and op-amp circuits'],
    source_type: 'NPTEL',
    resource_kind: 'playlist',
  },
  {
    video_id: 'seed-elec-02',
    title: 'Basic Electronics Engineering Playlist',
    youtube_url: 'https://youtube.com/playlist?list=PLYS_1w0FFIANdG78JyJu3tsumsXVIcXUB',
    playlist_id: 'PLYS_1w0FFIANdG78JyJu3tsumsXVIcXUB',
    channel_name: 'Engineering Educator Playlist',
    channel_url: 'https://youtube.com/playlist?list=PLYS_1w0FFIANdG78JyJu3tsumsXVIcXUB',
    course_id: 'az-c2',
    category: 'Electronics Engineering',
    difficulty_level: 'Beginner',
    language: 'en',
    duration: 'Playlist',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Step-by-step basic electronics lessons covering passive components, rectifiers, and semiconductor basics.',
    learning_objectives: ['Identify passive and active components', 'Analyze rectifier and filter circuits'],
    source_type: 'Engineering educator',
    resource_kind: 'playlist',
  },
  {
    video_id: 'seed-elec-03',
    title: 'Neso Academy – Electronics & Digital Logic Playlists',
    youtube_url: 'https://www.youtube.com/c/nesoacademy/playlists',
    channel_name: 'Neso Academy',
    channel_url: 'https://www.youtube.com/c/nesoacademy/playlists',
    course_id: 'az-c2',
    category: 'Electronics Engineering',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Channel Playlists',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Comprehensive analog electronics, digital logic gates, flip-flops, counters, and network theory playlists.',
    learning_objectives: ['Master Boolean algebra and logic gates', 'Design sequential digital circuits'],
    source_type: 'Engineering educator',
    resource_kind: 'channel',
  },
  {
    video_id: 'seed-elec-04',
    title: 'ALL ABOUT ELECTRONICS – Bipolar Junction Transistor (BJT) Playlist',
    youtube_url: 'https://www.youtube.com/playlist?list=PLwjK_iyK4LLDoFG8FeiKAr3IStRkPSxqq',
    playlist_id: 'PLwjK_iyK4LLDoFG8FeiKAr3IStRkPSxqq',
    channel_name: 'ALL ABOUT ELECTRONICS',
    channel_url: 'https://www.youtube.com/channel/UCBkOVp1Cqz4MR0LYR8vKpZg',
    course_id: 'az-c2',
    category: 'Electronics Engineering',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Playlist',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Detailed BJT operation, biasing, load lines, and small-signal amplifier configurations.',
    learning_objectives: ['Understand NPN/PNP biasing', 'Design CE/CB/CC BJT stages'],
    source_type: 'Engineering educator',
    resource_kind: 'playlist',
  },
  {
    video_id: 'seed-elec-05',
    title: 'ALL ABOUT ELECTRONICS – Official Channel (Op-Amps, 555, Power Electronics)',
    youtube_url: 'https://www.youtube.com/channel/UCBkOVp1Cqz4MR0LYR8vKpZg',
    channel_name: 'ALL ABOUT ELECTRONICS',
    channel_url: 'https://www.youtube.com/channel/UCBkOVp1Cqz4MR0LYR8vKpZg',
    course_id: 'az-c2',
    category: 'Electronics Engineering',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: 'Channel',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'In-depth tutorials on operational amplifiers, 555 timers, MOSFETs, ADC/DAC, and analog circuit design.',
    learning_objectives: ['Design op-amp filters and comparators', 'Understand MOSFET switching'],
    source_type: 'Engineering educator',
    resource_kind: 'channel',
  },

  // ESP32 AND EMBEDDED SYSTEMS VIDEO RESOURCES
  {
    video_id: 'seed-esp32-06',
    title: 'Espressif Systems – Official ESP32 & ESP-IDF Channel',
    youtube_url: 'https://www.youtube.com/@EspressifSystems',
    channel_name: 'Espressif Systems',
    channel_url: 'https://www.youtube.com/@EspressifSystems',
    course_id: 'az-c13',
    category: 'ESP32 & Embedded Systems',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: 'Official Channel',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Official silicon vendor channel covering ESP32 architecture, ESP-IDF, FreeRTOS, Matter, Wi-Fi, BLE, and security.',
    learning_objectives: ['Explore ESP32 hardware architecture', 'Learn ESP-IDF and OTA workflows'],
    source_type: 'Official manufacturer',
    resource_kind: 'channel',
  },
  {
    video_id: 'seed-esp32-07',
    title: 'ESP32 Complete Tutorials Playlist',
    youtube_url: 'https://www.youtube.com/playlist?list=PLKGiH5V9SS1hUz5Jh_35oTFM4wPZYA4sT',
    playlist_id: 'PLKGiH5V9SS1hUz5Jh_35oTFM4wPZYA4sT',
    channel_name: 'ESP32 Tutorial Series',
    channel_url: 'https://www.youtube.com/playlist?list=PLKGiH5V9SS1hUz5Jh_35oTFM4wPZYA4sT',
    course_id: 'az-c13',
    category: 'ESP32 & Embedded Systems',
    difficulty_level: 'Beginner',
    language: 'en',
    duration: 'Playlist',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Structured ESP32 beginner-to-project video series covering GPIO, PWM, sensors, Wi-Fi, and IoT.',
    learning_objectives: ['Set up ESP32 in Arduino IDE', 'Build GPIO, PWM, and sensor projects'],
    source_type: 'Engineering educator',
    resource_kind: 'playlist',
  },
  {
    video_id: 'seed-esp32-08',
    title: 'DroneBot Workshop – ESP32, Arduino, Sensors & Robotics',
    youtube_url: 'https://www.youtube.com/@DroneBotWorkshop',
    channel_name: 'DroneBot Workshop',
    channel_url: 'https://www.youtube.com/@DroneBotWorkshop',
    course_id: 'az-c13',
    category: 'ESP32 & Embedded Systems',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Channel',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Practical bench demonstrations of ESP32, I2C/SPI sensors, motor drivers, LoRa, and microcontrollers.',
    learning_objectives: ['Wire and debug sensors with ESP32', 'Implement motor control and wireless telemetry'],
    source_type: 'Technical demonstration',
    resource_kind: 'channel',
  },
  {
    video_id: 'seed-esp32-09',
    title: 'Arduino Official Channel',
    youtube_url: 'https://www.youtube.com/@arduino',
    channel_name: 'Arduino',
    channel_url: 'https://www.youtube.com/@arduino',
    course_id: 'az-c3',
    category: 'Embedded Systems',
    difficulty_level: 'Beginner',
    language: 'en',
    duration: 'Official Channel',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Official Arduino tutorials, IDE walkthroughs, hardware announcements, and embedded engineering projects.',
    learning_objectives: ['Use Arduino IDE and Serial Monitor', 'Build microcontroller prototypes'],
    source_type: 'Official manufacturer',
    resource_kind: 'channel',
  },
  {
    video_id: 'seed-esp32-10',
    title: 'Random Nerd Tutorials – ESP32 Guides & Projects',
    youtube_url: 'https://randomnerdtutorials.com/category/0-esp32/',
    channel_name: 'Random Nerd Tutorials',
    channel_url: 'https://randomnerdtutorials.com/category/0-esp32/',
    course_id: 'az-c13',
    category: 'ESP32 Practical Projects',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Reference Portal',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'Step-by-step ESP32 pinout guides, web servers, MQTT, deep sleep, OTA, and sensor tutorials.',
    learning_objectives: ['Follow verified ESP32 wiring and code guides', 'Deploy web server and MQTT dashboards'],
    source_type: 'Engineering educator',
    resource_kind: 'course_portal',
  },

  // IoT AND INDUSTRIAL IoT VIDEO RESOURCES
  {
    video_id: 'seed-iot-11',
    title: 'Node-RED Official Channel – IoT Flows & Dashboards',
    youtube_url: 'https://www.youtube.com/@NodeRED',
    channel_name: 'Node-RED',
    channel_url: 'https://www.youtube.com/@NodeRED',
    course_id: 'az-c6',
    category: 'IoT & Industrial IoT',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Official Channel',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Official Node-RED visual programming tutorials for MQTT, HTTP APIs, Modbus gateways, and industrial dashboards.',
    learning_objectives: ['Build Node-RED telemetry flows', 'Connect MQTT brokers to dashboards'],
    source_type: 'Official manufacturer',
    resource_kind: 'channel',
  },
  {
    video_id: 'seed-iot-12',
    title: 'MQTT Complete Course Discovery (Mosquitto, Node-RED, ESP32)',
    youtube_url: 'https://www.youtube.com/results?search_query=MQTT+complete+course+Mosquitto+Node+RED+ESP32',
    channel_name: 'YouTube Discovery Search',
    channel_url: 'https://www.youtube.com/results?search_query=MQTT+complete+course+Mosquitto+Node+RED+ESP32',
    course_id: 'az-c6',
    category: 'IoT & Industrial IoT',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Curated Seed',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'Discovery search URL for MQTT broker architecture, Mosquitto setup, QoS levels, and ESP32 integration.',
    learning_objectives: ['Discover MQTT + Mosquitto + ESP32 lectures', 'Select and verify an individual lesson'],
    source_type: 'Engineering educator',
    resource_kind: 'discovery_search',
  },
  {
    video_id: 'seed-iot-13',
    title: 'The Things Network – LoRaWAN Official Channel',
    youtube_url: 'https://www.youtube.com/@TheThingsNetwork',
    channel_name: 'The Things Network',
    channel_url: 'https://www.youtube.com/@TheThingsNetwork',
    course_id: 'az-c5',
    category: 'Industrial Communication & LoRaWAN',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: 'Official Channel',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Official LoRaWAN gateway configuration, OTAA/ABP device provisioning, ChirpStack/TTS, and long-range IoT.',
    learning_objectives: ['Configure LoRaWAN gateways and nodes', 'Understand LoRaWAN security and ADR'],
    source_type: 'Official manufacturer',
    resource_kind: 'channel',
  },
  {
    video_id: 'seed-iot-14',
    title: 'RS485 & Modbus RTU Complete Tutorial Discovery',
    youtube_url: 'https://www.youtube.com/results?search_query=RS485+Modbus+RTU+complete+tutorial+industrial+IoT',
    channel_name: 'YouTube Discovery Search',
    channel_url: 'https://www.youtube.com/results?search_query=RS485+Modbus+RTU+complete+tutorial+industrial+IoT',
    course_id: 'az-c5',
    category: 'Industrial Communication Protocols',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Curated Seed',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'Discovery search URL for RS485 differential signalling, Modbus RTU frames, CRC-16, and industrial instrumentation.',
    learning_objectives: ['Discover RS485 & Modbus RTU tutorials', 'Verify and attach specific lessons'],
    source_type: 'Technical demonstration',
    resource_kind: 'discovery_search',
  },
  {
    video_id: 'seed-iot-15',
    title: 'Industrial IoT Architecture (MQTT & OPC UA) Discovery',
    youtube_url: 'https://www.youtube.com/results?search_query=Industrial+IoT+architecture+MQTT+OPC+UA+complete+course',
    channel_name: 'YouTube Discovery Search',
    channel_url: 'https://www.youtube.com/results?search_query=Industrial+IoT+architecture+MQTT+OPC+UA+complete+course',
    course_id: 'az-c6',
    category: 'Industrial IoT',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Curated Seed',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'Discovery search URL for IIoT edge-to-cloud architectures, MQTT Sparkplug B, and OPC UA.',
    learning_objectives: ['Explore IIoT MQTT and OPC UA architectures'],
    source_type: 'Engineering educator',
    resource_kind: 'discovery_search',
  },

  // ROBOTICS VIDEO RESOURCES
  {
    video_id: 'seed-rob-16',
    title: 'NPTEL – Introduction to Robotics',
    youtube_url: 'https://www.youtube.com/watch?v=P_PP76flZfw',
    youtube_video_id: 'P_PP76flZfw',
    thumbnail_url: 'https://i.ytimg.com/vi/P_PP76flZfw/hqdefault.jpg',
    channel_name: 'NPTEL / IIT',
    channel_url: 'https://www.youtube.com/watch?v=P_PP76flZfw',
    course_id: 'az-c9',
    category: 'Robotics Engineering',
    difficulty_level: 'Beginner',
    language: 'en',
    duration: 'Lecture',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Verified NPTEL lecture introducing robotics fundamentals, kinematics, actuators, and industrial manipulators.',
    learning_objectives: ['Understand robot anatomy and degrees of freedom', 'Learn coordinate frames and kinematics'],
    source_type: 'NPTEL',
    resource_kind: 'video',
  },
  {
    video_id: 'seed-rob-17',
    title: 'NPTEL IIT Madras – Complete Introduction to Robotics',
    youtube_url: 'https://nptel.ac.in/courses/107106090',
    channel_name: 'NPTEL IIT Madras',
    channel_url: 'https://nptel.ac.in/courses/107106090',
    course_id: 'az-c9',
    category: 'Robotics Engineering',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: 'Full Course Portal',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Official NPTEL IIT Madras robotics course covering forward/inverse kinematics, dynamics, and trajectory planning.',
    learning_objectives: ['Master Denavit-Hartenberg parameters', 'Compute forward and inverse kinematics'],
    source_type: 'University',
    resource_kind: 'course_portal',
  },
  {
    video_id: 'seed-rob-18',
    title: 'NPTEL IIT Bombay – Robotics',
    youtube_url: 'https://nptel.ac.in/courses/112101099',
    channel_name: 'NPTEL IIT Bombay',
    channel_url: 'https://nptel.ac.in/courses/112101099',
    course_id: 'az-c9',
    category: 'Robotics Engineering',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: 'Full Course Portal',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Official NPTEL IIT Bombay robotics course covering manipulators, sensors, actuators, and robot control.',
    learning_objectives: ['Analyze manipulator dynamics and PID control'],
    source_type: 'University',
    resource_kind: 'course_portal',
  },
  {
    video_id: 'seed-rob-19',
    title: 'NPTEL IIT Kharagpur – Robotics',
    youtube_url: 'https://nptel.ac.in/courses/112105249',
    channel_name: 'NPTEL IIT Kharagpur',
    channel_url: 'https://nptel.ac.in/courses/112105249',
    course_id: 'az-c9',
    category: 'Robotics Engineering',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: 'Full Course Portal',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Official NPTEL IIT Kharagpur robotics curriculum covering spatial transformations, kinematics, and motion planning.',
    learning_objectives: ['Apply spatial transformations and Jacobian analysis'],
    source_type: 'University',
    resource_kind: 'course_portal',
  },
  {
    video_id: 'seed-rob-20',
    title: 'The Construct – ROS and ROS 2 Official Channel',
    youtube_url: 'https://www.youtube.com/@TheConstruct',
    channel_name: 'The Construct',
    channel_url: 'https://www.youtube.com/@TheConstruct',
    course_id: 'az-c9',
    category: 'ROS 2 & Advanced Robotics',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Channel',
    publication_date: 'Curated Seed',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Practical ROS 2 nodes, topics, services, URDF, TF, RViz, Gazebo simulation, Nav2, and MoveIt tutorials.',
    learning_objectives: ['Build ROS 2 nodes in Python/C++', 'Simulate robots in Gazebo & RViz'],
    source_type: 'Engineering educator',
    resource_kind: 'channel',
  },
  {
    video_id: 'seed-rob-21',
    title: 'ROS 2 Complete Beginner Course (Python & Gazebo) Discovery',
    youtube_url: 'https://www.youtube.com/results?search_query=ROS2+complete+beginner+course+Python+Gazebo',
    channel_name: 'YouTube Discovery Search',
    channel_url: 'https://www.youtube.com/results?search_query=ROS2+complete+beginner+course+Python+Gazebo',
    course_id: 'az-c9',
    category: 'ROS 2 & Advanced Robotics',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Curated Seed',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'Discovery search URL for ROS 2 Humble/Jazzy beginner courses using Python, URDF, and Gazebo.',
    learning_objectives: ['Discover ROS 2 + Gazebo beginner tutorials'],
    source_type: 'Engineering educator',
    resource_kind: 'discovery_search',
  },
  {
    video_id: 'seed-rob-22',
    title: 'Future Robotics: Humanoid Robotics & Embodied AI Discovery',
    youtube_url: 'https://www.youtube.com/results?search_query=humanoid+robotics+embodied+AI+robot+foundation+models',
    channel_name: 'YouTube Discovery Search',
    channel_url: 'https://www.youtube.com/results?search_query=humanoid+robotics+embodied+AI+robot+foundation+models',
    course_id: 'az-c14',
    category: 'Future Robotics & Physical AI',
    difficulty_level: 'Professional',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Curated Seed',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'Discovery search URL for humanoid robotics, embodied AI, Vision-Language-Action (VLA) models, and robot foundation models.',
    learning_objectives: ['Explore embodied AI and humanoid robotics research'],
    source_type: 'Research laboratory',
    resource_kind: 'discovery_search',
  },
];

const DB_STORAGE_KEY = 'ev_academy_video_db_v1';

export function loadAcademyVideoDatabase(): AcademyVideoRecord[] {
  if (typeof localStorage === 'undefined') return SEED_ACADEMY_VIDEOS;
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) return SEED_ACADEMY_VIDEOS;
    const custom = JSON.parse(raw) as AcademyVideoRecord[];
    const byId = new Map<string, AcademyVideoRecord>();
    for (const v of SEED_ACADEMY_VIDEOS) byId.set(v.video_id, v);
    for (const v of custom) byId.set(v.video_id, v);
    return Array.from(byId.values());
  } catch {
    return SEED_ACADEMY_VIDEOS;
  }
}

export function saveAcademyVideoDatabase(records: AcademyVideoRecord[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(records));
  } catch {
    /* ignore */
  }
}

export type AcademyVideoCategory = 'electronics' | 'robotics';

export interface CategoryVideoProgress {
  lastVideoId: string | null;
  completedIds: Record<string, boolean>;
  watchedPct: Record<string, number>;
  bookmarkedIds: Record<string, boolean>;
}

const CATEGORY_PROGRESS_KEY = 'ev_academy_category_progress_v1';
export const VIDEO_COMPLETION_THRESHOLD_PCT = 90;

export function partitionAcademyVideos(
  allRecords: AcademyVideoRecord[],
  roboticsRecords: AcademyVideoRecord[],
): { electronics: AcademyVideoRecord[]; robotics: AcademyVideoRecord[] } {
  const roboticsCourses = new Set(['az-c9', 'az-c14']);
  const electronics = allRecords.filter((v) => !roboticsCourses.has(v.course_id));
  const roboticsMap = new Map<string, AcademyVideoRecord>();
  for (const v of roboticsRecords) roboticsMap.set(v.video_id, v);
  for (const v of allRecords) {
    if (roboticsCourses.has(v.course_id) && !roboticsMap.has(v.video_id)) {
      roboticsMap.set(v.video_id, v);
    }
  }
  return { electronics, robotics: Array.from(roboticsMap.values()) };
}

export function getNextPlayableVideo(
  list: AcademyVideoRecord[],
  currentId: string,
): AcademyVideoRecord | null {
  const idx = list.findIndex((v) => v.video_id === currentId);
  if (idx < 0 || idx >= list.length - 1) return null;
  return list[idx + 1] ?? null;
}

export function getPrevPlayableVideo(
  list: AcademyVideoRecord[],
  currentId: string,
): AcademyVideoRecord | null {
  const idx = list.findIndex((v) => v.video_id === currentId);
  if (idx <= 0) return null;
  return list[idx - 1] ?? null;
}

export function applyWatchProgress(
  prev: CategoryVideoProgress,
  videoId: string,
  pct: number,
): CategoryVideoProgress {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const bestPct = Math.max(prev.watchedPct[videoId] ?? 0, clamped);
  const completed = prev.completedIds[videoId] || bestPct >= VIDEO_COMPLETION_THRESHOLD_PCT;
  return {
    ...prev,
    lastVideoId: videoId,
    watchedPct: { ...prev.watchedPct, [videoId]: bestPct },
    completedIds: completed ? { ...prev.completedIds, [videoId]: true } : prev.completedIds,
  };
}

const emptyCategoryProgress = (): CategoryVideoProgress => ({
  lastVideoId: null,
  completedIds: {},
  watchedPct: {},
  bookmarkedIds: {},
});

export function loadAllCategoryProgress(): Record<AcademyVideoCategory, CategoryVideoProgress> {
  const fallback: Record<AcademyVideoCategory, CategoryVideoProgress> = {
    electronics: emptyCategoryProgress(),
    robotics: emptyCategoryProgress(),
  };
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(CATEGORY_PROGRESS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Record<AcademyVideoCategory, CategoryVideoProgress>>;
    return {
      electronics: { ...emptyCategoryProgress(), ...parsed.electronics },
      robotics: { ...emptyCategoryProgress(), ...parsed.robotics },
    };
  } catch {
    return fallback;
  }
}

export function saveAllCategoryProgress(data: Record<AcademyVideoCategory, CategoryVideoProgress>): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(CATEGORY_PROGRESS_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

export function buildVideoRecordFromUrl(input: {
  url: string;
  title: string;
  channel_name: string;
  course_id: string;
  category: string;
  difficulty_level: LearningLevel;
  language: Lang;
  duration: string;
  source_type: VideoSourceType;
  captions_available: boolean;
  description: string;
}): { ok: true; record: AcademyVideoRecord } | { ok: false; error: string } {
  const trimmed = input.url.trim();
  if (!trimmed) return { ok: false, error: 'Please enter a YouTube URL or video ID.' };
  const vidId = parseYouTubeId(trimmed);
  const plId = parsePlaylistId(trimmed);

  let resource_kind: VideoResourceKind = 'video';
  if (vidId) {
    resource_kind = 'video';
  } else if (plId) {
    resource_kind = 'playlist';
  } else {
    return { ok: false, error: 'Could not extract a valid 11-character YouTube video ID or playlist ID.' };
  }

  if (!input.title.trim()) return { ok: false, error: 'Please enter the verified video title.' };

  const idKey = vidId ?? plId ?? String(Date.now());
  const record: AcademyVideoRecord = {
    video_id: `custom-${idKey}`,
    title: input.title.trim(),
    youtube_url: vidId ? `https://www.youtube.com/watch?v=${vidId}` : trimmed,
    youtube_video_id: vidId ?? undefined,
    playlist_id: plId ?? undefined,
    thumbnail_url: vidId ? `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg` : undefined,
    channel_name: input.channel_name.trim() || 'Engineering Educator',
    channel_url: trimmed,
    course_id: input.course_id,
    category: input.category,
    difficulty_level: input.difficulty_level,
    language: input.language,
    duration: input.duration.trim() || (plId ? 'Playlist' : 'Verified'),
    publication_date: new Date().toISOString().slice(0, 10),
    verification_status: 'verified',
    last_verified_at: new Date().toISOString().slice(0, 10),
    captions_available: input.captions_available,
    description: input.description.trim() || 'Verified engineering video resource.',
    learning_objectives: ['Watch and apply concepts in the Robotics & IoT Lab'],
    source_type: input.source_type,
    resource_kind,
  };
  return { ok: true, record };
}

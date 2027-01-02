import type { LearningLevel } from './coursesAZ';
import type { Lang } from './lessons';
import type { AcademyVideoRecord } from './videoAcademy';

export type RoboticsHubSectionId =
  | 'overview'
  | 'fundamentals'
  | 'hardware'
  | 'programming'
  | 'projects'
  | 'kinematics'
  | 'ros2'
  | 'industrial'
  | 'amr'
  | 'ai-ml'
  | 'humanoid'
  | 'future'
  | 'videos'
  | 'resources'
  | 'assessments';

export interface RoboticsHubSection {
  id: RoboticsHubSectionId;
  number: number;
  title: string;
  levelLabel: string;
  summary: string;
  topics: string[];
  recommendedCourseUrls?: Array<{ label: string; url: string; note: string }>;
}

export const ROBOTICS_HUB_SECTIONS: RoboticsHubSection[] = [
  {
    id: 'overview',
    number: 1,
    title: 'Robotics Overview',
    levelLabel: 'Pathway',
    summary: 'LEARN ROBOTICS → WATCH VIDEOS → UNDERSTAND HARDWARE → WRITE CODE → BUILD ROBOTS → SIMULATE → TEST → ADVANCE TO AI ROBOTICS.',
    topics: ['8-Level Engineering Pathway', 'Beginner to Professional Roadmap', 'Hardware + ROS 2 + Physical AI'],
  },
  {
    id: 'fundamentals',
    number: 2,
    title: 'Robotics Fundamentals',
    levelLabel: 'Level 1 · Beginner',
    summary: 'Core robot anatomy, joints, links, actuators, sensors, power supplies, and safety.',
    topics: [
      'Introduction to robotics', 'History of robotics', 'Types of robots', 'Robot anatomy',
      'Robot components', 'Degrees of freedom', 'Joints and links', 'Robot actuators',
      'Sensors', 'Controllers', 'Motors', 'Power supplies', 'Robot safety', 'Robotics applications',
    ],
    recommendedCourseUrls: [
      { label: 'NPTEL IIT Madras – Introduction to Robotics (43 lessons)', url: 'https://nptel.ac.in/courses/107106090', note: 'Fundamentals, transformations, kinematics & actuators' },
      { label: 'NPTEL IIT Kharagpur – Robotics (45 lessons)', url: 'https://nptel.ac.in/courses/112105249', note: 'Fundamentals, kinematics, dynamics, control, sensors & vision' },
    ],
  },
  {
    id: 'hardware',
    number: 3,
    title: 'Robotics Electronics & Hardware',
    levelLabel: 'Level 2 · Hardware',
    summary: 'Motors, H-bridges, encoders, LiDAR, IMU, microcontrollers, batteries, and power distribution.',
    topics: [
      'DC motors', 'Servo motors', 'Stepper motors', 'Motor drivers', 'H-bridge', 'Encoders',
      'IR sensors', 'Ultrasonic sensors', 'LiDAR', 'IMU', 'Accelerometers', 'Gyroscopes',
      'Microcontrollers', 'ESP32', 'Arduino', 'Raspberry Pi', 'Robot batteries', 'Power distribution', 'Wiring and connectors',
    ],
  },
  {
    id: 'programming',
    number: 4,
    title: 'Robot Programming',
    levelLabel: 'Level 3 · Firmware & Code',
    summary: 'C, C++, Python, Arduino/ESP32 firmware, GPIO, PWM, interrupts, UART/I2C/SPI, and control algorithms.',
    topics: [
      'C', 'C++', 'Python', 'Arduino programming', 'ESP32 programming', 'GPIO', 'PWM',
      'Interrupts', 'UART', 'I2C', 'SPI', 'Motor control', 'Encoder feedback', 'Sensor programming', 'Robot algorithms',
    ],
  },
  {
    id: 'projects',
    number: 5,
    title: 'Practical Robotics Projects',
    levelLabel: 'Level 4 · 15 Guided Builds',
    summary: '15 complete hardware and ROS 2 builds with BOM, wiring tables, GPIO maps, source code, testing, and troubleshooting.',
    topics: ['Line-following', 'Obstacle-avoidance', 'Bluetooth/Wi-Fi', '2WD/4WD', 'Robotic Arm', 'Pick-and-Place', 'Encoder', 'Voice', 'Vision', 'LiDAR', 'AMR', 'IoT', 'ROS 2'],
  },
  {
    id: 'kinematics',
    number: 6,
    title: 'Robot Kinematics & Control',
    levelLabel: 'Level 5 · Mathematics & Control',
    summary: 'Coordinate transforms, forward/inverse kinematics, DH convention, Jacobian, dynamics, trajectory planning, and PID.',
    topics: [
      'Coordinate systems', 'Translation and rotation', 'Homogeneous transformations', 'Robot joints and links',
      'Forward kinematics', 'Inverse kinematics', 'Denavit–Hartenberg convention', 'Jacobian',
      'Workspace', 'Robot dynamics', 'Trajectory planning', 'PID control', 'Motion control', 'Singularity', 'Force control',
    ],
    recommendedCourseUrls: [
      { label: 'NPTEL IIT Madras – Introduction to Robotics', url: 'https://www.nptel.ac.in/courses/107106090', note: 'Kinematics & transformations' },
      { label: 'NPTEL Advanced Robotics Kinematics & Control', url: 'https://www.nptel.ac.in/courses/112108298', note: 'Advanced dynamics & control' },
    ],
  },
  {
    id: 'ros2',
    number: 7,
    title: 'ROS 2 & Simulation',
    levelLabel: 'Level 6 · Middleware & Sim',
    summary: 'Ubuntu/Linux, ROS 2 nodes/topics/services/actions, URDF/Xacro, TF, RViz, Gazebo, ros2_control, SLAM, Nav2, and MoveIt 2.',
    topics: [
      'Linux and Ubuntu', 'ROS 2 installation', 'ROS 2 architecture', 'Nodes', 'Topics',
      'Publisher and subscriber', 'Services', 'Actions', 'Packages', 'Launch files',
      'URDF', 'Xacro', 'TF', 'RViz', 'Gazebo', 'ros2_control', 'SLAM', 'Nav2', 'MoveIt 2',
      'Robot simulation', 'Real hardware integration',
    ],
    recommendedCourseUrls: [
      { label: 'ROS 2 Full Course – AMR Mastery (40 lessons)', url: 'https://youtu.be/lXV-BoIzPHw', note: 'Linux, CAD, simulation, SLAM, Nav2 & hardware integration' },
      { label: 'MechaMind Labs Official Channel', url: 'https://www.youtube.com/@MechaMindLabs', note: 'AMR & ROS 2 engineering tutorials' },
    ],
  },
  {
    id: 'industrial',
    number: 8,
    title: 'Industrial Robotics',
    levelLabel: 'Level 7 · Factory Automation',
    summary: '6-axis arms, SCARA, Cartesian, Delta, cobots, grippers, machine vision, calibration, and cell commissioning.',
    topics: [
      'Industrial robot architecture', 'Robotic arms', 'SCARA robots', 'Cartesian robots', 'Delta robots',
      'Collaborative robots', 'Grippers', 'End effectors', 'Industrial robot programming', 'Robot safety',
      'Robot calibration', 'Machine vision', 'Industrial automation', 'Pick-and-place', 'Material handling', 'Robot commissioning',
    ],
    recommendedCourseUrls: [
      { label: 'NPTEL IIT Bombay – Robotics', url: 'https://www.nptel.ac.in/courses/112101099', note: 'Industrial manipulators & dynamics' },
      { label: 'NPTEL IIT Kharagpur – Robotics', url: 'https://www.nptel.ac.in/courses/112105249', note: 'Industrial arms, sensors & robot vision' },
    ],
  },
  {
    id: 'amr',
    number: 9,
    title: 'Autonomous Mobile Robots',
    levelLabel: 'AMR / AGV Fleet',
    summary: 'Differential drive odometry, LiDAR SLAM, costmaps, Nav2 path planning, obstacle avoidance, and fleet telemetry.',
    topics: ['AMR vs AGV', 'Differential Drive Kinematics', '2D/3D LiDAR SLAM', 'Nav2 Stack', 'Safety Laser Scanners'],
  },
  {
    id: 'ai-ml',
    number: 10,
    title: 'AI & ML for Robotics',
    levelLabel: 'Level 8 · Intelligent Perception',
    summary: 'Machine learning, deep learning, computer vision, reinforcement learning, and edge inference on Jetson/ESP32.',
    topics: ['Artificial intelligence', 'Machine learning', 'Deep learning', 'Computer vision', 'Reinforcement learning'],
  },
  {
    id: 'humanoid',
    number: 11,
    title: 'Humanoid Robotics',
    levelLabel: 'Level 8 · Bipedal & Manipulation',
    summary: 'Bipedal balance, whole-body control, dexterous robotic hands, tactile sensors, and human-robot interaction.',
    topics: ['Humanoid robots', 'Dexterous robotic hands', 'Tactile sensors', 'Whole-Body Control'],
  },
  {
    id: 'future',
    number: 12,
    title: 'Future Robotics & Physical AI',
    levelLabel: 'Level 8 · Frontier Research',
    summary: 'Embodied AI, VLA models, robot foundation models, soft/swarm robotics, drones, medical, agricultural & space robotics, and digital twins.',
    topics: [
      'Embodied AI', 'Vision-language-action models', 'Robot foundation models', 'Soft robotics',
      'Swarm robotics', 'Autonomous drones', 'Medical robotics', 'Agricultural robotics', 'Space robotics', 'Digital twins',
    ],
  },
  {
    id: 'videos',
    number: 13,
    title: 'Robotics Learning Videos',
    levelLabel: 'Curated Video Library',
    summary: '10-section curated robotics video library with verified NPTEL/ROS 2 lectures, channels, and discovery resources.',
    topics: ['Featured Courses', 'Beginner', 'Electronics', 'Programming', 'Projects', 'Kinematics', 'ROS 2', 'Industrial', 'AI & Future', 'Recently Added'],
  },
  {
    id: 'resources',
    number: 14,
    title: 'Robotics Resources & Documentation',
    levelLabel: 'References & Datasheets',
    summary: 'NPTEL course portals, official vendor channels, motor/driver datasheets, and ROS 2 documentation.',
    topics: ['NPTEL Portals', 'Espressif & Arduino Docs', 'Motor & Sensor Datasheets', 'ROS 2 Documentation'],
  },
  {
    id: 'assessments',
    number: 15,
    title: 'Robotics Assessments',
    levelLabel: 'Quizzes & Progress',
    summary: 'Track lesson completion, video progress, project milestones, and quiz scores across the Robotics Learning Hub.',
    topics: ['Core Lesson Progress', 'Quiz Scores', 'Project Completion', 'Recommended Next Lesson'],
  },
];

export interface HubRoboticsProject {
  id: string;
  number: number;
  title: string;
  level: LearningLevel;
  objective: string;
  explanation: string;
  components: Array<{ name: string; model: string; qty: number; note: string }>;
  wiringTable: Array<{ from: string; to: string; signal: string }>;
  pinConfig: string[];
  code: string;
  codeExplanation: string;
  testingSteps: string[];
  expectedResult: string;
  troubleshooting: string[];
  safety: string;
  improvements: string[];
  videoUrl: string;
}

const makeProject = (
  number: number,
  title: string,
  level: LearningLevel,
  objective: string,
  sensor: string,
  pins: string[],
  code: string,
  videoUrl: string,
): HubRoboticsProject => ({
  id: `rob-hub-p${String(number).padStart(2, '0')}`,
  number,
  title,
  level,
  objective,
  explanation: `${title} demonstrates closed-loop robotics sensing, actuation, and deterministic control using ${sensor} and hardware PWM/driver stages.`,
  components: [
    { name: 'Microcontroller', model: 'ESP32 DevKit V1 / Arduino Uno', qty: 1, note: 'Main compute & PWM controller' },
    { name: 'Motor Driver', model: 'L298N / TB6612FNG Dual H-Bridge', qty: 1, note: 'Isolates logic from motor current' },
    { name: 'Primary Sensor / Module', model: sensor, qty: 1, note: 'Primary feedback / command input' },
    { name: 'Power Supply', model: '2S Li-Ion 7.4V + 5V Buck', qty: 1, note: 'Common ground with logic' },
  ],
  wiringTable: [
    { from: 'Controller 5V/3.3V', to: 'Sensor VCC', signal: 'Regulated Logic Power' },
    { from: 'Controller GND', to: 'Driver GND & Battery -', signal: 'Common Ground Reference' },
    { from: pins[0] ?? 'GPIO 25', to: 'Driver IN1 / PWM', signal: 'Actuator Control' },
    { from: pins[1] ?? 'GPIO 34', to: 'Sensor OUT', signal: 'Sensor Feedback' },
  ],
  pinConfig: pins,
  code,
  codeExplanation: `Initializes ${sensor} on ${pins.join(', ')}, samples feedback in a non-blocking control loop, and drives the H-bridge / actuator outputs safely.`,
  testingSteps: [
    'Verify common ground and motor supply polarity with a multimeter before powering logic.',
    'Upload firmware and open Serial Monitor at 115200 baud.',
    'Test sensor readings with wheels elevated off the bench before floor testing.',
  ],
  expectedResult: `Serial Monitor logs live ${sensor} telemetry and actuators respond smoothly without brownout resets.`,
  troubleshooting: [
    'If controller resets when motors start, add a 470 µF decoupling capacitor across motor V+ and GND.',
    'If a wheel spins backward, swap its two motor leads at the H-bridge output terminal.',
  ],
  safety: 'Keep fingers clear of rotating wheels/gears; use a fuse or current-limited bench supply during initial bring-up.',
  improvements: ['Add PID closed-loop tuning', 'Stream live telemetry over MQTT or WebSocket to the Robotics & IoT Lab dashboard'],
  videoUrl,
});

export const HUB_ROBOTICS_PROJECTS: HubRoboticsProject[] = [
  makeProject(1, 'Line-Following Robot', 'Beginner', 'Track a high-contrast black line autonomously using dual IR reflectance sensors and differential drive.', 'TCRT5000 Dual IR Array', ['GPIO 34 (IR Left)', 'GPIO 35 (IR Right)', 'GPIO 25/26 (Left Motor)', 'GPIO 27/14 (Right Motor)'], `// ESP32 Line-Following Robot\nconst int IR_L=34, IR_R=35, L_PWM=25, R_PWM=27;\nvoid setup(){ Serial.begin(115200); pinMode(IR_L,INPUT); pinMode(IR_R,INPUT); }\nvoid loop(){ int l=digitalRead(IR_L), r=digitalRead(IR_R);\n  analogWrite(L_PWM, l ? 90 : 180); analogWrite(R_PWM, r ? 90 : 180); delay(15); }`, 'https://www.youtube.com/results?search_query=Arduino+robotics+complete+tutorial'),
  makeProject(2, 'Obstacle-Avoidance Robot', 'Beginner', 'Detect obstacles ahead with an HC-SR04 ultrasonic sensor and steer around them automatically.', 'HC-SR04 Ultrasonic Sensor', ['GPIO 5 (TRIG)', 'GPIO 18 (ECHO)', 'GPIO 25/26 (Motors L)', 'GPIO 27/14 (Motors R)'], `// HC-SR04 Obstacle Avoidance\nlong distCm(){ digitalWrite(5,LOW); delayMicroseconds(2); digitalWrite(5,HIGH); delayMicroseconds(10); digitalWrite(5,LOW);\n  return pulseIn(18,HIGH,25000)*0.034/2; }`, 'https://www.youtube.com/results?search_query=Arduino+robotics+complete+tutorial'),
  makeProject(3, 'Bluetooth-Controlled Robot', 'Beginner', 'Drive a differential-drive robot wirelessly over BLE / Bluetooth Serial commands.', 'ESP32 Built-in BLE / HC-05', ['UART RX/TX (HC-05) or BLE GATT', 'GPIO 25/26/27/14 (H-Bridge)'], `// Bluetooth Serial Drive\nvoid handleCmd(char c){ if(c=='F') forward(); else if(c=='L') turnLeft(); else if(c=='R') turnRight(); else stopMotors(); }`, 'https://www.youtube.com/results?search_query=ESP32+robotics+projects+tutorial'),
  makeProject(4, 'Wi-Fi-Controlled Robot', 'Intermediate', 'Control robot motion and inspect live status from a browser-hosted ESP32 web UI.', 'ESP32 Wi-Fi HTTP/WebSocket', ['ESP32 Wi-Fi SoftAP/STA', 'GPIO 25/26/27/14 (H-Bridge)'], `// ESP32 Wi-Fi Web Control Endpoint\nserver.on("/move", [](){ String dir=server.arg("d"); applyDrive(dir); server.send(200,"text/plain","OK"); });`, 'https://www.youtube.com/results?search_query=ESP32+robotics+projects+tutorial'),
  makeProject(5, 'Two-Wheel Differential Drive Robot', 'Beginner', 'Build and calibrate a 2WD chassis with caster wheel and differential speed steering.', '2WD Geared DC Motors + Caster', ['GPIO 25/26 (Left H-Bridge)', 'GPIO 27/14 (Right H-Bridge)'], `// Differential Drive Kinematics: vL = v - w*W/2, vR = v + w*W/2\nvoid driveTwist(float v, float w){ setLeft(v - w*0.09); setRight(v + w*0.09); }`, 'https://www.youtube.com/@DroneBotWorkshop'),
  makeProject(6, 'Four-Wheel Skid-Steer Robot', 'Intermediate', 'Coordinate four geared DC motors on a 4WD chassis using dual H-bridge channels.', '4WD Chassis + Dual TB6612FNG', ['GPIO 25/26 (Left Pair)', 'GPIO 27/14 (Right Pair)'], `// 4WD Skid-Steer Drive\nvoid set4WD(int leftPwm, int rightPwm){ driveLeftPair(leftPwm); driveRightPair(rightPwm); }`, 'https://www.youtube.com/@DroneBotWorkshop'),
  makeProject(7, '4-DOF Robotic Arm', 'Intermediate', 'Control a 4-DOF servo robotic arm with smooth interpolated joint trajectories.', 'MG996R / SG90 Servo Actuators + PCA9685', ['GPIO 21 (I2C SDA)', 'GPIO 22 (I2C SCL)', 'PCA9685 Ch 0–3'], `// Smooth Joint Interpolation\nfor(int a=cur; a!=target; a += (target>cur?1:-1)){ servoWrite(ch, a); delay(12); }`, 'https://nptel.ac.in/courses/107106090'),
  makeProject(8, 'Pick-and-Place Robot', 'Intermediate', 'Sequence base, shoulder, elbow, and gripper motions to pick and place workpieces.', '4-DOF Arm + IR Part Sensor', ['GPIO 21/22 (PCA9685 I2C)', 'GPIO 34 (Part Present IR)'], `// Pick-and-Place State Machine\nvoid pickAndPlace(){ moveSafe(); openGripper(); descend(); closeGripper(); lift(); moveDrop(); openGripper(); }`, 'https://www.youtube.com/results?search_query=industrial+robotic+arm+programming+training'),
  makeProject(9, 'Encoder-Based Odometry Robot', 'Intermediate', 'Measure wheel ticks via hardware interrupts and regulate speed using a PID loop.', 'Quadrature Wheel Encoders', ['GPIO 32/33 (Enc L)', 'GPIO 34/35 (Enc R)', 'GPIO 25/27 (PWM)'], `// Quadrature Interrupt ISR\nvoid IRAM_ATTR onEncL(){ ticksL += digitalRead(33) ? 1 : -1; }`, 'https://www.youtube.com/results?search_query=robot+motors+drivers+encoders+complete+tutorial'),
  makeProject(10, 'Voice-Controlled Robot', 'Intermediate', 'Trigger directional robot commands from speech recognition intents over serial/BLE.', 'Voice Recognition / Web Speech Bridge', ['UART/BLE Command Input', 'GPIO 25/26/27/14 (Motors)'], `// Voice Intent Parser\nif(cmd=="forward") drive(180,180); else if(cmd=="stop") drive(0,0);`, 'https://www.youtube.com/@EspressifSystems'),
  makeProject(11, 'Camera-Based Object Detection Robot', 'Advanced', 'Stream camera frames on ESP32-CAM or Raspberry Pi and track detected targets.', 'ESP32-CAM / Pi Camera + OpenCV', ['CSI / Camera DVP Pins', 'UART Link to Motor Controller'], `// Target Tracking Proportional Turn\nfloat errX = targetCenterX - frameCenterX; driveTwist(0.15, -0.004 * errX);`, 'https://www.youtube.com/results?search_query=AI+robotics+complete+course'),
  makeProject(12, 'LiDAR Mapping Robot', 'Advanced', 'Acquire 360-degree 2D laser scans over UART and publish /scan messages.', 'RPLIDAR A1 / YDLIDAR X2', ['UART2 RX=16 TX=17 (115200/256000)', 'PWM Motor Enable'], `// Publish LaserScan & Check Minimum Front Range\nfloat minFront = minRangeInSector(scan, -0.35, 0.35);`, 'https://youtu.be/lXV-BoIzPHw'),
  makeProject(13, 'Autonomous Mobile Robot (AMR)', 'Advanced', 'Combine wheel odometry, IMU, and LiDAR SLAM for autonomous point-to-point navigation.', 'LiDAR + IMU (MPU6050) + Encoders', ['I2C 21/22 (IMU)', 'UART 16/17 (LiDAR)', 'GPIO 32-35 (Encoders)'], `// Autonomous Goal Navigation Loop\nupdateOdometry(); fuseImuYaw(); followNavPath(waypoints);`, 'https://youtu.be/lXV-BoIzPHw'),
  makeProject(14, 'IoT-Connected Telemetry Robot', 'Intermediate', 'Publish robot battery voltage, pose, and obstacle distance over MQTT in real time.', 'ESP32 + MQTT + Voltage Divider', ['GPIO 36 (ADC Battery)', 'Wi-Fi MQTT Broker (1883/8883)'], `// Publish Robot Telemetry JSON\nmqtt.publish("robot/amr1/telemetry", "{\\"battV\\":7.8,\\"distCm\\":42}");`, 'https://www.youtube.com/@NodeRED'),
  makeProject(15, 'ROS 2 Differential-Drive Robot', 'Professional', 'Bridge micro-ROS / serial odometry to ROS 2 /cmd_vel, TF2, RViz, and Nav2.', 'Raspberry Pi 4/5 + ESP32 + LiDAR', ['USB Serial /dev/ttyUSB0 (115200)', 'ROS 2 /cmd_vel & /odom'], `// ROS 2 Twist Subscriber -> Wheel Velocities\nsubscription_ = create_subscription<geometry_msgs::msg::Twist>("/cmd_vel", 10, cb);`, 'https://www.youtube.com/watch?v=bDmjX1bXVk0&list=PL8MgID9MCju0GMQDTWzYmfiU3wY_Zdjl5'),
];

export type RoboticsVideoSectionId =
  | 'featured'
  | 'beginner'
  | 'electronics'
  | 'programming'
  | 'projects'
  | 'kinematics'
  | 'ros2'
  | 'industrial'
  | 'ai-future'
  | 'recent';

export interface RoboticsHubVideo extends AcademyVideoRecord {
  section: RoboticsVideoSectionId;
  video_type:
    | 'Individual video'
    | 'Playlist'
    | 'Complete course'
    | 'Project demonstration'
    | 'Official manufacturer tutorial'
    | 'University lecture'
    | 'Research explanation';
}

export const ROBOTICS_HUB_VIDEOS: RoboticsHubVideo[] = [
  // Section 1: Featured Robotics Courses
  {
    video_id: 'rh-feat-nptel-iitm',
    title: 'NPTEL IIT Madras – Complete Introduction to Robotics (43 Lessons)',
    youtube_url: 'https://nptel.ac.in/courses/107106090',
    channel_name: 'NPTEL IIT Madras',
    channel_url: 'https://nptel.ac.in/courses/107106090',
    course_id: 'az-c9',
    category: 'Robotics Fundamentals & Kinematics',
    difficulty_level: 'Beginner',
    language: 'en',
    duration: '43 Lessons',
    publication_date: 'NPTEL Official',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: '43 lessons covering robotics fundamentals, spatial transformations, kinematics, and actuators.',
    learning_objectives: ['Master robotics fundamentals, transformations & kinematics'],
    source_type: 'NPTEL',
    resource_kind: 'course_portal',
    section: 'featured',
    video_type: 'Complete course',
  },
  {
    video_id: 'rh-feat-nptel-iitkgp',
    title: 'NPTEL IIT Kharagpur – Robotics (45 Lessons)',
    youtube_url: 'https://nptel.ac.in/courses/112105249',
    channel_name: 'NPTEL IIT Kharagpur',
    channel_url: 'https://nptel.ac.in/courses/112105249',
    course_id: 'az-c9',
    category: 'Robotics & Machine Vision',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: '45 Lessons',
    publication_date: 'NPTEL Official',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: '45 lessons covering robot fundamentals, kinematics, dynamics, control, sensors, and robot vision.',
    learning_objectives: ['Understand dynamics, control, sensors, and vision'],
    source_type: 'NPTEL',
    resource_kind: 'course_portal',
    section: 'featured',
    video_type: 'Complete course',
  },
  {
    video_id: 'rh-feat-amr-mastery',
    title: 'ROS 2 Full Course – AMR Mastery (40 Lessons)',
    youtube_url: 'https://youtu.be/lXV-BoIzPHw',
    youtube_video_id: 'lXV-BoIzPHw',
    thumbnail_url: 'https://i.ytimg.com/vi/lXV-BoIzPHw/hqdefault.jpg',
    channel_name: 'MechaMind Labs',
    channel_url: 'https://www.youtube.com/@MechaMindLabs',
    course_id: 'az-c9',
    category: 'ROS 2 & Autonomous Mobile Robots',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: '40 Lessons',
    publication_date: 'Curated Verified',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Complete AMR workflow covering Linux, CAD, Gazebo simulation, SLAM, Nav2, and real hardware integration.',
    learning_objectives: ['Build & simulate an autonomous mobile robot with ROS 2 & Nav2'],
    source_type: 'Engineering educator',
    resource_kind: 'video',
    section: 'featured',
    video_type: 'Complete course',
  },

  // Section 2: Beginner Videos
  {
    video_id: 'rh-beg-nptel-intro',
    title: 'NPTEL – Introduction to Robotics (Lecture)',
    youtube_url: 'https://www.youtube.com/watch?v=P_PP76flZfw',
    youtube_video_id: 'P_PP76flZfw',
    thumbnail_url: 'https://i.ytimg.com/vi/P_PP76flZfw/hqdefault.jpg',
    channel_name: 'NPTEL / IIT',
    channel_url: 'https://www.youtube.com/watch?v=P_PP76flZfw',
    course_id: 'az-c9',
    category: 'Beginner Robotics',
    difficulty_level: 'Beginner',
    language: 'en',
    duration: 'Lecture',
    publication_date: 'NPTEL Official',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Foundational university lecture introducing robot anatomy, degrees of freedom, and actuation.',
    learning_objectives: ['Identify robot joints, links, and degrees of freedom'],
    source_type: 'University',
    resource_kind: 'video',
    section: 'beginner',
    video_type: 'University lecture',
  },

  // Section 3: Robotics Electronics
  {
    video_id: 'rh-elec-espressif',
    title: 'Espressif Systems – Official ESP32 Channel',
    youtube_url: 'https://www.youtube.com/@EspressifSystems',
    channel_name: 'Espressif Systems',
    channel_url: 'https://www.youtube.com/@EspressifSystems',
    course_id: 'az-c13',
    category: 'Robotics Electronics & Hardware',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Official Channel',
    publication_date: 'Vendor Official',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Official ESP32 hardware, GPIO, peripherals, and wireless telemetry engineering resources.',
    learning_objectives: ['Understand ESP32 hardware & power design for robotics'],
    source_type: 'Official manufacturer',
    resource_kind: 'channel',
    section: 'electronics',
    video_type: 'Official manufacturer tutorial',
  },
  {
    video_id: 'rh-elec-arduino',
    title: 'Arduino Official Channel',
    youtube_url: 'https://www.youtube.com/@arduino',
    channel_name: 'Arduino',
    channel_url: 'https://www.youtube.com/@arduino',
    course_id: 'az-c3',
    category: 'Robotics Electronics & Hardware',
    difficulty_level: 'Beginner',
    language: 'en',
    duration: 'Official Channel',
    publication_date: 'Vendor Official',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Official Arduino tutorials for motor control, sensors, and microcontroller robotics.',
    learning_objectives: ['Wire motors, drivers, and sensors to Arduino boards'],
    source_type: 'Official manufacturer',
    resource_kind: 'channel',
    section: 'electronics',
    video_type: 'Official manufacturer tutorial',
  },
  {
    video_id: 'rh-elec-disc',
    title: 'Robotics Electronics, Motors, Drivers & Sensors (YouTube Search)',
    youtube_url: 'https://www.youtube.com/results?search_query=robot+motors+drivers+encoders+complete+tutorial',
    channel_name: 'YouTube Search Resource',
    channel_url: 'https://www.youtube.com/results?search_query=robot+motors+drivers+encoders+complete+tutorial',
    course_id: 'az-c9',
    category: 'Robotics Electronics',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Discovery',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'YouTube search resource for DC/servo/stepper motors, H-bridges, and quadrature encoders.',
    learning_objectives: ['Discover hardware tutorials on motors & encoders'],
    source_type: 'Technical demonstration',
    resource_kind: 'discovery_search',
    section: 'electronics',
    video_type: 'Project demonstration',
  },

  // Section 4: Programming
  {
    video_id: 'rh-prog-cpp',
    title: 'C++ for Robotics Complete Course (YouTube Search)',
    youtube_url: 'https://www.youtube.com/results?search_query=C%2B%2B+for+robotics+complete+course',
    channel_name: 'YouTube Search Resource',
    channel_url: 'https://www.youtube.com/results?search_query=C%2B%2B+for+robotics+complete+course',
    course_id: 'az-c9',
    category: 'Robot Programming',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Discovery',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'YouTube search resource for modern C++ applied to ROS 2 nodes and embedded robotics.',
    learning_objectives: ['Apply C++ classes, callbacks & real-time control'],
    source_type: 'Engineering educator',
    resource_kind: 'discovery_search',
    section: 'programming',
    video_type: 'Individual video',
  },
  {
    video_id: 'rh-prog-py',
    title: 'Python for Robotics Complete Course (YouTube Search)',
    youtube_url: 'https://www.youtube.com/results?search_query=Python+for+robotics+complete+course',
    channel_name: 'YouTube Search Resource',
    channel_url: 'https://www.youtube.com/results?search_query=Python+for+robotics+complete+course',
    course_id: 'az-c9',
    category: 'Robot Programming',
    difficulty_level: 'Beginner',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Discovery',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'YouTube search resource for Python robotics programming, kinematics, and ROS 2.',
    learning_objectives: ['Program robot behaviors and kinematics in Python'],
    source_type: 'Engineering educator',
    resource_kind: 'discovery_search',
    section: 'programming',
    video_type: 'Individual video',
  },

  // Section 5: Practical Project Videos
  {
    video_id: 'rh-proj-arduino',
    title: 'Arduino & ESP32 Robotics Projects (YouTube Search)',
    youtube_url: 'https://www.youtube.com/results?search_query=ESP32+robotics+projects+tutorial',
    channel_name: 'YouTube Search Resource',
    channel_url: 'https://www.youtube.com/results?search_query=ESP32+robotics+projects+tutorial',
    course_id: 'az-c13',
    category: 'Practical Robotics Projects',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Discovery',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'YouTube search resource for line-following, obstacle-avoidance, and Wi-Fi/BLE ESP32 robot builds.',
    learning_objectives: ['Build & test practical ESP32/Arduino robots'],
    source_type: 'Technical demonstration',
    resource_kind: 'discovery_search',
    section: 'projects',
    video_type: 'Project demonstration',
  },

  // Section 6: Kinematics & Control
  {
    video_id: 'rh-kin-nptel',
    title: 'NPTEL Advanced Robot Kinematics & Control (112108298)',
    youtube_url: 'https://www.nptel.ac.in/courses/112108298',
    channel_name: 'NPTEL Official',
    channel_url: 'https://www.nptel.ac.in/courses/112108298',
    course_id: 'az-c9',
    category: 'Kinematics & Control',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: 'Full Course',
    publication_date: 'NPTEL Official',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Advanced NPTEL course covering DH parameters, Jacobian, singularities, dynamics, and force control.',
    learning_objectives: ['Derive forward/inverse kinematics and manipulator Jacobians'],
    source_type: 'University',
    resource_kind: 'course_portal',
    section: 'kinematics',
    video_type: 'University lecture',
  },

  // Section 7: ROS 2 & Simulation
  {
    video_id: 'rh-ros2-playlist',
    title: 'ROS 2 Complete Tutorial Playlist (MechaMind Labs)',
    youtube_url: 'https://www.youtube.com/watch?v=bDmjX1bXVk0&list=PL8MgID9MCju0GMQDTWzYmfiU3wY_Zdjl5',
    youtube_video_id: 'bDmjX1bXVk0',
    playlist_id: 'PL8MgID9MCju0GMQDTWzYmfiU3wY_Zdjl5',
    thumbnail_url: 'https://i.ytimg.com/vi/bDmjX1bXVk0/hqdefault.jpg',
    channel_name: 'MechaMind Labs',
    channel_url: 'https://www.youtube.com/@MechaMindLabs',
    course_id: 'az-c9',
    category: 'ROS 2 & Simulation',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: 'Playlist',
    publication_date: 'Curated Verified',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Structured ROS 2 playlist covering nodes, topics, services, URDF, TF, RViz, Gazebo, and Nav2.',
    learning_objectives: ['Build ROS 2 packages and simulate robots in Gazebo'],
    source_type: 'Engineering educator',
    resource_kind: 'video',
    section: 'ros2',
    video_type: 'Playlist',
  },
  {
    video_id: 'rh-ros2-mechamind',
    title: 'MechaMind Labs – Official ROS 2 & AMR Channel',
    youtube_url: 'https://www.youtube.com/@MechaMindLabs',
    channel_name: 'MechaMind Labs',
    channel_url: 'https://www.youtube.com/@MechaMindLabs',
    course_id: 'az-c9',
    category: 'ROS 2 & Simulation',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: 'Channel',
    publication_date: 'Curated Verified',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Official MechaMind Labs channel for autonomous mobile robot (AMR) engineering, SLAM, and Nav2.',
    learning_objectives: ['Deploy ROS 2 navigation stacks on real AMR hardware'],
    source_type: 'Engineering educator',
    resource_kind: 'channel',
    section: 'ros2',
    video_type: 'Complete course',
  },
  {
    video_id: 'rh-ros2-construct',
    title: 'The Construct – ROS & ROS 2 Channel',
    youtube_url: 'https://www.youtube.com/@TheConstruct',
    channel_name: 'The Construct',
    channel_url: 'https://www.youtube.com/@TheConstruct',
    course_id: 'az-c9',
    category: 'ROS 2 & Simulation',
    difficulty_level: 'Intermediate',
    language: 'en',
    duration: 'Channel',
    publication_date: 'Curated Verified',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'ROS 2, Gazebo, MoveIt 2, and industrial simulation tutorials.',
    learning_objectives: ['Simulate manipulators and mobile robots in ROS 2'],
    source_type: 'Engineering educator',
    resource_kind: 'channel',
    section: 'ros2',
    video_type: 'Individual video',
  },

  // Section 8: Industrial Robotics
  {
    video_id: 'rh-ind-iitb',
    title: 'NPTEL IIT Bombay – Industrial Robotics (112101099)',
    youtube_url: 'https://www.nptel.ac.in/courses/112101099',
    channel_name: 'NPTEL IIT Bombay',
    channel_url: 'https://www.nptel.ac.in/courses/112101099',
    course_id: 'az-c9',
    category: 'Industrial Robotics',
    difficulty_level: 'Professional',
    language: 'en',
    duration: 'Full Course',
    publication_date: 'NPTEL Official',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Industrial robotic arms, SCARA/Delta architectures, end effectors, and trajectory control.',
    learning_objectives: ['Analyze industrial robotic workcells and manipulators'],
    source_type: 'University',
    resource_kind: 'course_portal',
    section: 'industrial',
    video_type: 'University lecture',
  },
  {
    video_id: 'rh-ind-disc',
    title: 'Industrial Robotics & Arm Programming (YouTube Search)',
    youtube_url: 'https://www.youtube.com/results?search_query=industrial+robotics+complete+course',
    channel_name: 'YouTube Search Resource',
    channel_url: 'https://www.youtube.com/results?search_query=industrial+robotics+complete+course',
    course_id: 'az-c9',
    category: 'Industrial Robotics',
    difficulty_level: 'Professional',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Discovery',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'YouTube search resource for industrial robotic arm programming, cobots, and pick-and-place cells.',
    learning_objectives: ['Explore industrial robot commissioning workflows'],
    source_type: 'Technical demonstration',
    resource_kind: 'discovery_search',
    section: 'industrial',
    video_type: 'Project demonstration',
  },

  // Section 9: AI & Future Robotics
  {
    video_id: 'rh-ai-disc',
    title: 'AI Robotics, Embodied AI & VLA Models (YouTube Search)',
    youtube_url: 'https://www.youtube.com/results?search_query=robot+foundation+models+VLA+course',
    channel_name: 'YouTube Search Resource',
    channel_url: 'https://www.youtube.com/results?search_query=robot+foundation+models+VLA+course',
    course_id: 'az-c14',
    category: 'AI & Future Robotics',
    difficulty_level: 'Professional',
    language: 'en',
    duration: 'Discovery Search',
    publication_date: 'Discovery',
    verification_status: 'discovery',
    last_verified_at: '2027-01-01',
    captions_available: false,
    description: 'YouTube search resource for humanoid robotics, embodied AI, VLA models, and tactile sensing.',
    learning_objectives: ['Understand embodied AI and robot foundation models'],
    source_type: 'Research laboratory',
    resource_kind: 'discovery_search',
    section: 'ai-future',
    video_type: 'Research explanation',
  },

  // Section 10: Recently Added Videos
  {
    video_id: 'rh-rec-amr',
    title: 'AMR Mastery: Linux, Simulation, SLAM, Nav2 & Hardware Integration',
    youtube_url: 'https://youtu.be/lXV-BoIzPHw',
    youtube_video_id: 'lXV-BoIzPHw',
    thumbnail_url: 'https://i.ytimg.com/vi/lXV-BoIzPHw/hqdefault.jpg',
    channel_name: 'MechaMind Labs',
    channel_url: 'https://www.youtube.com/@MechaMindLabs',
    course_id: 'az-c9',
    category: 'ROS 2 & Autonomous Mobile Robots',
    difficulty_level: 'Advanced',
    language: 'en',
    duration: '40 Lessons',
    publication_date: '2027-01-01',
    verification_status: 'verified',
    last_verified_at: '2027-01-01',
    captions_available: true,
    description: 'Recently curated end-to-end AMR engineering course from CAD and Gazebo simulation to Nav2 on real hardware.',
    learning_objectives: ['Complete full AMR hardware + ROS 2 software integration'],
    source_type: 'Engineering educator',
    resource_kind: 'video',
    section: 'recent',
    video_type: 'Complete course',
  },
];

export const ROBOTICS_VIDEO_SECTIONS: Array<{ id: RoboticsVideoSectionId; title: string }> = [
  { id: 'featured', title: '1. Featured Robotics Courses' },
  { id: 'beginner', title: '2. Beginner Videos' },
  { id: 'electronics', title: '3. Robotics Electronics' },
  { id: 'programming', title: '4. Programming' },
  { id: 'projects', title: '5. Practical Project Videos' },
  { id: 'kinematics', title: '6. Kinematics & Control' },
  { id: 'ros2', title: '7. ROS 2 & Simulation' },
  { id: 'industrial', title: '8. Industrial Robotics' },
  { id: 'ai-future', title: '9. AI & Future Robotics' },
  { id: 'recent', title: '10. Recently Added Videos' },
];

import type { LearningLevel } from './coursesAZ';
import type { AcademyVideoRecord } from './videoAcademy';

const mkTeVideo = (
  youtube_video_id: string,
  title: string,
  channel_name: string,
  channel_url: string,
  course_id: string,
  category: string,
  difficulty_level: LearningLevel,
  description: string,
  module_id?: string,
  lesson_id?: string,
): AcademyVideoRecord => ({
  video_id: `te-${youtube_video_id}`,
  title,
  youtube_url: `https://www.youtube.com/watch?v=${youtube_video_id}`,
  youtube_video_id,
  thumbnail_url: `https://i.ytimg.com/vi/${youtube_video_id}/hqdefault.jpg`,
  channel_name,
  channel_url,
  course_id,
  module_id,
  lesson_id,
  category,
  difficulty_level,
  language: 'te',
  duration: 'Telugu Lesson',
  publication_date: 'Verified',
  verification_status: 'verified',
  last_verified_at: '2027-01-02',
  captions_available: false,
  description,
  learning_objectives: [`Learn ${title} with spoken Telugu explanation`],
  source_type: 'Engineering educator',
  resource_kind: 'video',
});

const TG_CH = 'https://www.youtube.com/@TechnicalGudachari';
const VE_CH = 'https://www.youtube.com/@VinayExplains';
const SVG_CH = 'https://www.youtube.com/@SVGrobotics/videos';
const RLR_CH = 'https://www.youtube.com/@rlrinventions/videos';
const TEL_CH = 'https://www.youtube.com/@TeluguExperimentsWithLokesh/videos';

export const TELUGU_ELECTRONICS_VIDEOS: AcademyVideoRecord[] = [
  // Level 01 & 02: Fundamentals & Components (Technical Gudachari + Vinay Explains)
  mkTeVideo('TrgzcNku0dM', 'Basic Electronics in Telugu (Components, Diodes, Transistors, MOSFETs)', 'Technical Gudachari', TG_CH, 'az-c2', 'Level 01–02 · Electronics Fundamentals', 'Beginner', 'తెలుగులో బేసిక్ ఎలక్ట్రానిక్స్: రెసిస్టర్లు, కెపాసిటర్లు, డయోడ్లు, ట్రాన్సిస్టర్లు, MOSFETలు.', 'elec-l01', 'elec-l01-intro'),
  mkTeVideo('O410rYr4KOM', 'What is Difference Between Voltage and EMF (Telugu)', 'Vinay Explains', VE_CH, 'az-c1', 'Level 01 · Electrical Fundamentals', 'Beginner', 'వోల్టేజ్ మరియు EMF మధ్య తేడాను తెలుగులో వివరణ.', 'elec-l01', 'elec-l01-voltage'),
  mkTeVideo('FNU7VYWgFB8', 'Difference Between Volts and Watts in Telugu', 'Vinay Explains', VE_CH, 'az-c1', 'Level 01 · Electrical Fundamentals', 'Beginner', 'వోల్ట్స్ మరియు వాట్స్ మధ్య తేడా (తెలుగు వివరణ).', 'elec-l01', 'elec-l01-power'),
  mkTeVideo('SrEwWiS-e-w', 'Why All Electronic Devices Work on DC Not on AC (Telugu)', 'Vinay Explains', VE_CH, 'az-c1', 'Level 01 · Electrical Fundamentals', 'Beginner', 'ఎలక్ట్రానిక్ పరికరాలు AC కంటే DC పై ఎందుకు పనిచేస్తాయి?', 'elec-l01', 'elec-l01-acdc'),
  mkTeVideo('75TbxbgYwGU', 'When Capacitor Stores More Energy: Series or Parallel (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 02 · Electronic Components', 'Beginner', 'కెపాసిటర్ సిరీస్ లేదా పారలల్‌లో ఎప్పుడు ఎక్కువ శక్తిని నిల్వ చేస్తుంది?', 'elec-l02', 'elec-l02-cap'),
  mkTeVideo('f24P2U4ymBc', 'Why Inductor Blocks AC and Capacitor Blocks DC (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 02 · Electronic Components', 'Beginner', 'ఇండక్టర్ AC ని, కెపాసిటర్ DC ని ఎందుకు బ్లాక్ చేస్తాయి?', 'elec-l02', 'elec-l02-ind'),
  mkTeVideo('Amz3gZV-j18', 'Difference Between Resistor and Transistor (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 02 · Electronic Components', 'Beginner', 'రెసిస్టర్ మరియు ట్రాన్సిస్టర్ మధ్య తేడా.', 'elec-l02', 'elec-l02-bjt'),

  // Level 03: Semiconductor Electronics
  mkTeVideo('zRoknd_ewqw', 'Why NPN Transistors Are Used Mostly Than PNP Transistors (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 03 · Semiconductor Electronics', 'Intermediate', 'PNP కంటే NPN ట్రాన్సిస్టర్లను ఎందుకు ఎక్కువగా ఉపయోగిస్తారు?', 'elec-l03', 'elec-l03-bjt'),
  mkTeVideo('8RXnfszIjag', "Why Semiconductors Do Not Obey Ohm's Law (Telugu)", 'Vinay Explains', VE_CH, 'az-c2', 'Level 03 · Semiconductor Electronics', 'Intermediate', 'సెమీకండక్టర్లు ఓమ్ నియమాన్ని ఎందుకు పాటించవు?', 'elec-l03', 'elec-l03-semi'),
  mkTeVideo('Bs6UAA8KyGY', 'Negative Resistance vs Positive Resistance Devices (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 03 · Semiconductor Electronics', 'Intermediate', 'నెగటివ్ రెసిస్టెన్స్ మరియు పాజిటివ్ రెసిస్టెన్స్ పరికరాలు.', 'elec-l03', 'elec-l03-char'),
  mkTeVideo('19UswOQYQzA', 'Electronic Devices and Circuits Concepts (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 03 · Semiconductor Electronics', 'Intermediate', 'ఎలక్ట్రానిక్ పరికరాలు మరియు సర్క్యూట్ల ముఖ్యమైన అంశాలు.', 'elec-l03', 'elec-l03-edc'),

  // Level 04: Analog Electronics & Communication (Vinay Explains)
  mkTeVideo('y8d--5fqrws', 'Analog Communication & Block Diagram in Telugu', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'అనలాగ్ సిగ్నల్స్ మరియు బ్లాక్ డయాగ్రమ్ వివరణ.', 'elec-l04', 'elec-l04-analog'),
  mkTeVideo('YLU-IO2n0pc', 'Message Signal and Carrier Signal in Telugu', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'మెసేజ్ సిగ్నల్ మరియు క్యారియర్ సిగ్నల్ వివరణ.', 'elec-l04', 'elec-l04-sig'),
  mkTeVideo('WTkJrQNRr4Q', 'What is Modulation in Analog Communication (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'మాడ్యులేషన్ అంటే ఏమిటి? తెలుగు వివరణ.', 'elec-l04', 'elec-l04-mod'),
  mkTeVideo('Ffqp1vhw6OI', 'Amplitude Modulation (DSBFC AM) in Telugu', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'యాంప్లిట్యూడ్ మాడ్యులేషన్ (DSBFC AM) వివరణ.', 'elec-l04', 'elec-l04-am'),
  mkTeVideo('oAEevXY07sk', 'Analog Communication Block Diagram & AM Signals (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'అనలాగ్ కమ్యూనికేషన్ బ్లాక్ డయాగ్రమ్ & AM సిగ్నల్స్.', 'elec-l04', 'elec-l04-blk'),
  mkTeVideo('aCS7RcJB2aE', 'Power of Amplitude Modulated Wave (DSBFC) in Telugu', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'AM తరంగం యొక్క పవర్ గణన.', 'elec-l04', 'elec-l04-pwr'),
  mkTeVideo('W0u8JQdTWY8', 'Types of Modulation Techniques in Telugu', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'వివిధ రకాల మాడ్యులేషన్ పద్ధతులు.', 'elec-l04', 'elec-l04-types'),
  mkTeVideo('Vk9ppmvRcd4', 'Modulation Index in Telugu', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'మాడ్యులేషన్ ఇండెక్స్ వివరణ.', 'elec-l04', 'elec-l04-idx'),
  mkTeVideo('WevLwTyGoFA', 'Mathematical Representation of AM Wave (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'AM తరంగం యొక్క గణిత సమీకరణం.', 'elec-l04', 'elec-l04-math'),
  mkTeVideo('qW2e8HeWUBI', 'AM Advantages, Disadvantages & Applications (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'DSBFC AM ఉపయోగాలు మరియు పరిమితులు.', 'elec-l04', 'elec-l04-app'),
  mkTeVideo('zCq_YICl3Co', 'DSBFC Power Calculations in Telugu', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Intermediate', 'DSBFC పవర్ లెక్కలు.', 'elec-l04', 'elec-l04-dsbfc'),
  mkTeVideo('yCfL4JUpT2U', 'Double Sideband Suppressed Carrier (DSBSC) in Telugu', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Advanced', 'DSBSC మాడ్యులేషన్ వివరణ.', 'elec-l04', 'elec-l04-dsbsc'),
  mkTeVideo('UkxldYvZKSU', 'Bandwidth of DSBSC Modulated Wave (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Advanced', 'DSBSC బ్యాండ్‌విడ్త్ వివరణ.', 'elec-l04', 'elec-l04-bw'),
  mkTeVideo('PlsCuc3OUMA', 'Power of DSBSC Modulated Wave (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Advanced', 'DSBSC పవర్ గణన.', 'elec-l04', 'elec-l04-dsbscpwr'),
  mkTeVideo('rd5gv4KMlkA', 'DSBSC Power & Bandwidth Calculations (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 04 · Analog Electronics', 'Advanced', 'DSBSC పవర్ & బ్యాండ్‌విడ్త్ పూర్తి లెక్కలు.', 'elec-l04', 'elec-l04-dsbsccalc'),

  // Level 05: Digital Electronics (Vinay Explains)
  mkTeVideo('XH3JLtKwoXA', 'Number Systems: Decimal, Binary, Octal & Hexadecimal (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 05 · Digital Electronics', 'Beginner', 'నెంబర్ సిస్టమ్స్: బైనరీ, డెసిమల్, ఆక్టల్ మరియు హెక్సాడెసిమల్.', 'elec-l05', 'elec-l05-num'),
  mkTeVideo('pTRfFy8IuRE', 'Number Conversions (Base Conversions) in Telugu', 'Vinay Explains', VE_CH, 'az-c2', 'Level 05 · Digital Electronics', 'Beginner', 'డెసిమల్ నుండి బైనరీ, ఆక్టల్, హెక్సాడెసిమల్ మార్పిడులు.', 'elec-l05', 'elec-l05-conv'),
  mkTeVideo('wTj_5PeORtU', 'Binary Arithmetic: Addition & Subtraction (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 05 · Digital Electronics', 'Beginner', 'బైనరీ కూడిక మరియు తీసివేత.', 'elec-l05', 'elec-l05-arith'),
  mkTeVideo('tACtOxUxlhI', "1's and 2's Complement, 9's and 10's Complement (Telugu)", 'Vinay Explains', VE_CH, 'az-c2', 'Level 05 · Digital Electronics', 'Intermediate', 'బైనరీ మరియు డెసిమల్ కాంప్లిమెంట్స్.', 'elec-l05', 'elec-l05-comp'),
  mkTeVideo('qFzULlO4DpM', "2's Complement Subtraction Problems (Telugu)", 'Vinay Explains', VE_CH, 'az-c2', 'Level 05 · Digital Electronics', 'Intermediate', "2's కాంప్లిమెంట్ తీసివేత ఉదాహరణలు.", 'elec-l05', 'elec-l05-sub'),
  mkTeVideo('_yY8uSGadro', 'Binary Codes & Types of Binary Codes (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 05 · Digital Electronics', 'Intermediate', 'బైనరీ కోడ్‌లు మరియు వాటి రకాలు.', 'elec-l05', 'elec-l05-codes'),
  mkTeVideo('6P_cyJB11Yg', 'Weighted Codes & BCD Codes (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 05 · Digital Electronics', 'Intermediate', 'వెయిటెడ్ కోడ్‌లు మరియు BCD కోడ్‌లు.', 'elec-l05', 'elec-l05-bcd'),
  mkTeVideo('k1vhj7r0efM', 'Logic Gates: AND, OR, NOT, NAND, NOR, XOR, XNOR (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 05 · Digital Electronics', 'Beginner', 'లాజిక్ గేట్లు మరియు ట్రూత్ టేబుల్స్.', 'elec-l05', 'elec-l05-gates'),
  mkTeVideo('OJn3iB6zHHA', 'Laws of Boolean Algebra & Expression Minimization (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 05 · Digital Electronics', 'Intermediate', 'బూలియన్ ఆల్జీబ్రా నియమాలు మరియు సూక్ష్మీకరణ.', 'elec-l05', 'elec-l05-bool'),
  mkTeVideo('C0DiH0WTQ3U', 'Combinational vs Sequential Logic Circuits (Telugu)', 'Vinay Explains', VE_CH, 'az-c2', 'Level 05 · Digital Electronics', 'Intermediate', 'కాంబినేషనల్ మరియు సీక్వెన్షియల్ లాజిక్ సర్క్యూట్ల తేడా.', 'elec-l05', 'elec-l05-comb'),

  // Level 07 & 08: Microcontrollers & Embedded Systems (SVG Robotics + Vinay Explains)
  mkTeVideo('rx-3L42YDZk', 'What is Arduino? | Arduino అంటే ఏమిటి? (Part 1 in Telugu)', 'SVG ROBOTICS & EMBEDDED SYSTEMS', SVG_CH, 'az-c3', 'Level 07 · Microcontrollers', 'Beginner', 'ఆర్డునో పరిచయం మరియు పిన్ వివరాలు తెలుగులో.', 'elec-l07', 'elec-l07-ard1'),
  mkTeVideo('2ImsWWixgDY', 'How to Install Arduino IDE | Arduino IDE ఎలా వాడాలి? (Part 2 Telugu)', 'SVG ROBOTICS & EMBEDDED SYSTEMS', SVG_CH, 'az-c3', 'Level 07 · Microcontrollers', 'Beginner', 'Arduino IDE ఇన్‌స్టాలేషన్ మరియు బోర్డ్ సెటప్.', 'elec-l07', 'elec-l07-ard2'),
  mkTeVideo('_VT5-E-m0mA', 'Arduino Uno Explained in Telugu', 'Vinay Explains', VE_CH, 'az-c3', 'Level 07 · Microcontrollers', 'Beginner', 'Arduino Uno ఆర్కిటెక్చర్ మరియు GPIO వివరణ.', 'elec-l07', 'elec-l07-uno'),

  // Level 16: Electronics Practical Projects in Telugu
  mkTeVideo('YVWtJ2tjH9w', 'Project: Arduino Program Structure & LED Blinking (తెలుగులో)', 'SVG ROBOTICS & EMBEDDED SYSTEMS', SVG_CH, 'az-c13', 'Level 16 · Electronics Practical Projects', 'Beginner', 'LED బ్లింకింగ్ ప్రాజెక్ట్ మరియు Arduino కోడ్ నిర్మాణం.', 'elec-l16', 'elec-proj-01'),
  mkTeVideo('WMP-MBNIUHY', 'Project: Control LED with Push Button Arduino (తెలుగులో)', 'SVG ROBOTICS & EMBEDDED SYSTEMS', SVG_CH, 'az-c13', 'Level 16 · Electronics Practical Projects', 'Beginner', 'పుష్ బటన్ ద్వారా LED నియంత్రణ.', 'elec-l16', 'elec-proj-02'),
  mkTeVideo('nWMJwE4aqZw', 'Project: Sequential LED Blinking Using Arduino (Telugu)', 'Vinay Explains', VE_CH, 'az-c13', 'Level 16 · Electronics Practical Projects', 'Beginner', 'వరుసగా LED లను బ్లింక్ చేసే ప్రాజెక్ట్.', 'elec-l16', 'elec-proj-03'),
  mkTeVideo('6Tri5So0s70', 'Project: Display Names on LCD Screen Using Arduino (Telugu)', 'Vinay Explains', VE_CH, 'az-c13', 'Level 16 · Electronics Practical Projects', 'Beginner', 'Arduino ద్వారా LCD స్క్రీన్‌పై టెక్స్ట్ ప్రదర్శన.', 'elec-l16', 'elec-proj-09'),
  mkTeVideo('Dp3CHMaL77U', 'Project: Smoke Detecting Device Using Arduino (Telugu)', 'Vinay Explains', VE_CH, 'az-c13', 'Level 16 · Electronics Practical Projects', 'Intermediate', 'Arduino మరియు గ్యాస్ సెన్సార్‌తో స్మోక్ డిటెక్టర్ ప్రాజెక్ట్.', 'elec-l16', 'elec-proj-10'),
  mkTeVideo('TigSC0CX7Fo', 'Project: Smart LPG Gas Monitoring System (Telugu)', 'Vinay Explains', VE_CH, 'az-c13', 'Level 16 · Electronics Practical Projects', 'Intermediate', 'స్మార్ట్ LPG గ్యాస్ లీకేజీ అలర్ట్ సిస్టమ్.', 'elec-l16', 'elec-proj-12'),
  mkTeVideo('nOPQxsMOcXk', 'Project: Vehicle Accident Alert System Using Eye Blink Sensor (Telugu)', 'Technical Gudachari', TG_CH, 'az-c13', 'Level 16 · Electronics Practical Projects', 'Intermediate', 'ఐ బ్లింక్ సెన్సార్‌తో వెహికల్ యాక్సిడెంట్ అలర్ట్ సిస్టమ్.', 'elec-l16', 'elec-proj-22'),
  mkTeVideo('xd-CdjUI03c', 'Project: Vehicle Theft Intimation Over SMS Using Fingerprint (Telugu)', 'Vinay Explains', VE_CH, 'az-c13', 'Level 16 · Electronics Practical Projects', 'Advanced', 'ఫింగర్‌ప్రింట్ మరియు GSM SMS తో వెహికల్ సెక్యూరిటీ ప్రాజెక్ట్.', 'elec-l16', 'elec-proj-20'),
  mkTeVideo('Qj8vkS16bmM', 'Project: ECE Embedded & IoT Project Demonstration (Telugu)', 'Vinay Explains', VE_CH, 'az-c13', 'Level 16 · Electronics Practical Projects', 'Intermediate', 'ECE ప్రాక్టికల్ ప్రాజెక్ట్ డెమాన్‌స్ట్రేషన్.', 'elec-l16', 'elec-proj-19'),
];

export const TELUGU_ROBOTICS_VIDEOS: AcademyVideoRecord[] = [
  mkTeVideo('BoSNX1ARJ9U', 'Obstacle Avoiding Robot Without Arduino in Telugu', 'Technical Gudachari', TG_CH, 'az-c9', 'Level 16 · Robotics Practical Projects', 'Beginner', 'Arduino లేకుండా IR సెన్సార్ మరియు మోటార్లతో Obstacle Avoiding Robot.', 'rob-l16', 'rob-hub-p02'),
  mkTeVideo('ctFuUbtzgZc', 'ESP32 Mecanum Wheel RC Car with Gaming Remote | ESP-NOW Robot (Telugu)', 'RLR Entertainments & Inventions', RLR_CH, 'az-c9', 'Level 07 & 16 · Mobile & Omni-Directional Robots', 'Intermediate', 'ESP32 మరియు ESP-NOW ప్రోటోకాల్‌తో Mecanum Wheel Omni-Directional రోబోట్.', 'rob-l07', 'rob-hub-p06'),
  mkTeVideo('QWxkTBqvkxU', 'Rope Climbing Robot | ESP8266 Web Control Robot | IoT Tutorial in Telugu', 'Telugu Experiments with Lokesh', TEL_CH, 'az-c9', 'Level 16 · IoT-Connected Robot', 'Intermediate', 'ESP8266 Wi-Fi వెబ్ కంట్రోల్‌తో రోప్ క్లైంబింగ్ IoT రోబోట్.', 'rob-l16', 'rob-hub-p14'),
];

export const TELUGU_DISCOVERY_RESOURCES: Array<{
  id: string;
  academy: 'electronics' | 'robotics';
  title: string;
  url: string;
  kind: 'Channel' | 'Discovery Search' | 'Course Reference';
}> = [
  { id: 'td-ch-1', academy: 'electronics', title: 'Technical Gudachari (Telugu Electronics Channel)', url: TG_CH, kind: 'Channel' },
  { id: 'td-ch-2', academy: 'electronics', title: 'Vinay Explains (Telugu ECE & Electronics Channel)', url: VE_CH, kind: 'Channel' },
  { id: 'td-ch-3', academy: 'electronics', title: 'SVG Robotics & Embedded Systems (Telugu)', url: SVG_CH, kind: 'Channel' },
  { id: 'td-ref-1', academy: 'electronics', title: 'Embedded Systems Full Course in Telugu (Lementro Reference)', url: 'https://lementro.com/courses/embedded-systems-full-course-in-telugu-iam7jk', kind: 'Course Reference' },
  { id: 'td-sr-1', academy: 'electronics', title: 'Search: Basic Electronics Complete Course Telugu', url: 'https://www.youtube.com/results?search_query=Basic+Electronics+Complete+Course+Telugu', kind: 'Discovery Search' },
  { id: 'td-sr-2', academy: 'electronics', title: 'Search: Power Electronics & SMPS Telugu', url: 'https://www.youtube.com/results?search_query=Power+Electronics+Telugu', kind: 'Discovery Search' },
  { id: 'td-sr-3', academy: 'electronics', title: 'Search: ESP32 & IoT Full Course Telugu', url: 'https://www.youtube.com/results?search_query=ESP32+Full+Course+Telugu', kind: 'Discovery Search' },
  { id: 'td-sr-4', academy: 'electronics', title: 'Search: RS485 Modbus & PLC SCADA Telugu', url: 'https://www.youtube.com/results?search_query=PLC+Programming+Telugu', kind: 'Discovery Search' },
  { id: 'td-sr-5', academy: 'electronics', title: 'Search: PCB Design KiCad Telugu', url: 'https://www.youtube.com/results?search_query=PCB+Design+Telugu', kind: 'Discovery Search' },

  { id: 'td-rob-1', academy: 'robotics', title: 'RLR Entertainments & Inventions (Telugu Robotics)', url: RLR_CH, kind: 'Channel' },
  { id: 'td-rob-2', academy: 'robotics', title: 'Telugu Experiments with Lokesh (Telugu Robotics & IoT)', url: TEL_CH, kind: 'Channel' },
  { id: 'td-rob-3', academy: 'robotics', title: 'SVG Robotics (Telugu Arduino & Robotics)', url: SVG_CH, kind: 'Channel' },
  { id: 'td-rob-sr-1', academy: 'robotics', title: 'Search: Robotics Fundamentals & Motors Telugu', url: 'https://www.youtube.com/results?search_query=Robotics+Complete+Course+Telugu', kind: 'Discovery Search' },
  { id: 'td-rob-sr-2', academy: 'robotics', title: 'Search: ROS 2, Gazebo & SLAM Robotics Telugu', url: 'https://www.youtube.com/results?search_query=ROS+2+Telugu', kind: 'Discovery Search' },
  { id: 'td-rob-sr-3', academy: 'robotics', title: 'Search: Robotic Arm, Kinematics & PID Control Telugu', url: 'https://www.youtube.com/results?search_query=PID+Control+Telugu', kind: 'Discovery Search' },
  { id: 'td-rob-sr-4', academy: 'robotics', title: 'Search: Computer Vision, AI & Humanoid Robotics Telugu', url: 'https://www.youtube.com/results?search_query=AI+Robotics+Telugu', kind: 'Discovery Search' },
];

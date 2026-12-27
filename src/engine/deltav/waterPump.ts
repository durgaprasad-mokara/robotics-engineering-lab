/**
 * Smart Water Tank Automation – ESP32 Automatic Water Pump Controller
 * Pure TypeScript simulation engine, Arduino .ino generator, 15-day lessons, and 12-case test suite.
 */

export interface PumpConfig {
  trigPin: number;
  echoPin: number;
  relayPin: number;
  emptyCm: number;
  fullCm: number;
  lowThresholdPct: number;
  highThresholdPct: number;
  relayActiveHigh: boolean;
  pollIntervalMs: number;
  maxRuntimeMs: number;
  minOffMs: number;
  ssid: string;
  apiToken: string;
}

export const DEFAULT_PUMP_CONFIG: PumpConfig = {
  trigPin: 18,
  echoPin: 19,
  relayPin: 27,
  emptyCm: 150,
  fullCm: 30,
  lowThresholdPct: 25,
  highThresholdPct: 90,
  relayActiveHigh: true,
  pollIntervalMs: 1000,
  maxRuntimeMs: 120_000,
  minOffMs: 5_000,
  ssid: 'YOUR_WIFI_NAME',
  apiToken: 'tank-local-1234',
};

export type PumpFault = 'NONE' | 'SENSOR_DISCONNECTED' | 'INVALID_ECHO' | 'MAX_RUNTIME_EXCEEDED' | 'HIGH_HIGH_CUTOFF';

export interface PumpState {
  nowMs: number;
  waterLevelPct: number; // physical tank level in simulator (0..100)
  measuredDistanceCm: number | null;
  calculatedLevelPct: number | null;
  pumping: boolean;
  relayPinHigh: boolean;
  mode: 'AUTO' | 'MANUAL_STOP';
  fault: PumpFault;
  faultMessage: string;
  pumpStartedAtMs: number | null;
  pumpStoppedAtMs: number | null;
  lastValidReadMs: number | null;
  wifiConnected: boolean;
  ipAddress: string;
  serialLog: string[];
}

export interface PumpStepInput {
  dtMs: number;
  echoUs: number; // 0 or >= 30000 means timeout/invalid
  sensorConnected: boolean;
  wifiConnected: boolean;
  highHighCutoff: boolean;
  outflowLpm?: number; // simulated tank drain rate
  inflowLpm?: number;  // simulated pump fill rate
}

export function echoUsToDistanceCm(echoUs: number): number | null {
  if (!Number.isFinite(echoUs) || echoUs <= 0 || echoUs >= 30_000) return null;
  return Number((echoUs / 58).toFixed(1));
}

export function distanceToLevelPct(distanceCm: number, emptyCm: number, fullCm: number): number {
  if (emptyCm <= fullCm) return 0;
  const raw = ((emptyCm - distanceCm) / (emptyCm - fullCm)) * 100;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function levelPctToEchoUs(levelPct: number, emptyCm: number, fullCm: number): number {
  const clamped = Math.max(0, Math.min(100, levelPct));
  const distCm = emptyCm - (clamped / 100) * (emptyCm - fullCm);
  return Math.round(distCm * 58);
}

export function createInitialPumpState(initialLevelPct = 50): PumpState {
  return {
    nowMs: 0,
    waterLevelPct: initialLevelPct,
    measuredDistanceCm: null,
    calculatedLevelPct: null,
    pumping: false,
    relayPinHigh: false,
    mode: 'AUTO',
    fault: 'NONE',
    faultMessage: '',
    pumpStartedAtMs: null,
    pumpStoppedAtMs: null,
    lastValidReadMs: null,
    wifiConnected: true,
    ipAddress: '192.168.1.42',
    serialLog: ['[00:00.0] Booting ESP32 Water Pump Controller (115200 baud)', '[00:00.2] Wi-Fi connected. IP: 192.168.1.42'],
  };
}

export function stepWaterPump(prev: PumpState, input: PumpStepInput, cfg: PumpConfig = DEFAULT_PUMP_CONFIG): PumpState {
  const nowMs = prev.nowMs + input.dtMs;
  const logs = [...prev.serialLog];
  const log = (msg: string) => {
    const sec = (nowMs / 1000).toFixed(1).padStart(6, '0');
    logs.push(`[${sec}s] ${msg}`);
    if (logs.length > 80) logs.shift();
  };

  let fault: PumpFault = prev.fault;
  let faultMessage = prev.faultMessage;
  let pumping = prev.pumping;
  let pumpStartedAtMs = prev.pumpStartedAtMs;
  let pumpStoppedAtMs = prev.pumpStoppedAtMs;
  let lastValidReadMs = prev.lastValidReadMs;

  if (prev.wifiConnected !== input.wifiConnected) {
    log(input.wifiConnected ? `Wi-Fi reconnected. IP: ${prev.ipAddress}` : 'Wi-Fi disconnected! Local control continues.');
  }

  // 1. Validate ultrasonic reading (timeout/disconnect NEVER treated as empty tank)
  const dist = input.sensorConnected ? echoUsToDistanceCm(input.echoUs) : null;
  let calcPct: number | null = prev.calculatedLevelPct;

  if (!input.sensorConnected) {
    if (fault !== 'SENSOR_DISCONNECTED') log('FAULT: JSN-SR04T sensor disconnected — Pump OFF');
    fault = 'SENSOR_DISCONNECTED';
    faultMessage = 'Sensor disconnected. Pump forced OFF for safety.';
    pumping = false;
  } else if (dist === null) {
    if (fault !== 'INVALID_ECHO') log('FAULT: Ultrasonic echo timeout / invalid reading — Pump OFF');
    fault = 'INVALID_ECHO';
    faultMessage = 'Invalid echo or 30,000 us timeout. Pump forced OFF (never assume empty tank).';
    pumping = false;
  } else {
    lastValidReadMs = nowMs;
    calcPct = distanceToLevelPct(dist, cfg.emptyCm, cfg.fullCm);
  }

  // 2. Independent high-high hardware cutoff
  if (input.highHighCutoff) {
    if (fault !== 'HIGH_HIGH_CUTOFF') log('FAULT: Independent High-High float cutoff triggered — Pump OFF');
    fault = 'HIGH_HIGH_CUTOFF';
    faultMessage = 'High-High safety cutoff active.';
    pumping = false;
  }

  // 3. Max continuous runtime protection
  if (pumping && pumpStartedAtMs !== null && nowMs - pumpStartedAtMs >= cfg.maxRuntimeMs) {
    log(`FAULT: Max pump runtime (${Math.round(cfg.maxRuntimeMs / 1000)}s) exceeded — Pump OFF`);
    fault = 'MAX_RUNTIME_EXCEEDED';
    faultMessage = 'Maximum continuous pump runtime exceeded. Acknowledge fault to resume.';
    pumping = false;
  }

  // 4. Hysteresis & Mode evaluation (only if no active fault and AUTO mode)
  if (fault === 'NONE' && prev.mode === 'AUTO' && calcPct !== null) {
    const offElapsed = pumpStoppedAtMs === null ? cfg.minOffMs : nowMs - pumpStoppedAtMs;
    if (!pumping && calcPct <= cfg.lowThresholdPct && offElapsed >= cfg.minOffMs) {
      pumping = true;
      pumpStartedAtMs = nowMs;
      log(`${calcPct}%: pump ON (dist ${dist} cm)`);
    } else if (pumping && calcPct >= cfg.highThresholdPct) {
      pumping = false;
      pumpStoppedAtMs = nowMs;
      pumpStartedAtMs = null;
      log(`${calcPct}%: pump off (dist ${dist} cm)`);
    }
  } else if (prev.mode === 'MANUAL_STOP' && pumping) {
    pumping = false;
    pumpStoppedAtMs = nowMs;
    pumpStartedAtMs = null;
    log('Manual STOP active — pump off');
  }

  if (!pumping && prev.pumping && pumpStoppedAtMs === null) {
    pumpStoppedAtMs = nowMs;
    pumpStartedAtMs = null;
  }

  // 5. Update physical simulated tank level
  const inflow = pumping ? (input.inflowLpm ?? 12) : 0;
  const outflow = input.outflowLpm ?? 0;
  const deltaPct = ((inflow - outflow) * (input.dtMs / 1000)) * 0.5;
  const nextLevel = Math.max(0, Math.min(100, Number((prev.waterLevelPct + deltaPct).toFixed(1))));

  const relayPinHigh = cfg.relayActiveHigh ? pumping : !pumping;

  return {
    ...prev,
    nowMs,
    waterLevelPct: nextLevel,
    measuredDistanceCm: dist,
    calculatedLevelPct: calcPct,
    pumping,
    relayPinHigh,
    fault,
    faultMessage,
    pumpStartedAtMs,
    pumpStoppedAtMs,
    lastValidReadMs,
    wifiConnected: input.wifiConnected,
    serialLog: logs,
  };
}

export function acknowledgePumpFault(state: PumpState): PumpState {
  return {
    ...state,
    fault: 'NONE',
    faultMessage: '',
    serialLog: [...state.serialLog, `[${(state.nowMs / 1000).toFixed(1).padStart(6, '0')}s] Fault acknowledged by operator.`],
  };
}

export function generateWaterPumpIno(cfg: PumpConfig = DEFAULT_PUMP_CONFIG): string {
  return `// Smart Water Tank Automation - ESP32 Automatic Water Pump Controller
// Framework: Arduino Core for ESP32 | Baud: 115200
#include <WiFi.h>
#include <WebServer.h>

const char* SSID = "${cfg.ssid}";
const char* PASS = "YOUR_WIFI_PASSWORD";
const char* API_TOKEN = "${cfg.apiToken}";

const int TRIG_PIN = ${cfg.trigPin};
const int ECHO_PIN = ${cfg.echoPin}; // Use 5V->3.3V divider if sensor ECHO is 5V!
const int RELAY_PIN = ${cfg.relayPin};
const bool RELAY_ACTIVE_HIGH = ${cfg.relayActiveHigh ? 'true' : 'false'};

float EMPTY_CM = ${cfg.emptyCm}.0;
float FULL_CM  = ${cfg.fullCm}.0;
const int LOW_THRESHOLD  = ${cfg.lowThresholdPct};
const int HIGH_THRESHOLD = ${cfg.highThresholdPct};
const unsigned long ECHO_TIMEOUT_US = 30000;
const unsigned long POLL_INTERVAL_MS = ${cfg.pollIntervalMs};
const unsigned long MAX_RUNTIME_MS = ${cfg.maxRuntimeMs};
const unsigned long MIN_OFF_MS = ${cfg.minOffMs};

WebServer server(80);
bool pumping = false;
bool autoMode = true;
bool faultActive = false;
String faultMsg = "";
float lastDistCm = -1.0;
int lastLevelPct = 0;
unsigned long lastPollMs = 0;
unsigned long pumpStartMs = 0;
unsigned long pumpStopMs = 0;

void applyRelay(bool on) {
  digitalWrite(RELAY_PIN, (RELAY_ACTIVE_HIGH ? on : !on) ? HIGH : LOW);
}

float readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  unsigned long dur = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  if (dur == 0 || dur >= ECHO_TIMEOUT_US) return -1.0;
  return dur / 58.0;
}

bool authorized() {
  return server.hasHeader("X-Auth-Token") && server.header("X-Auth-Token") == API_TOKEN;
}

void handleRoot() {
  String html = "<!doctype html><html><head><meta charset='utf-8'><title>ESP32 Water Tank</title>"
    "<style>body{font-family:sans-serif;max-width:480px;margin:20px auto;background:#0f172a;color:#f8fafc;padding:16px}"
    ".bar{height:24px;background:#1e293b;border-radius:6px;overflow:hidden}.fill{height:100%;background:#38bdf8}</style></head><body>"
    "<h2>ESP32 Water Tank Dashboard</h2><div id='st'>Loading...</div>"
    "<script>async function u(){let r=await fetch('/status');let j=await r.json();"
    "document.getElementById('st').innerHTML='<p>Level: <b>'+j.level+'%</b> ('+j.dist+' cm)</p>"
    "<div class=bar><div class=fill style=width:'+j.level+'%></div></div>"
    "<p>Pump: <b>'+(j.pump?'ON':'OFF')+'</b> | Mode: '+j.mode+' | Fault: '+(j.fault||'None')+'</p>';}"
    "u();setInterval(u,2000);</script></body></html>";
  server.send(200, "text/html", html);
}

void handleStatus() {
  String json = "{\\"level\\":" + String(lastLevelPct) + ",\\"dist\\":" + String(lastDistCm, 1) +
    ",\\"pump\\":" + String(pumping ? "true" : "false") +
    ",\\"mode\\":\\"" + String(autoMode ? "AUTO" : "MANUAL_STOP") + "\\"" +
    ",\\"fault\\":\\"" + faultMsg + "\\"}";
  server.send(200, "application/json", json);
}

void handleStop() {
  if (!authorized()) { server.send(401, "text/plain", "Unauthorized"); return; }
  autoMode = false; pumping = false; applyRelay(false);
  Serial.println("Manual STOP via web");
  server.send(200, "application/json", "{\\"ok\\":true}");
}

void handleAuto() {
  if (!authorized()) { server.send(401, "text/plain", "Unauthorized"); return; }
  autoMode = true; faultActive = false; faultMsg = "";
  Serial.println("AUTO mode resumed");
  server.send(200, "application/json", "{\\"ok\\":true}");
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(RELAY_PIN, OUTPUT);
  applyRelay(false);

  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(250); Serial.print("."); }
  Serial.print("\\nWi-Fi IP: "); Serial.println(WiFi.localIP());

  const char* hdrs[] = {"X-Auth-Token"};
  server.collectHeaders(hdrs, 1);
  server.on("/", HTTP_GET, handleRoot);
  server.on("/status", HTTP_GET, handleStatus);
  server.on("/pump/stop", HTTP_POST, handleStop);
  server.on("/pump/auto", HTTP_POST, handleAuto);
  server.begin();
}

void loop() {
  server.handleClient();
  unsigned long now = millis();
  if (now - lastPollMs < POLL_INTERVAL_MS) return;
  lastPollMs = now;

  float d = readDistanceCm();
  if (d < 0) {
    if (!faultActive) Serial.println("FAULT: Ultrasonic timeout — Pump OFF");
    faultActive = true; faultMsg = "Sensor timeout";
    pumping = false; applyRelay(false);
    return;
  }

  lastDistCm = d;
  int pct = constrain((int)(((EMPTY_CM - d) / (EMPTY_CM - FULL_CM)) * 100.0), 0, 100);
  lastLevelPct = pct;

  if (pumping && (now - pumpStartMs >= MAX_RUNTIME_MS)) {
    faultActive = true; faultMsg = "Max runtime exceeded";
    pumping = false; applyRelay(false);
    Serial.println("FAULT: Max runtime exceeded — Pump OFF");
    return;
  }

  if (!faultActive && autoMode) {
    if (!pumping && pct <= LOW_THRESHOLD && (now - pumpStopMs >= MIN_OFF_MS)) {
      pumping = true; pumpStartMs = now; applyRelay(true);
      Serial.printf("%d%%: pump ON\\n", pct);
    } else if (pumping && pct >= HIGH_THRESHOLD) {
      pumping = false; pumpStopMs = now; applyRelay(false);
      Serial.printf("%d%%: pump off\\n", pct);
    }
  }
}
`;
}

export const PUMP_WIRING_TABLE = [
  { esp32: 'GPIO 18', component: 'JSN-SR04T TRIG', note: '10 µs trigger pulse output (3.3V)' },
  { esp32: 'GPIO 19', component: 'JSN-SR04T ECHO', note: 'Use 1kΩ + 2kΩ voltage divider if sensor outputs 5V ECHO!' },
  { esp32: 'GPIO 27', component: '5V Relay IN', note: 'Verify active-HIGH vs active-LOW module polarity' },
  { esp32: '3V3 / 5V', component: 'Sensor VCC', note: 'Check exact JSN-SR04T revision (3.3V–5V vs 5V only)' },
  { esp32: 'GND', component: 'Common GND', note: 'Tie ESP32, sensor, and relay ground together' },
];

export interface PumpLesson {
  day: number;
  title: string;
  theory: string;
  practicalTask: string;
  quizQuestion: string;
  quizOptions: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export const PUMP_LESSONS: PumpLesson[] = [
  { day: 1, title: 'Project introduction', theory: 'Overview of Smart Water Tank Automation using ESP32, JSN-SR04T, relay, and Wi-Fi dashboard.', practicalTask: 'Review system block diagram and safety boundaries (12V DC test pump).', quizQuestion: 'Why use 12V DC instead of 230V AC for initial student testing?', quizOptions: ['Lower cost only', 'Safe extra-low voltage', 'Faster water flow', 'No ground needed'], correctIndex: 1 },
  { day: 2, title: 'ESP32 architecture', theory: 'ESP32 DevKit GPIOs, 3.3V logic limits, Wi-Fi radio, and hardware timers.', practicalTask: 'Identify GPIO 18, 19, 27, 3V3, and GND on ESP32 DevKit.', quizQuestion: 'What is the maximum safe GPIO input voltage on an ESP32?', quizOptions: ['12V', '5V', '3.3V (max ~3.6V)', '24V'], correctIndex: 2 },
  { day: 3, title: 'JSN-SR04T working principle', theory: 'Waterproof 40 kHz ultrasonic transducer, blind zone (~20–25 cm), and surface turbulence.', practicalTask: 'Inspect JSN-SR04T probe mounting at top of tank.', quizQuestion: 'Why must the sensor sit above the 25 cm blind zone?', quizOptions: ['To stay dry and read accurately', 'To increase Wi-Fi range', 'To save power', 'To reverse polarity'], correctIndex: 0 },
  { day: 4, title: 'Ultrasonic distance measurement', theory: '10 µs TRIG pulse, 30,000 µs timeout, and Distance = Echo_us / 58.', practicalTask: 'Test Echo durations 1740 µs (30 cm) and 8700 µs (150 cm).', quizQuestion: 'What distance corresponds to an echo duration of 5800 µs?', quizOptions: ['58 cm', '100 cm', '10 cm', '200 cm'], correctIndex: 1 },
  { day: 5, title: 'Relay module and switching', theory: 'Optocoupled relay coil, active-HIGH vs active-LOW trigger, NO/COM/NC contacts.', practicalTask: 'Toggle relay polarity in the simulator and observe GPIO 27.', quizQuestion: 'Which relay terminals close when the relay energizes?', quizOptions: ['COM and NC', 'COM and NO', 'VCC and GND', 'IN and GND'], correctIndex: 1 },
  { day: 6, title: 'Power supply and wiring', theory: 'Regulated 5V/12V supplies, voltage divider on ECHO, and common GND.', practicalTask: 'Verify 1kΩ + 2kΩ divider reduces 5V ECHO to 3.33V.', quizQuestion: 'What happens if 5V ECHO is wired directly to ESP32 GPIO 19?', quizOptions: ['Faster reading', 'Risk of damaging ESP32 GPIO', 'Higher water level', 'Nothing'], correctIndex: 1 },
  { day: 7, title: 'Arduino C++ programming', theory: 'Non-blocking millis() loop, pinMode, digitalWrite, pulseIn.', practicalTask: 'Inspect and download the generated .ino sketch.', quizQuestion: 'Why avoid long delay() calls inside loop()?', quizOptions: ['They block web server and safety checks', 'They erase flash', 'They break Serial', 'They lower voltage'], correctIndex: 0 },
  { day: 8, title: 'Sensor calibration', theory: 'EMPTY_CM = 150, FULL_CM = 30, and constrained 0–100% linear mapping.', practicalTask: 'Adjust EMPTY_CM and FULL_CM in the Calibration panel.', quizQuestion: 'With EMPTY_CM=150 and FULL_CM=30, what % is distance=90 cm?', quizOptions: ['25%', '50%', '75%', '90%'], correctIndex: 1 },
  { day: 9, title: 'Hysteresis control', theory: 'LOW_THRESHOLD = 25% ON, HIGH_THRESHOLD = 90% OFF, deadband prevents chatter.', practicalTask: 'Sweep tank level from 20% to 95% and watch Serial Monitor.', quizQuestion: 'At 60% tank level, what should the pump do?', quizOptions: ['Always turn ON', 'Always turn OFF', 'Keep its previous pumping state', 'Trigger fault'], correctIndex: 2 },
  { day: 10, title: 'Wi-Fi connection', theory: 'WiFi.begin(SSID, PASS), DHCP IP assignment, and offline resilience.', practicalTask: 'Toggle Wi-Fi disconnect fault and verify local pumping still works.', quizQuestion: 'Should automatic pump safety stop working if Wi-Fi drops?', quizOptions: ['Yes', 'No, local control must remain safe', 'Only at night', 'Only at 50%'], correctIndex: 1 },
  { day: 11, title: 'Web server', theory: 'WebServer on port 80, GET /, GET /status, POST /pump/stop, POST /pump/auto with token auth.', practicalTask: 'Test /pump/stop and /pump/auto in the live dashboard.', quizQuestion: 'Why protect POST /pump/stop with authentication or local trust?', quizOptions: ['Prevent unauthorized pump control', 'Speed up ultrasonic echo', 'Change baud rate', 'Reduce tank size'], correctIndex: 0 },
  { day: 12, title: 'Live dashboard', theory: 'Lightweight HTML + 2-second JavaScript fetch("/status") updates.', practicalTask: 'Observe live progress bar, pump status, and fault banner.', quizQuestion: 'What HTTP endpoint returns JSON tank telemetry?', quizOptions: ['GET /status', 'POST /reset', 'GET /echo', 'DELETE /tank'], correctIndex: 0 },
  { day: 13, title: 'Safety and fault handling', theory: 'Sensor timeout != empty tank, max runtime cutoff, min OFF time, hardware high-high float.', practicalTask: 'Trigger Sensor Disconnected and Max Runtime faults.', quizQuestion: 'How must the controller treat an ultrasonic timeout (0 µs)?', quizOptions: ['Assume tank is 0% and start pump', 'Trigger safe fault and turn pump OFF', 'Ignore forever', 'Restart Wi-Fi'], correctIndex: 1 },
  { day: 14, title: 'Complete project integration', theory: 'Combining 3D tank hardware, firmware, Wi-Fi dashboard, and safety interlocks.', practicalTask: 'Run full automatic fill cycle from 20% to 90%.', quizQuestion: 'What hardware backup prevents overflow if software hangs?', quizOptions: ['Higher baud rate', 'Independent high-high float cutoff switch', 'Longer USB cable', 'Smaller resistor'], correctIndex: 1 },
  { day: 15, title: 'Testing and troubleshooting', theory: 'Systematic 12-case validation checklist and field commissioning.', practicalTask: 'Execute all 12 automated tests in the Testing Dashboard.', quizQuestion: 'After a sensor fault is cleared, what is safest before auto-restarting?', quizOptions: ['Operator fault acknowledgement', 'Bypassing relay', 'Removing GND', 'Disabling timeout'], correctIndex: 0 },
];

export interface PumpTestCaseResult {
  id: number;
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
}

export function runPumpTestSuite(): PumpTestCaseResult[] {
  const results: PumpTestCaseResult[] = [];
  const cfg = DEFAULT_PUMP_CONFIG;

  // 1. Empty tank (0% -> 150 cm -> 8700 us)
  const s1 = stepWaterPump(createInitialPumpState(0), { dtMs: 6000, echoUs: 8700, sensorConnected: true, wifiConnected: true, highHighCutoff: false }, cfg);
  results.push({ id: 1, name: 'Empty tank (0%)', passed: s1.pumping && s1.calculatedLevelPct === 0, expected: 'Pump ON at 0%', actual: `Pump ${s1.pumping ? 'ON' : 'OFF'} at ${s1.calculatedLevelPct}%` });

  // 2. 25% tank level
  const s2 = stepWaterPump(createInitialPumpState(25), { dtMs: 6000, echoUs: levelPctToEchoUs(25, 150, 30), sensorConnected: true, wifiConnected: true, highHighCutoff: false }, cfg);
  results.push({ id: 2, name: '25% tank level (low threshold)', passed: s2.pumping, expected: 'Pump ON at <=25%', actual: `Pump ${s2.pumping ? 'ON' : 'OFF'} at ${s2.calculatedLevelPct}%` });

  // 3. 50% tank level (hysteresis holds previous state)
  const s3Off = stepWaterPump(createInitialPumpState(50), { dtMs: 6000, echoUs: levelPctToEchoUs(50, 150, 30), sensorConnected: true, wifiConnected: true, highHighCutoff: false }, cfg);
  const s3On = stepWaterPump({ ...createInitialPumpState(50), pumping: true, pumpStartedAtMs: 0 }, { dtMs: 1000, echoUs: levelPctToEchoUs(50, 150, 30), sensorConnected: true, wifiConnected: true, highHighCutoff: false }, cfg);
  results.push({ id: 3, name: '50% tank level (hysteresis)', passed: !s3Off.pumping && s3On.pumping, expected: 'Maintains OFF if OFF, ON if ON', actual: `From OFF->${s3Off.pumping ? 'ON' : 'OFF'}, From ON->${s3On.pumping ? 'ON' : 'OFF'}` });

  // 4. 90% tank level (high threshold)
  const s4 = stepWaterPump({ ...createInitialPumpState(90), pumping: true, pumpStartedAtMs: 0 }, { dtMs: 1000, echoUs: levelPctToEchoUs(90, 150, 30), sensorConnected: true, wifiConnected: true, highHighCutoff: false }, cfg);
  results.push({ id: 4, name: '90% tank level (high threshold)', passed: !s4.pumping, expected: 'Pump OFF at >=90%', actual: `Pump ${s4.pumping ? 'ON' : 'OFF'} at ${s4.calculatedLevelPct}%` });

  // 5. Full tank (100%)
  const s5 = stepWaterPump({ ...createInitialPumpState(100), pumping: true, pumpStartedAtMs: 0 }, { dtMs: 1000, echoUs: levelPctToEchoUs(100, 150, 30), sensorConnected: true, wifiConnected: true, highHighCutoff: false }, cfg);
  results.push({ id: 5, name: 'Full tank (100%)', passed: !s5.pumping && s5.calculatedLevelPct === 100, expected: 'Pump OFF at 100%', actual: `Pump ${s5.pumping ? 'ON' : 'OFF'} at ${s5.calculatedLevelPct}%` });

  // 6. Sensor disconnected
  const s6 = stepWaterPump({ ...createInitialPumpState(20), pumping: true, pumpStartedAtMs: 0 }, { dtMs: 1000, echoUs: 0, sensorConnected: false, wifiConnected: true, highHighCutoff: false }, cfg);
  results.push({ id: 6, name: 'Sensor disconnected', passed: !s6.pumping && s6.fault === 'SENSOR_DISCONNECTED', expected: 'Pump OFF + SENSOR_DISCONNECTED', actual: `Pump ${s6.pumping ? 'ON' : 'OFF'}, fault=${s6.fault}` });

  // 7. Invalid echo (30,000 us timeout)
  const s7 = stepWaterPump({ ...createInitialPumpState(20), pumping: true, pumpStartedAtMs: 0 }, { dtMs: 1000, echoUs: 30000, sensorConnected: true, wifiConnected: true, highHighCutoff: false }, cfg);
  results.push({ id: 7, name: 'Invalid echo (timeout)', passed: !s7.pumping && s7.fault === 'INVALID_ECHO', expected: 'Pump OFF + INVALID_ECHO', actual: `Pump ${s7.pumping ? 'ON' : 'OFF'}, fault=${s7.fault}` });

  // 8. Pump maximum runtime exceeded
  const s8 = stepWaterPump({ ...createInitialPumpState(40), pumping: true, pumpStartedAtMs: 0, nowMs: 0 }, { dtMs: cfg.maxRuntimeMs, echoUs: levelPctToEchoUs(40, 150, 30), sensorConnected: true, wifiConnected: true, highHighCutoff: false }, cfg);
  results.push({ id: 8, name: 'Pump maximum runtime exceeded', passed: !s8.pumping && s8.fault === 'MAX_RUNTIME_EXCEEDED', expected: 'Pump OFF + MAX_RUNTIME_EXCEEDED', actual: `Pump ${s8.pumping ? 'ON' : 'OFF'}, fault=${s8.fault}` });

  // 9. Wi-Fi disconnected
  const s9 = stepWaterPump(createInitialPumpState(20), { dtMs: 6000, echoUs: levelPctToEchoUs(20, 150, 30), sensorConnected: true, wifiConnected: false, highHighCutoff: false }, cfg);
  results.push({ id: 9, name: 'Wi-Fi disconnected', passed: s9.pumping && !s9.wifiConnected, expected: 'Local auto pump still works', actual: `WiFi=${s9.wifiConnected}, Pump=${s9.pumping ? 'ON' : 'OFF'}` });

  // 10. Manual stop
  const s10 = stepWaterPump({ ...createInitialPumpState(20), mode: 'MANUAL_STOP', pumping: true, pumpStartedAtMs: 0 }, { dtMs: 1000, echoUs: levelPctToEchoUs(20, 150, 30), sensorConnected: true, wifiConnected: true, highHighCutoff: false }, cfg);
  results.push({ id: 10, name: 'Manual stop', passed: !s10.pumping && s10.mode === 'MANUAL_STOP', expected: 'Pump stays OFF in MANUAL_STOP', actual: `Mode=${s10.mode}, Pump=${s10.pumping ? 'ON' : 'OFF'}` });

  // 11. System restart
  const s11 = createInitialPumpState(60);
  results.push({ id: 11, name: 'System restart', passed: !s11.pumping && s11.fault === 'NONE' && s11.mode === 'AUTO', expected: 'Safe OFF state, AUTO mode', actual: `Pump=${s11.pumping ? 'ON' : 'OFF'}, Mode=${s11.mode}` });

  // 12. Recovery after fault
  const faulted = stepWaterPump(createInitialPumpState(20), { dtMs: 1000, echoUs: 0, sensorConnected: false, wifiConnected: true, highHighCutoff: false }, cfg);
  const acked = acknowledgePumpFault(faulted);
  const recovered = stepWaterPump(acked, { dtMs: 6000, echoUs: levelPctToEchoUs(20, 150, 30), sensorConnected: true, wifiConnected: true, highHighCutoff: false }, cfg);
  results.push({ id: 12, name: 'Recovery after fault', passed: recovered.fault === 'NONE' && recovered.pumping, expected: 'Resumes AUTO after ack & valid echo', actual: `Fault=${recovered.fault}, Pump=${recovered.pumping ? 'ON' : 'OFF'}` });

  return results;
}

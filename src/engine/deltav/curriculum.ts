import type { DvCircuit, DvLab, DvLevel, DvMission, DvQuiz, DvQuizQuestion, DvRank } from './types';

export const DV_RANKS: DvRank[] = [
  { id: 'fresher', name: 'Fresher', minPoints: 0 },
  { id: 'lab-associate', name: 'Lab Associate', minPoints: 200 },
  { id: 'control-tech', name: 'Control Technician', minPoints: 500 },
  { id: 'auto-eng', name: 'Automation Engineer', minPoints: 1000 },
  { id: 'senior-eng', name: 'Senior Systems Engineer', minPoints: 2000 },
];

export function rankFor(points: number): { current: DvRank; next: DvRank | null; progressPct: number } {
  let current = DV_RANKS[0]!;
  for (const r of DV_RANKS) if (points >= r.minPoints) current = r;
  const idx = DV_RANKS.indexOf(current);
  const next = idx < DV_RANKS.length - 1 ? DV_RANKS[idx + 1]! : null;
  if (!next) return { current, next: null, progressPct: 100 };
  const span = next.minPoints - current.minPoints;
  return { current, next, progressPct: Math.min(100, Math.round(((points - current.minPoints) / span) * 100)) };
}

/** Pre-built DOL Motor Starter circuit (used for Live Mini Preview & Mission 16 / Free Lab starter). */
export const DOL_STARTER_CIRCUIT: DvCircuit = {
  components: [
    { uid: 'g1', componentId: 'supply-3ph', tag: 'G1', x: 40, y: 30, rotation: 0, state: { closed: true } },
    { uid: 'q1', componentId: 'mcb', tag: 'Q1', x: 190, y: 30, rotation: 0, state: { closed: true } },
    { uid: 'k1', componentId: 'contactor-k1', tag: 'K1', x: 310, y: 26, rotation: 0, state: {} },
    { uid: 'f1', componentId: 'overload-relay', tag: 'F1', x: 318, y: 150, rotation: 0, state: { tripped: false } },
    { uid: 'm1', componentId: 'motor-3ph', tag: 'M1', x: 314, y: 260, rotation: 0, state: {} },
    { uid: 's0', componentId: 'btn-stop', tag: 'S0', x: 500, y: 36, rotation: 0, state: { pressed: false } },
    { uid: 's1', componentId: 'btn-start', tag: 'S1', x: 500, y: 126, rotation: 0, state: { pressed: false } },
    { uid: 'h1', componentId: 'lamp-run', tag: 'H1', x: 600, y: 126, rotation: 0, state: {} },
    { uid: 'n1', componentId: 'neutral-bar', tag: 'X1', x: 500, y: 250, rotation: 0, state: {} },
  ],
  wires: [
    // 3-Phase Power: G1 -> Q1 -> K1 -> F1 -> M1
    { id: 'w1', fromUid: 'g1', fromTerminal: 'L1', toUid: 'q1', toTerminal: '1', color: 'R' },
    { id: 'w2', fromUid: 'g1', fromTerminal: 'L2', toUid: 'q1', toTerminal: '3', color: 'Y' },
    { id: 'w3', fromUid: 'g1', fromTerminal: 'L3', toUid: 'q1', toTerminal: '5', color: 'B' },
    { id: 'w4', fromUid: 'q1', fromTerminal: '2', toUid: 'k1', toTerminal: '1', color: 'R' },
    { id: 'w5', fromUid: 'q1', fromTerminal: '4', toUid: 'k1', toTerminal: '3', color: 'Y' },
    { id: 'w6', fromUid: 'q1', fromTerminal: '6', toUid: 'k1', toTerminal: '5', color: 'B' },
    { id: 'w7', fromUid: 'k1', fromTerminal: '2', toUid: 'f1', toTerminal: 'L1', color: 'R' },
    { id: 'w8', fromUid: 'k1', fromTerminal: '4', toUid: 'f1', toTerminal: 'L2', color: 'Y' },
    { id: 'w9', fromUid: 'k1', fromTerminal: '6', toUid: 'f1', toTerminal: 'L3', color: 'B' },
    { id: 'w10', fromUid: 'f1', fromTerminal: 'T1', toUid: 'm1', toTerminal: 'U1', color: 'R' },
    { id: 'w11', fromUid: 'f1', fromTerminal: 'T2', toUid: 'm1', toTerminal: 'V1', color: 'Y' },
    { id: 'w12', fromUid: 'f1', fromTerminal: 'T3', toUid: 'm1', toTerminal: 'W1', color: 'B' },
    // Control circuit: Q1(2) -> F1(95-96) -> S0(1-2) -> S1(3-4) // K1(13-14) -> K1(A1)
    { id: 'w13', fromUid: 'q1', fromTerminal: '2', toUid: 'f1', toTerminal: '95', color: 'CTRL' },
    { id: 'w14', fromUid: 'f1', fromTerminal: '96', toUid: 's0', toTerminal: '1', color: 'CTRL' },
    { id: 'w15', fromUid: 's0', fromTerminal: '2', toUid: 's1', toTerminal: '3', color: 'CTRL' },
    { id: 'w16', fromUid: 's0', fromTerminal: '2', toUid: 'k1', toTerminal: '13', color: 'CTRL' },
    { id: 'w17', fromUid: 's1', fromTerminal: '4', toUid: 'k1', toTerminal: 'A1', color: 'CTRL' },
    { id: 'w18', fromUid: 'k1', fromTerminal: '14', toUid: 'k1', toTerminal: 'A1', color: 'CTRL' },
    // Run Lamp H1 parallel to K1 coil
    { id: 'w19', fromUid: 'k1', fromTerminal: 'A1', toUid: 'h1', toTerminal: 'X1', color: 'CTRL' },
    // Neutral return
    { id: 'w20', fromUid: 'g1', fromTerminal: 'N', toUid: 'n1', toTerminal: 'N1', color: 'N' },
    { id: 'w21', fromUid: 'k1', fromTerminal: 'A2', toUid: 'n1', toTerminal: 'N2', color: 'N' },
    { id: 'w22', fromUid: 'h1', fromTerminal: 'X2', toUid: 'n1', toTerminal: 'N3', color: 'N' },
  ],
};

/** Simple 1-Phase Lamp & Switch circuit for Level 1 Mission 1-4 */
export const BASIC_LAMP_STARTER: DvCircuit = {
  components: [
    { uid: 'g1', componentId: 'supply-1ph', tag: 'G1', x: 60, y: 40, rotation: 0, state: { closed: true } },
    { uid: 'q1', componentId: 'mcb', tag: 'Q1', x: 200, y: 40, rotation: 0, state: { closed: true } },
    { uid: 's1', componentId: 'btn-start', tag: 'S1', x: 330, y: 46, rotation: 0, state: { pressed: false } },
    { uid: 'h1', componentId: 'lamp-run', tag: 'H1', x: 450, y: 48, rotation: 0, state: {} },
  ],
  wires: [
    { id: 'w1', fromUid: 'g1', fromTerminal: 'L', toUid: 'q1', toTerminal: '1', color: 'R' },
    { id: 'w2', fromUid: 'q1', fromTerminal: '2', toUid: 's1', toTerminal: '3', color: 'CTRL' },
    { id: 'w3', fromUid: 's1', fromTerminal: '4', toUid: 'h1', toTerminal: 'X1', color: 'CTRL' },
    { id: 'w4', fromUid: 'h1', fromTerminal: 'X2', toUid: 'g1', toTerminal: 'N', color: 'N' },
  ],
};

type MissionSeed = [string, string, string[], DvMission['validationType'], DvCircuit?];
type QuizSeed = [string, [string, string, string, string], 0 | 1 | 2 | 3, string];

function mkLevel(
  labId: string,
  levelNum: number,
  title: string,
  missionSeeds: MissionSeed[],
  quizTitle: string,
  quizSeeds: QuizSeed[],
  startMissionNum: { n: number },
): DvLevel {
  const levelId = `${labId}-l${levelNum}`;
  const missions: DvMission[] = missionSeeds.map(([mTitle, objective, req, valType, starter]) => {
    const num = startMissionNum.n++;
    return {
      id: `${labId}-m${num}`,
      number: num,
      title: mTitle,
      objective,
      requiredComponents: req,
      wiringInstructions: [
        `Place required components: ${req.join(', ')}.`,
        'Use Red/Yellow/Blue for 3-phase power, Black for Neutral, Green/Yellow for Earth, and Orange for Control wiring.',
        'Verify no direct phase-to-neutral or phase-to-phase short circuits exist.',
      ],
      simulationInstructions: [
        'Close the upstream MCB (Q1).',
        'Operate the control switch or pushbutton and observe energized wires and indicator/motor states.',
        'Use the Virtual Multimeter to verify 230V L-N / 415V L-L potentials.',
      ],
      expectedResult: objective,
      hint: `Check terminal labels on ${req[0] ?? 'the supply'} and confirm neutral return is connected.`,
      points: 20,
      validationType: valType,
      starterCircuit: starter,
    };
  });

  const questions: DvQuizQuestion[] = quizSeeds.map(([q, options, correctIndex, explanation], qi) => ({
    id: `${levelId}-q${qi + 1}`,
    question: q,
    options,
    correctIndex,
    explanation,
  }));

  const quiz: DvQuiz = {
    id: `${levelId}-quiz`,
    title: quizTitle,
    passScore: 60,
    questions,
  };

  return { id: levelId, number: levelNum, title, missions, quiz };
}

function buildLab1(): DvLab {
  const n = { n: 1 };
  const l1 = mkLevel('lab1', 1, 'Fundamentals', [
    ['Introduction to electrical circuits', 'Build a closed 1-phase lamp circuit and verify continuity.', ['supply-1ph', 'mcb', 'lamp-run'], 'continuity', BASIC_LAMP_STARTER],
    ['Switches and push buttons', 'Control an indicator lamp using a Green NO Start pushbutton.', ['supply-1ph', 'mcb', 'btn-start', 'lamp-run'], 'continuity', BASIC_LAMP_STARTER],
    ['MCB fundamentals', 'Protect a 1-phase circuit with an MCB and test switching ON/OFF.', ['supply-1ph', 'mcb', 'lamp-run'], 'continuity', BASIC_LAMP_STARTER],
    ['Basic wiring', 'Wire Phase (Red), Control (Orange), and Neutral (Black) cleanly to a pilot lamp.', ['supply-1ph', 'mcb', 'btn-start', 'lamp-run'], 'continuity'],
    ['Two-way staircase wiring', 'Wire a selector switch and lamp to demonstrate two-path lighting control.', ['supply-1ph', 'mcb', 'selector-switch', 'lamp-run'], 'continuity'],
  ], 'Level 1 Quiz: Fundamentals', [
    ['Which wire colour represents Neutral in Indian wiring conventions?', ['Red', 'Black', 'Orange', 'Green/Yellow'], 1, 'Neutral is Black, while R/Y/B phases are Red/Yellow/Blue and Earth is Green/Yellow.'],
    ['What does a Normally Open (NO) Start pushbutton (3–4) do when pressed?', ['Opens the circuit', 'Closes the circuit while held', 'Trips the MCB', 'Connects Earth to Neutral'], 1, 'NO contacts 3–4 close only while the button is pressed.'],
    ['Which standard covers MCBs for overcurrent protection?', ['IEC 60898', 'IEC 61008', 'IEC 81346', 'IEC 60034'], 0, 'IEC 60898 covers MCBs for overcurrent protection.'],
  ], n);

  const l2 = mkLevel('lab1', 2, 'Motor Control', [
    ['Introduction to contactors', 'Identify main poles (1-2, 3-4, 5-6) and coil terminals (A1-A2) on K1.', ['supply-1ph', 'contactor-k1'], 'components_only'],
    ['Contactor coil operation', 'Energize K1 coil A1–A2 via a Start pushbutton.', ['supply-1ph', 'mcb', 'btn-start', 'contactor-k1'], 'continuity'],
    ['NO and NC auxiliary contacts', 'Use K1 auxiliary NO (13–14) to light a Green Run lamp.', ['supply-1ph', 'mcb', 'btn-start', 'contactor-k1', 'lamp-run'], 'continuity'],
    ['Self-holding circuits', 'Wire K1 (13–14) in parallel with Start (3–4) so K1 stays latched after release.', ['supply-3ph', 'mcb', 'contactor-k1', 'btn-stop', 'btn-start', 'motor-3ph'], 'self_hold', DOL_STARTER_CIRCUIT],
    ['Jogging control', 'Configure momentary inching without latching self-hold.', ['supply-1ph', 'mcb', 'btn-start', 'contactor-k1'], 'continuity'],
    ['Two-place motor control', 'Wire two Stop (NC) buttons in series and two Start (NO) buttons in parallel.', ['supply-1ph', 'mcb', 'btn-stop', 'btn-start', 'contactor-k1'], 'components_only'],
    ['Motor sequencing', 'Use K1 auxiliary NO contact to permit K2 coil energization only after K1 pulls in.', ['supply-1ph', 'mcb', 'contactor-k1', 'contactor-k2'], 'components_only'],
    ['Timer operation', 'Wire an On-Delay Timer Relay (A1–A2, 15–18) to delay K2 energization.', ['supply-1ph', 'mcb', 'timer-relay', 'contactor-k1'], 'components_only'],
    ['Practical motor control circuit', 'Assemble a complete control + lamp panel with E-Stop and Stop NC.', ['supply-3ph', 'mcb', 'btn-estop', 'btn-stop', 'btn-start', 'contactor-k1', 'lamp-run'], 'self_hold', DOL_STARTER_CIRCUIT],
  ], 'Level 2 Quiz: Motor Control', [
    ['Which terminals on Contactor K1 are used for self-holding (latching)?', ['A1–A2', '13–14 (NO)', '21–22 (NC)', '1/L1–2/T1'], 1, 'Auxiliary NO contact 13–14 is wired in parallel with the Start button to hold the coil energized.'],
    ['Where should the Stop pushbutton (NC) be wired in a DOL control circuit?', ['In parallel with Start', 'In series before Start and self-hold', 'Across A1 and A2', 'On the Earth bar'], 1, 'Wiring Stop NC in series breaks both the Start and self-hold paths when pressed.'],
    ['What is the IEC 81346 letter prefix for contactors and relays?', ['Q', 'F', 'K', 'M'], 2, 'K designates relays and contactors in IEC 81346.'],
  ], n);

  const l3 = mkLevel('lab1', 3, 'Three-phase Motor Control', [
    ['Three-phase motor fundamentals', 'Connect a 3-phase 415V supply through MCB Q1 to a 3-phase induction motor.', ['supply-3ph', 'mcb', 'motor-3ph'], 'motor_run'],
    ['DOL starter', 'Build and run a complete Direct-On-Line (DOL) 3-phase motor starter.', ['supply-3ph', 'mcb', 'contactor-k1', 'overload-relay', 'btn-stop', 'btn-start', 'motor-3ph'], 'motor_run', DOL_STARTER_CIRCUIT],
    ['Thermal overload relay', 'Wire OLR 95–96 in series with the control circuit and test overload trip.', ['supply-3ph', 'mcb', 'contactor-k1', 'overload-relay', 'btn-stop', 'btn-start', 'motor-3ph'], 'overload_trip', DOL_STARTER_CIRCUIT],
    ['Forward-reverse starter', 'Use K1 and K2 with electrical NC interlocking (21–22) to reverse motor direction.', ['supply-3ph', 'mcb', 'contactor-k1', 'contactor-k2', 'motor-3ph'], 'components_only'],
    ['Star-delta starter', 'Assemble K1 (Main), K2 (Star/Delta), and On-Delay Timer for reduced-voltage starting.', ['supply-3ph', 'mcb', 'contactor-k1', 'contactor-k2', 'timer-relay', 'motor-3ph'], 'components_only'],
  ], 'Level 3 Quiz: Three-Phase Motor Control', [
    ['How do you reverse the rotation direction of a 3-phase induction motor?', ['Increase the voltage', 'Swap any two phases (e.g. L1 and L3)', 'Remove Neutral', 'Lower the MCB rating'], 1, 'Swapping any two supply phases reverses the stator rotating magnetic field.'],
    ['Which overload relay terminals open the contactor coil circuit during an overload?', ['97–98 (NO)', '95–96 (NC)', '13–14 (NO)', 'L1–T1'], 1, 'OLR 95–96 (NC) is wired in series with the coil and opens when tripped; 97–98 closes for the trip lamp.'],
    ['Why are K1 and K2 NC contacts (21–22) wired in each other’s coil path in Forward-Reverse?', ['To boost voltage', 'To prevent simultaneous energization and phase-to-phase short circuit', 'To speed up the motor', 'To save Neutral wire'], 1, 'Electrical interlocking prevents K1 and K2 from closing at the same time.'],
  ], n);

  const l4 = mkLevel('lab1', 4, 'Common Indian Panels', [
    ['Water pump float control', 'Wire a float switch in series with K1 control to automate overhead tank filling.', ['supply-3ph', 'mcb', 'float-switch', 'contactor-k1', 'motor-3ph'], 'components_only'],
    ['Mains-DG changeover', 'Interlock Mains (K1) and DG (K2) contactors so both sources never parallel.', ['supply-3ph', 'contactor-k1', 'contactor-k2', 'selector-switch'], 'components_only'],
    ['Single-phasing preventer', 'Protect a 3-phase agricultural pump panel against phase loss.', ['supply-3ph', 'mcb', 'contactor-k1', 'overload-relay', 'motor-3ph'], 'motor_run', DOL_STARTER_CIRCUIT],
  ], 'Level 4 Quiz: Common Indian Panels', [
    ['In a Mains–DG changeover panel, what is the primary safety requirement?', ['Both contactors closed together', 'Mechanical and electrical interlocking so Mains and DG never connect together', 'No Earth connection', 'Using 1-phase supply only'], 1, 'Interlocking prevents dangerous back-feeding between utility Mains and the DG alternator.'],
    ['What happens to a 3-phase motor if one phase is lost while running?', ['It runs cooler', 'Remaining phases draw excessive current, risking winding burnout', 'Speed doubles', 'Nothing'], 1, 'Single-phasing causes severe overcurrent in the remaining windings.'],
    ['Which wire colour is used for Control wiring in this Indian simulator?', ['Black', 'Orange', 'Blue', 'Yellow'], 1, 'Control wiring uses Orange for clear visual separation from power phases.'],
  ], n);

  const l5 = mkLevel('lab1', 5, 'Fault Finding', [
    ['Broken wire troubleshooting', 'Use the Virtual Multimeter to locate an open wire in a non-starting DOL panel.', ['supply-3ph', 'mcb', 'contactor-k1', 'overload-relay', 'btn-stop', 'btn-start', 'motor-3ph'], 'fault_clear', DOL_STARTER_CIRCUIT],
    ['Incorrect self-holding circuit', 'Diagnose why K1 drops out as soon as Start is released and fix 13–14 wiring.', ['supply-3ph', 'mcb', 'contactor-k1', 'btn-stop', 'btn-start', 'motor-3ph'], 'self_hold', DOL_STARTER_CIRCUIT],
    ['Bypassed interlock troubleshooting', 'Identify and correct a missing Stop/OLR series interlock in a motor starter.', ['supply-3ph', 'mcb', 'contactor-k1', 'overload-relay', 'btn-stop', 'btn-start', 'motor-3ph'], 'overload_trip', DOL_STARTER_CIRCUIT],
  ], 'Level 5 Quiz: Fault Finding', [
    ['If K1 pulls in while Start is held but drops out immediately on release, what is the likely fault?', ['Motor shaft jammed', 'Open or missing 13–14 self-holding contact', 'Earth bar disconnected', 'MCB too large'], 1, 'Without the 13–14 parallel latch, the coil loses power when Start opens.'],
    ['What multimeter reading across an open Stop NC contact (while supply is ON) indicates it is open?', ['0 V AC', '230 V AC', '415 V AC', '0 Ω'], 1, 'An open switch in a live 230V control circuit drops the full 230V across its open terminals.'],
    ['Before measuring resistance or continuity on a panel, what must you always do?', ['Press Start', 'Isolate power (switch OFF MCB)', 'Trip the overload', 'Swap R and Y'], 1, 'Resistance/continuity measurements must only be performed on de-energized circuits.'],
  ], n);

  return {
    id: 'lab1',
    name: 'Motor Control Lab',
    shortName: 'Motor Control',
    description: '25 missions · 5 levels · Contactors, DOL, Forward-Reverse, Star-Delta, Indian panels & fault finding.',
    freeForGuest: true,
    guideSummary: 'Covers 1-phase switching, contactor coils, NO/NC auxiliary contacts, self-holding, 3-phase DOL, overload protection, and systematic multimeter fault finding.',
    levels: [l1, l2, l3, l4, l5],
  };
}

function buildGeneratedLab(
  id: string,
  name: string,
  shortName: string,
  description: string,
  guideSummary: string,
  levelSpecs: Array<{ title: string; missions: Array<[string, string, string[]]> }>,
): DvLab {
  const n = { n: 1 };
  const levels: DvLevel[] = levelSpecs.map((ls, li) => {
    const seeds: MissionSeed[] = ls.missions.map(([t, obj, req]) => [t, obj, req, 'components_only']);
    const qSeeds: QuizSeed[] = [
      [
        `In ${ls.title}, which standard/convention ensures safe identification of equipment?`,
        ['IEC 81346 reference designations', 'Random numbering', 'Omitting terminal labels', 'Using only Red wire'],
        0,
        'IEC 81346 provides standardized equipment designations across industrial schematics.',
      ],
      [
        `What is the primary safety check before energizing a ${shortName} test circuit?`,
        ['Verify supply voltage, protection device, and zero short circuits', 'Bypass the MCB', 'Disconnect Earth', 'Ignore datasheet limits'],
        0,
        'Always verify supply compatibility, protection, and wiring continuity before energizing.',
      ],
      [
        `Which colour is reserved for Protective Earth (PE) in Indian wiring?`,
        ['Red', 'Black', 'Green/Yellow', 'Orange'],
        2,
        'Green/Yellow is reserved for Protective Earth (PE).',
      ],
    ];
    return mkLevel(id, li + 1, ls.title, seeds, `Level ${li + 1} Quiz: ${ls.title}`, qSeeds, n);
  });

  return { id, name, shortName, description, freeForGuest: false, guideSummary, levels };
}

export const DV_LABS: DvLab[] = [
  buildLab1(),
  // LAB 2: 20 missions (4,4,4,4,4) · 5 quizzes
  buildGeneratedLab('lab2', 'Switchgear and Protection Lab', 'Switchgear', '20 missions · 5 levels · MCB, MCCB, RCCB, RCBO, ACB, VCB, fuses & protection coordination.',
    'Covers overcurrent, short-circuit, earth-leakage protection, breaking capacity, and selective trip coordination.', [
      { title: 'LV Circuit Breakers (MCB & MCCB)', missions: [
        ['MCB Curve B, C, D Selection', 'Select and test an MCB for resistive vs motor inductive loads.', ['supply-1ph', 'mcb', 'lamp-run']],
        ['MCCB 100A Frame & Breaking Capacity', 'Configure an MCCB for main feeder overcurrent protection.', ['supply-3ph', 'mccb', 'motor-3ph']],
        ['HRC Fuse Coordination', 'Protect a control transformer branch using a 10A HRC fuse.', ['supply-1ph', 'fuse', 'lamp-run']],
        ['Short-Circuit Fault Interruption', 'Demonstrate magnetic trip response during a bolted phase-neutral fault.', ['supply-1ph', 'mcb', 'terminal-block']],
      ] },
      { title: 'Earth Leakage Protection (RCCB & RCBO)', missions: [
        ['RCCB 30mA Principle', 'Wire Phase and Neutral through an RCCB and verify balanced current.', ['supply-1ph', 'rccb', 'lamp-run']],
        ['RCCB + MCB Combined Protection', 'Pair an upstream MCB with an RCCB (IEC 61008 has no overcurrent trip).', ['supply-1ph', 'mcb', 'rccb', 'motor-1ph']],
        ['RCBO Compact Protection', 'Wire an RCBO providing both 16A overcurrent and 30mA leakage protection.', ['supply-1ph', 'rcbo', 'motor-1ph']],
        ['Earth Fault & PE Continuity', 'Verify Protective Earth bonding between supply PE and motor frame.', ['supply-3ph', 'earth-bar', 'motor-3ph']],
      ] },
      { title: 'Motor & Overload Protection', missions: [
        ['Thermal Overload Relay Setting', 'Set OLR current dial to match motor full-load current.', ['supply-3ph', 'mcb', 'contactor-k1', 'overload-relay', 'motor-3ph']],
        ['Trip Class 10 vs Class 20', 'Compare trip curves for normal vs high-inertia fan starts.', ['supply-3ph', 'overload-relay', 'lamp-trip']],
        ['Trip Alarm Indication (97–98)', 'Wire an Amber Trip lamp to OLR 97–98 NO contact.', ['supply-1ph', 'overload-relay', 'lamp-trip']],
        ['Manual vs Auto Reset Safety', 'Configure safe manual reset after an overload trip.', ['supply-1ph', 'overload-relay', 'btn-stop']],
      ] },
      { title: 'HV/LV Switchgear (ACB & VCB)', missions: [
        ['Air Circuit Breaker (ACB) Overview', 'Identify ACB main contacts, arc chutes, and shunt trip coil.', ['supply-3ph', 'mccb']],
        ['Vacuum Circuit Breaker (VCB) Basics', 'Study 11kV VCB vacuum interrupter and spring-charge mechanism.', ['supply-3ph', 'mccb']],
        ['Breaking Capacity (Icu vs Ics)', 'Compare ultimate vs service short-circuit breaking capacity.', ['supply-3ph', 'mcb', 'mccb']],
        ['Protection Coordination & Discrimination', 'Coordinate upstream MCCB and downstream MCB trip times.', ['supply-3ph', 'mccb', 'mcb']],
      ] },
      { title: 'Protection Scenarios & Diagnostics', missions: [
        ['Nuisance RCCB Tripping Diagnosis', 'Isolate earth-leakage vs neutral-earth mixing faults.', ['supply-1ph', 'rccb', 'neutral-bar', 'earth-bar']],
        ['Cascading & Back-up Protection', 'Verify upstream breaker back-up for high fault levels.', ['supply-3ph', 'mccb', 'mcb']],
        ['Control Circuit Fuse Sizing', 'Protect contactor coil wiring with a dedicated control fuse.', ['supply-1ph', 'fuse', 'contactor-k1']],
        ['Complete Switchgear Panel Audit', 'Inspect and verify a multi-feeder protection panel.', ['supply-3ph', 'mccb', 'mcb', 'rccb', 'earth-bar']],
      ] },
    ]),
  // LAB 3: 26 missions (5,5,5,5,6) · 5 quizzes
  buildGeneratedLab('lab3', 'Electrical Machines Lab', 'Machines', '26 missions · 5 levels · DC, 1-phase, 3-phase induction, synchronous, BLDC, servo, stepper & transformers.',
    'Covers motor nameplates, efficiency, torque-speed characteristics, starting methods, transformers, alternators, and fault diagnosis.', [
      { title: 'DC & Single-Phase Machines', missions: [
        ['DC Motor Armature & Field', 'Identify DC motor terminals and speed-voltage relationship.', ['supply-1ph', 'mcb']],
        ['Single-Phase Induction Motor', 'Wire a 230V 1-phase capacitor-run motor with MCB protection.', ['supply-1ph', 'mcb', 'motor-1ph']],
        ['Capacitor-Start vs Capacitor-Run', 'Compare starting torque of split-phase and capacitor-start motors.', ['supply-1ph', 'motor-1ph']],
        ['Universal Motor Characteristics', 'Analyze high-speed AC/DC universal motor operation.', ['supply-1ph', 'mcb', 'motor-1ph']],
        ['1-Phase Motor Reversal', 'Reverse direction by swapping auxiliary winding polarity.', ['supply-1ph', 'selector-switch', 'motor-1ph']],
      ] },
      { title: 'Three-Phase Induction Motors', missions: [
        ['Rotating Magnetic Field', 'Explore 120° phase displacement producing synchronous speed.', ['supply-3ph', 'motor-3ph']],
        ['Squirrel-Cage vs Slip-Ring', 'Compare rotor construction and starting torque.', ['supply-3ph', 'motor-3ph']],
        ['Motor Nameplate Decoding', 'Read kW, RPM, slip, IP rating, insulation class, and power factor.', ['supply-3ph', 'motor-3ph']],
        ['Star vs Delta Connection', 'Compare 415V line vs 230V phase winding voltages.', ['supply-3ph', 'contactor-k1', 'motor-3ph']],
        ['Slip, Speed & Torque Curve', 'Relate 1500 RPM synchronous speed to 1448 RPM full-load speed.', ['supply-3ph', 'motor-3ph']],
      ] },
      { title: 'Transformers, Alternators & Generators', missions: [
        ['Single-Phase Transformer Ratio', 'Calculate turns ratio V1/V2 and kVA rating.', ['supply-1ph', 'mcb']],
        ['Three-Phase Transformer Vector Groups', 'Understand Dyn11 industrial distribution transformers.', ['supply-3ph', 'mccb']],
        ['Synchronous Alternator Principle', 'Examine excitation, frequency (f = PN/120), and AVR.', ['supply-3ph', 'mccb']],
        ['DG Set Synchronization Basics', 'Check voltage, frequency, and phase sequence before paralleling.', ['supply-3ph', 'contactor-k1', 'contactor-k2']],
        ['Transformer Losses & Efficiency', 'Distinguish core (iron) losses from copper I²R losses.', ['supply-1ph', 'mcb']],
      ] },
      { title: 'Special Motors (BLDC, Servo, Stepper)', missions: [
        ['BLDC Motor & Electronic Commutation', 'Understand Hall-sensor feedback and 3-phase inverter drive.', ['supply-3ph', 'motor-3ph']],
        ['Servo Motor Closed-Loop Control', 'Analyze encoder position feedback and torque control.', ['supply-1ph', 'motor-1ph']],
        ['Stepper Motor Step Angle', 'Calculate steps per revolution and microstepping.', ['supply-1ph', 'motor-1ph']],
        ['Synchronous Motor Power Factor', 'Use synchronous motors for industrial power factor correction.', ['supply-3ph', 'motor-3ph']],
        ['Selecting the Right Motor', 'Match motor type to pump, conveyor, and CNC positioning loads.', ['supply-3ph', 'motor-3ph']],
      ] },
      { title: 'Motor Testing, Starting & Faults', missions: [
        ['Insulation Resistance (Megger) Test', 'Measure winding-to-earth insulation resistance safely.', ['motor-3ph', 'earth-bar']],
        ['Winding Continuity & Balance', 'Check U1-U2, V1-V2, W1-W2 resistance balance.', ['motor-3ph']],
        ['DOL vs Soft Starter vs Star-Delta', 'Compare starting current spikes across starting methods.', ['supply-3ph', 'contactor-k1', 'contactor-k2', 'motor-3ph']],
        ['Bearing & Mechanical Vibration Faults', 'Identify misalignment and bearing wear symptoms.', ['motor-3ph']],
        ['Single-Phasing & Rotor Bar Faults', 'Diagnose unbalanced phase currents and overheating.', ['supply-3ph', 'overload-relay', 'motor-3ph']],
        ['Complete Motor Commissioning Checklist', 'Perform pre-start electrical and mechanical verification.', ['supply-3ph', 'mcb', 'contactor-k1', 'overload-relay', 'motor-3ph']],
      ] },
    ]),
  // LAB 4: 25 missions (5,5,5,5,5) · 5 quizzes
  buildGeneratedLab('lab4', 'Wiring and Distribution Lab', 'Wiring', '25 missions · 5 levels · Cable sizing, colour codes, DBs, earthing, neutral & panel layouts.',
    'Covers Indian wiring colour codes, cable current capacity, single/three-phase DBs, earthing systems, and clean panel termination.', [
      { title: 'Cables, Sizes & Colour Coding', missions: [
        ['Indian Colour Code Mastery', 'Assign Red, Yellow, Blue, Black, Green/Yellow, and Orange wires.', ['supply-3ph', 'neutral-bar', 'earth-bar']],
        ['Copper vs Aluminium Conductors', 'Compare ampacity, resistivity, and termination practices.', ['terminal-block']],
        ['Cable Sizing & Voltage Drop', 'Select 1.5, 2.5, 4.0, or 6.0 mm² cable for branch loads.', ['supply-1ph', 'mcb', 'motor-1ph']],
        ['Flexible vs Armoured Cables', 'Choose PVC, XLPE, and SWA cables for panel vs field runs.', ['terminal-block']],
        ['Ferrule Marking & Lug Crimping', 'Apply IEC wire numbering and insulated bootlace ferrules.', ['terminal-block']],
      ] },
      { title: 'Single-Phase & Three-Phase Distribution', missions: [
        ['1-Phase Distribution Board (DB)', 'Wire Main Isolator, RCCB, and branch MCBs.', ['supply-1ph', 'mcb', 'rccb', 'neutral-bar', 'earth-bar']],
        ['3-Phase TPN Distribution Board', 'Balance R, Y, B single-phase loads across a 3-phase DB.', ['supply-3ph', 'mccb', 'mcb', 'neutral-bar']],
        ['Busbar & Neutral Link Wiring', 'Distribute Neutral cleanly via insulated Neutral busbar.', ['supply-3ph', 'neutral-bar']],
        ['Sub-Main Feeder Calculation', 'Calculate total connected load and diversity factor.', ['supply-3ph', 'mccb']],
        ['Phase Sequence Verification', 'Confirm R-Y-B sequence across outgoing feeders.', ['supply-3ph', 'mcb']],
      ] },
      { title: 'Earthing & Neutral Systems', missions: [
        ['Protective Earth (PE) Bonding', 'Bond panel enclosure, DIN rail, and motor body to Earth bar.', ['supply-3ph', 'earth-bar', 'motor-3ph']],
        ['TT, TN-S, and TN-C-S Systems', 'Compare earthing topologies used in Indian utilities and factories.', ['supply-3ph', 'neutral-bar', 'earth-bar']],
        ['Neutral vs Earth Separation', 'Verify Neutral and Earth are never shorted downstream of RCCB.', ['supply-1ph', 'rccb', 'neutral-bar', 'earth-bar']],
        ['Earth Pit Resistance Basics', 'Understand IS 3043 earthing pit maintenance and testing.', ['earth-bar']],
        ['Surge Protection Device (SPD) Wiring', 'Position Type 2 SPD with short, straight earth leads.', ['supply-3ph', 'earth-bar']],
      ] },
      { title: 'Panel Layout & Terminal Blocks', missions: [
        ['DIN-Rail Component Arrangement', 'Lay out top-to-bottom power flow: MCB -> Contactor -> OLR.', ['mcb', 'contactor-k1', 'overload-relay']],
        ['DIN Terminal Block Marshalling', 'Separate power terminals from control terminals cleanly.', ['terminal-block', 'neutral-bar', 'earth-bar']],
        ['IEC 60617 Schematic Reading', 'Translate a schematic diagram into point-to-point panel wires.', ['supply-1ph', 'mcb', 'btn-start', 'lamp-run']],
        ['Heat Dissipation & Clearance', 'Maintain spacing around contactors and VFDs.', ['contactor-k1', 'contactor-k2']],
        ['IP Rating & Enclosure Selection', 'Choose IP54/IP65 enclosures for dusty/wet industrial floors.', ['mcb']],
      ] },
      { title: 'Load Calculations & Safety', missions: [
        ['3-Phase Power Calculation (√3·V·I·cosφ)', 'Compute line current for a 5 kW 415V motor.', ['supply-3ph', 'motor-3ph']],
        ['Power Factor & kVA Sizing', 'Size transformer and cable for lagging power factor loads.', ['supply-3ph', 'mccb']],
        ['Lockout-Tagout (LOTO) Procedure', 'Isolate, lock, and verify zero energy before panel work.', ['mcb', 'btn-estop']],
        ['Thermal Hotspot Inspection', 'Identify loose terminal lugs causing I²R heating.', ['terminal-block']],
        ['Final Distribution Board Sign-off', 'Complete continuity, polarity, and insulation checks.', ['supply-3ph', 'mccb', 'rccb', 'neutral-bar', 'earth-bar']],
      ] },
    ]),
  // LAB 5: 26 missions (5,5,5,5,6) · 5 quizzes
  buildGeneratedLab('lab5', 'Measurements Lab', 'Measurements', '26 missions · 5 levels · Multimeter, clamp meter, oscilloscope, megger, power & energy meters.',
    'Covers safe AC/DC voltage, resistance, continuity, current, power factor, frequency, and calibration accuracy.', [
      { title: 'Multimeter & Continuity Basics', missions: [
        ['Digital Multimeter (DMM) Modes', 'Select ACV, DCV, Resistance, and Continuity safely.', ['supply-1ph', 'mcb']],
        ['Continuity Beep Testing', 'Verify closed switch and wire continuity with power OFF.', ['mcb', 'btn-stop']],
        ['Resistance Measurement', 'Measure coil and contact resistance across de-energized terminals.', ['contactor-k1']],
        ['1-Phase 230V AC Voltage Check', 'Probe L and N on a live 1-phase supply.', ['supply-1ph', 'mcb']],
        ['3-Phase 415V L-L & 230V L-N Check', 'Measure R-Y, Y-B, B-R (415V) and R-N (230V).', ['supply-3ph', 'mcb']],
      ] },
      { title: 'Current & Clamp Meter Measurements', missions: [
        ['Clamp Meter Principle', 'Measure AC load current without breaking the conductor.', ['supply-3ph', 'motor-3ph']],
        ['Inrush vs Running Current', 'Observe motor starting surge vs steady full-load current.', ['supply-3ph', 'contactor-k1', 'motor-3ph']],
        ['3-Phase Current Unbalance Check', 'Compare R, Y, and B phase currents for symmetry.', ['supply-3ph', 'motor-3ph']],
        ['Earth Leakage Clamp Measurement', 'Clamp L+N together to detect mA leakage current.', ['supply-1ph', 'rccb']],
        ['Burden & CT Ratio Basics', 'Scale 100/5A Current Transformer secondary readings.', ['supply-3ph', 'mccb']],
      ] },
      { title: 'Power, Energy & Power Factor Meters', missions: [
        ['Active (kW), Reactive (kVAR), Apparent (kVA)', 'Relate power triangle quantities in AC circuits.', ['supply-3ph', 'motor-3ph']],
        ['Wattmeter Connection', 'Understand voltage coil (parallel) and current coil (series).', ['supply-1ph', 'motor-1ph']],
        ['Energy Meter (kWh) Monitoring', 'Track cumulative energy consumption over time.', ['supply-3ph', 'mccb']],
        ['Power Factor (cosφ) Interpretation', 'Identify lagging PF from inductive motor loads.', ['supply-3ph', 'motor-3ph']],
        ['Frequency Meter (50 Hz)', 'Verify grid vs DG frequency stability.', ['supply-3ph']],
      ] },
      { title: 'Oscilloscope, LCR & Megger', missions: [
        ['Oscilloscope Timebase & Trigger', 'Measure 50 Hz sine wave period (20 ms) and peak voltage.', ['supply-1ph']],
        ['LCR Meter (L, C, R)', 'Measure motor winding inductance and capacitor value.', ['motor-1ph']],
        ['Megger Insulation Testing', 'Apply 500V DC test voltage on isolated motor windings.', ['motor-3ph', 'earth-bar']],
        ['Polarization Index (PI)', 'Compare 1-minute vs 10-minute insulation readings.', ['motor-3ph']],
        ['Phase Sequence Meter', 'Confirm clockwise R-Y-B rotation before motor coupling.', ['supply-3ph', 'motor-3ph']],
      ] },
      { title: 'Accuracy, Calibration & Diagnostics', missions: [
        ['True-RMS vs Average-Responding', 'Why VFD and SMPS waveforms require True-RMS meters.', ['supply-1ph']],
        ['CAT III / CAT IV Safety Ratings', 'Select meter safety category for distribution panels.', ['supply-3ph', 'mccb']],
        ['Measurement Error & Tolerance', 'Calculate percentage error and instrument uncertainty.', ['supply-1ph']],
        ['Calibration Certificate Reading', 'Interpret traceability and due-date stickers.', ['supply-1ph']],
        ['Live Panel Troubleshooting with DMM', 'Trace voltage drop across an open interlock.', ['supply-3ph', 'mcb', 'btn-stop', 'contactor-k1']],
        ['Complete Measurement Report', 'Document voltage, current, continuity, and insulation results.', ['supply-3ph', 'mcb', 'motor-3ph']],
      ] },
    ]),
  // LAB 6: 25 missions (4,4,4,4,4,5) · 6 quizzes
  buildGeneratedLab('lab6', 'VFD Lab', 'VFD', '25 missions · 6 levels · Rectifier, DC bus, PWM inverter, parameters, Modbus & fault codes.',
    'Covers Variable Frequency Drive architecture, V/f control, accel/decel ramps, digital/analog I/O, Modbus control, and fault diagnostics.', [
      { title: 'VFD Architecture', missions: [
        ['VFD Overview & Block Diagram', 'Trace 3-phase AC -> Rectifier -> DC Bus -> IGBT Inverter.', ['supply-3ph', 'mcb', 'motor-3ph']],
        ['3-Phase Rectifier & Pre-Charge', 'Understand diode bridge and DC bus charging resistor.', ['supply-3ph', 'mcb']],
        ['DC Bus Capacitors (~560V DC)', 'Explain DC link filtering and safe discharge wait times.', ['supply-3ph']],
        ['IGBT PWM Inverter Section', 'How PWM synthesizes variable frequency and voltage.', ['supply-3ph', 'motor-3ph']],
      ] },
      { title: 'Frequency & Speed Control', missions: [
        ['Synchronous Speed Formula (120f/P)', 'Calculate 4-pole motor speed at 25 Hz, 50 Hz, and 60 Hz.', ['supply-3ph', 'motor-3ph']],
        ['V/f Constant Torque Curve', 'Maintain constant flux by scaling voltage with frequency.', ['supply-3ph', 'motor-3ph']],
        ['Acceleration & Deceleration Ramps', 'Configure smooth start/stop ramps to avoid overcurrent.', ['supply-3ph', 'motor-3ph']],
        ['DC Injection & Dynamic Braking', 'Stop high-inertia loads without overvoltage trips.', ['supply-3ph', 'motor-3ph']],
      ] },
      { title: 'VFD Wiring & Digital Inputs', missions: [
        ['Power Wiring (R/S/T to U/V/W)', 'Wire upstream MCCB/MCB to VFD input and shielded cable to motor.', ['supply-3ph', 'mccb', 'motor-3ph']],
        ['2-Wire vs 3-Wire Start/Stop Control', 'Wire digital inputs DI1 (Run) and DI2 (Reverse).', ['supply-3ph', 'btn-start', 'btn-stop']],
        ['Forward / Reverse Selection', 'Command direction via digital inputs without swapping power wires.', ['supply-3ph', 'selector-switch', 'motor-3ph']],
        ['Multi-Step Preset Speeds', 'Select fixed frequencies using binary digital input combinations.', ['supply-3ph', 'selector-switch']],
      ] },
      { title: 'Analog Inputs & PID Control', missions: [
        ['0–10V Potentiometer Speed Reference', 'Wire 3-wire pot to +10V, AI1, and GND.', ['supply-3ph', 'terminal-block']],
        ['4–20mA Industrial Speed Loop', 'Configure current-loop scaling and wire-break detection.', ['supply-3ph', 'terminal-block']],
        ['Analog Output (0–10V Speed/Current)', 'Send VFD frequency feedback to an external meter.', ['supply-3ph', 'terminal-block']],
        ['Built-in PID Pressure/Level Loop', 'Maintain constant pipe pressure using transducer feedback.', ['supply-3ph', 'motor-3ph']],
      ] },
      { title: 'Parameters & Modbus Communication', missions: [
        ['Motor Nameplate Parameters', 'Enter rated kW, V, A, Hz, and RPM into VFD.', ['supply-3ph', 'motor-3ph']],
        ['Carrier Frequency & Acoustic Noise', 'Balance switching losses against motor whine.', ['supply-3ph', 'motor-3ph']],
        ['RS-485 Modbus RTU Wiring (A/B)', 'Connect VFD RS-485 port with 120 Ω termination.', ['supply-3ph', 'terminal-block']],
        ['Modbus Control & Status Words', 'Start, stop, and read frequency via Modbus registers.', ['supply-3ph', 'terminal-block']],
      ] },
      { title: 'Protection, Faults & Applications', missions: [
        ['Overcurrent (OC) & Overvoltage (OV) Faults', 'Diagnose accel/decel ramp trips.', ['supply-3ph', 'motor-3ph']],
        ['Undervoltage (UV) & Phase Loss', 'Trace incoming supply sag and DC bus ripple.', ['supply-3ph', 'mcb']],
        ['VFD Earth Leakage & EMC Filtering', 'Why VFDs require Type B/selective RCCBs and proper earthing.', ['supply-3ph', 'earth-bar', 'motor-3ph']],
        ['Centrifugal Pump Energy Savings', 'Apply affinity laws (Power ∝ Speed³) on a pump drive.', ['supply-3ph', 'motor-3ph']],
        ['Complete VFD Commissioning', 'Verify parameters, ramp test, and fault relay output.', ['supply-3ph', 'mccb', 'lamp-trip', 'motor-3ph']],
      ] },
    ]),
  // LAB 7: 63 missions (14 levels: 7×5 + 7×4 = 35 + 28 = 63) · 14 quizzes
  buildGeneratedLab('lab7', 'PLC and Industrial Automation Lab', 'PLC & Auto', '63 missions · 14 levels · PLC hardware, ladder logic, timers, counters, Modbus, HMI, SCADA & projects.',
    'Covers PLC I/O wiring, scan cycles, ladder logic, latching, interlocks, timers, counters, analog scaling, Modbus, HMI/SCADA, and industrial troubleshooting.', [
      { title: 'PLC Fundamentals & Hardware', missions: [
        ['What is a PLC? Scan Cycle Basics', 'Understand Input Scan -> Program Execution -> Output Scan.', ['supply-1ph']],
        ['CPU, Power Supply & Backplane', 'Identify 24V DC PLC power supply and status LEDs.', ['supply-1ph', 'mcb']],
        ['Sinking (NPN) vs Sourcing (PNP) Inputs', 'Wire 24V DC field sensors to PLC digital inputs.', ['terminal-block']],
        ['Relay vs Transistor Digital Outputs', 'Select relay outputs for AC coils and transistor for fast DC.', ['contactor-k1', 'lamp-run']],
        ['PLC Safety & E-Stop Hardwiring', 'Keep physical E-Stop hardwired outside PLC software.', ['btn-estop', 'contactor-k1']],
      ] },
      { title: 'Ladder Logic Basics (NO & NC)', missions: [
        ['Examine If Closed (NO) Contact', 'Map physical Start button I0.0 to ladder NO contact.', ['btn-start', 'lamp-run']],
        ['Examine If Open (NC) Contact', 'Map physical Stop NC button and fail-safe logic.', ['btn-stop', 'lamp-run']],
        ['Output Coil (OTE) Driving', 'Energize Q0.0 output lamp from ladder rung.', ['lamp-run']],
        ['Series AND Logic Rungs', 'Require both Guard Limit and Start PB to run.', ['limit-switch', 'btn-start', 'lamp-run']],
        ['Parallel OR Logic Rungs', 'Allow two Start stations to energize one output.', ['btn-start', 'pb-no', 'lamp-run']],
      ] },
      { title: 'Latching & Interlocks', missions: [
        ['Seal-In (Latching) Ladder Rung', 'Latch Q0.0 using its own contact in parallel with Start.', ['btn-start', 'btn-stop', 'contactor-k1']],
        ['SET (Latch) and RESET (Unlatch) Coils', 'Implement retentive Set/Reset memory bits.', ['btn-start', 'btn-stop']],
        ['Software & Hardware Interlocking', 'Interlock Forward Q0.0 and Reverse Q0.1 safely.', ['contactor-k1', 'contactor-k2']],
        ['Priority Stop Dominant Logic', 'Ensure Stop always overrides Start when both are pressed.', ['btn-stop', 'btn-start']],
        ['One-Shot Rising Edge (R_TRIG)', 'Trigger an action once per button press.', ['pb-no']],
      ] },
      { title: 'Timers (TON, TOF, TP)', missions: [
        ['On-Delay Timer (TON)', 'Delay conveyor start by 5 seconds after siren.', ['timer-relay', 'lamp-run']],
        ['Off-Delay Timer (TOF)', 'Keep cooling fan running 10 seconds after motor stops.', ['timer-relay', 'motor-3ph']],
        ['Pulse Timer (TP)', 'Generate a fixed-width dosing valve pulse.', ['timer-relay']],
        ['Flasher / Blinker Circuit', 'Alternate two timers to blink an alarm beacon.', ['timer-relay', 'lamp-trip']],
        ['Cascaded Timer Sequence', 'Sequence three motors with 3-second staggered starts.', ['timer-relay', 'contactor-k1', 'contactor-k2']],
      ] },
      { title: 'Counters (CTU, CTD, CTUD)', missions: [
        ['Up Counter (CTU) for Bottle Counting', 'Count limit-switch pulses up to batch preset.', ['limit-switch']],
        ['Down Counter (CTD) for Inventory', 'Decrement remaining parts and trigger empty alarm.', ['limit-switch', 'lamp-trip']],
        ['Up/Down Counter (CTUD)', 'Track bi-directional parking or warehouse bay count.', ['limit-switch']],
        ['Counter + Timer Auto-Reset', 'Reset batch counter automatically after packing delay.', ['timer-relay']],
        ['High-Speed Counter (HSC) Concept', 'Read rotary encoder pulses faster than scan time.', ['motor-3ph']],
      ] },
      { title: 'Motor Control in PLC', missions: [
        ['PLC DOL Starter Interface', 'Drive K1 contactor coil from PLC relay output Q0.0.', ['contactor-k1', 'overload-relay', 'motor-3ph']],
        ['PLC Forward-Reverse Control', 'Add 2-second dead-time delay between direction changes.', ['contactor-k1', 'contactor-k2', 'motor-3ph']],
        ['PLC Star-Delta Transition', 'Control Main, Star, and Delta contactors with TON.', ['contactor-k1', 'contactor-k2', 'timer-relay', 'motor-3ph']],
        ['Overload Feedback to PLC Input', 'Wire OLR 97–98 to PLC fault input I0.4.', ['overload-relay', 'lamp-trip']],
        ['Duty-Standby Pump Alternation', 'Alternate Pump 1 and Pump 2 on each float cycle.', ['float-switch', 'contactor-k1', 'contactor-k2']],
      ] },
      { title: 'Sequence & Process Control', missions: [
        ['Step-Flag (State Machine) Design', 'Structure sequential batch steps cleanly in ladder.', ['selector-switch']],
        ['Traffic Light Sequence', 'Implement Red-Amber-Green timed state transitions.', ['lamp-run', 'lamp-trip']],
        ['Automatic Tank Filling & Draining', 'Combine Low/High float switches with pump interlocks.', ['float-switch', 'contactor-k1']],
        ['Conveyor Diverter Logic', 'Sort parts using limit switch and timed pneumatic diverter.', ['limit-switch', 'timer-relay']],
        ['Emergency Pause & Safe Resume', 'Handle E-Stop recovery without unintended restarts.', ['btn-estop', 'btn-start']],
      ] },
      { title: 'Analog Inputs & Outputs', missions: [
        ['0–10V & 4–20mA Analog Wiring', 'Wire shielded analog transmitter to PLC AI channel.', ['terminal-block']],
        ['Linear Scaling (NORM_X / SCALE_X)', 'Convert raw 0–27648 counts to 0–100 °C or 0–10 bar.', ['terminal-block']],
        ['Deadband & Hysteresis Comparator', 'Prevent relay chatter around analog setpoint.', ['relay-1ch']],
        ['Analog Output to VFD Speed Ref', 'Drive 4–20mA speed reference from PLC AO.', ['terminal-block']],
      ] },
      { title: 'Sensor Integration', missions: [
        ['Inductive & Capacitive Proximity Sensors', 'Interface 3-wire PNP sensors to PLC DI.', ['terminal-block']],
        ['Photoelectric & Ultrasonic Level', 'Detect transparent objects and tank levels.', ['limit-switch']],
        ['Wire-Break & Fault Diagnostics', 'Detect < 4 mA open-loop fault on 4–20mA sensors.', ['lamp-trip']],
        ['Sensor Debouncing in Ladder', 'Filter mechanical contact bounce with a 50ms TON.', ['limit-switch']],
      ] },
      { title: 'PLC Communication & Modbus', missions: [
        ['Ethernet/IP & Profinet Basics', 'Assign static IP addresses and subnet masks to PLCs.', ['terminal-block']],
        ['Modbus RTU Master in PLC', 'Poll an energy meter over RS-485 A/B.', ['terminal-block']],
        ['Modbus TCP Server/Client', 'Exchange holding registers between PLC and gateway.', ['terminal-block']],
        ['Communication Watchdog Heartbeat', 'Detect comms loss and enter safe fallback state.', ['lamp-trip']],
      ] },
      { title: 'HMI Design', missions: [
        ['HMI Tag Binding', 'Link Start/Stop buttons and Run status to PLC tags.', ['lamp-run']],
        ['Numeric Display & Setpoint Entry', 'Display scaled temperature and allow operator limits.', ['terminal-block']],
        ['Motor Faceplate Pop-up', 'Show Auto/Manual mode, RPM, and OLR status.', ['motor-3ph']],
        ['Multi-Screen Navigation', 'Organize Overview, Alarms, and Trends screens.', ['lamp-run']],
      ] },
      { title: 'SCADA & Industrial Alarms', missions: [
        ['SCADA Architecture & Polling', 'Connect multiple PLCs to central SCADA server.', ['terminal-block']],
        ['Alarm Priorities & Acknowledgement', 'Configure Critical, Warning, and Info alarm banners.', ['lamp-trip']],
        ['Historical Trends & Data Logging', 'Log motor current and tank level trends.', ['motor-3ph']],
        ['User Roles & Audit Trail', 'Enforce Operator vs Engineer access levels.', ['selector-switch']],
      ] },
      { title: 'PLC Troubleshooting', missions: [
        ['Input LED vs Field Voltage Check', 'Isolate field sensor fault vs PLC input card fault.', ['limit-switch']],
        ['Forcing I/O Safely', 'Understand risks of forcing outputs during maintenance.', ['contactor-k1']],
        ['Scan Time & Watchdog Faults', 'Diagnose infinite loops and slow communication blocks.', ['lamp-trip']],
        ['Cross-Reference & Missing Latch', 'Trace duplicate coil writes causing erratic outputs.', ['contactor-k1']],
      ] },
      { title: 'Industrial Automation Capstone', missions: [
        ['Automated Pumping Station Design', 'Combine 2 pumps, float switches, OLR, and Auto/Manual.', ['supply-3ph', 'contactor-k1', 'contactor-k2', 'float-switch', 'motor-3ph']],
        ['Conveyor + VFD + PLC Integration', 'Coordinate start interlock, VFD speed, and jam detection.', ['supply-3ph', 'limit-switch', 'contactor-k1', 'motor-3ph']],
        ['Factory Acceptance Test (FAT)', 'Execute full I/O checkout and alarm simulation.', ['supply-3ph', 'mcb', 'lamp-run', 'lamp-trip']],
        ['Commissioning & Handover Pack', 'Deliver final I/O list, ladder backup, and O&M guide.', ['supply-3ph', 'mcb', 'motor-3ph']],
      ] },
    ]),
];

export function curriculumStats() {
  const labs = DV_LABS.length;
  const levels = DV_LABS.reduce((s, l) => s + l.levels.length, 0);
  const missions = DV_LABS.reduce((s, l) => s + l.levels.reduce((ls, lv) => ls + lv.missions.length, 0), 0);
  const quizzes = DV_LABS.reduce((s, l) => s + l.levels.length, 0);
  return { labs, levels, missions, quizzes };
}

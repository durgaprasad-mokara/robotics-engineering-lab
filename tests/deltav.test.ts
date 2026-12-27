import { describe, expect, it } from 'vitest';
import { DV_COMPONENTS } from '../src/engine/deltav/components';
import { BASIC_LAMP_STARTER, curriculumStats, DOL_STARTER_CIRCUIT, DV_LABS, rankFor } from '../src/engine/deltav/curriculum';
import { measureMultimeter, simulateCircuit, validateMission } from '../src/engine/deltav/sim';

describe('DeltaV Lab Curriculum & Acceptance Tests', () => {
  it('has exactly 7 labs, 210 missions, and 45 quizzes', () => {
    const stats = curriculumStats();
    expect(stats.labs).toBe(7);
    expect(stats.missions).toBe(210);
    expect(stats.quizzes).toBe(45);

    const perLabMissions = DV_LABS.map((l) => l.levels.reduce((s, lv) => s + lv.missions.length, 0));
    expect(perLabMissions).toEqual([25, 20, 26, 25, 26, 25, 63]);

    const perLabQuizzes = DV_LABS.map((l) => l.levels.length);
    expect(perLabQuizzes).toEqual([5, 5, 5, 5, 5, 6, 14]);
  });

  it('has complete component library with IEC designations and terminals', () => {
    expect(DV_COMPONENTS.length).toBeGreaterThanOrEqual(25);
    for (const c of DV_COMPONENTS) {
      expect(c.iecCode.length).toBeGreaterThan(0);
      expect(c.terminals.length).toBeGreaterThan(0);
    }
  });

  it('evaluates DOL starter self-holding, start/stop, motor RPM, and overload trip', () => {
    // 1. Idle state (Start not pressed)
    const idle = simulateCircuit(DOL_STARTER_CIRCUIT, true, {});
    expect(idle.motorRunning).toBe(false);
    expect(idle.motorRpm).toBe(0);

    // 2. Press Start (s1)
    const pressed = structuredClone(DOL_STARTER_CIRCUIT);
    pressed.components.find((c) => c.uid === 's1')!.state.pressed = true;
    const starting = simulateCircuit(pressed, true, {});
    expect(starting.energizedCoils.k1).toBe(true);
    expect(starting.selfHoldingActive.k1).toBe(true);
    expect(starting.motorRunning).toBe(true);
    expect(starting.motorRpm).toBe(1448);
    expect(starting.motorDirection).toBe('FWD');

    // 3. Release Start -> self-holding keeps K1 & motor running
    const held = simulateCircuit(DOL_STARTER_CIRCUIT, true, starting.energizedCoils);
    expect(held.energizedCoils.k1).toBe(true);
    expect(held.motorRunning).toBe(true);

    // 4. Press Stop (s0) -> drops out K1 & stops motor
    const stoppedC = structuredClone(DOL_STARTER_CIRCUIT);
    stoppedC.components.find((c) => c.uid === 's0')!.state.pressed = true;
    const stopped = simulateCircuit(stoppedC, true, held.energizedCoils);
    expect(stopped.energizedCoils.k1).toBe(false);
    expect(stopped.motorRunning).toBe(false);

    // 5. Overload fault -> drops out K1
    const tripped = simulateCircuit(DOL_STARTER_CIRCUIT, true, held.energizedCoils, { overloadTrip: true });
    expect(tripped.energizedCoils.k1).toBe(false);
    expect(tripped.motorRunning).toBe(false);
  });

  it('detects short circuits on phase-to-neutral connection', () => {
    const scCircuit = structuredClone(BASIC_LAMP_STARTER);
    scCircuit.wires.push({ id: 'bad', fromUid: 'g1', fromTerminal: 'L', toUid: 'g1', toTerminal: 'N', color: 'R' });
    const sim = simulateCircuit(scCircuit, true, {});
    expect(sim.shortCircuit).toContain('Short circuit');
  });

  it('derives Virtual Multimeter readings strictly from circuit model', () => {
    const liveSim = simulateCircuit(DOL_STARTER_CIRCUIT, true, { k1: true });
    const acLL = measureMultimeter(DOL_STARTER_CIRCUIT, liveSim, 'ACV', 'g1:L1', 'g1:L2');
    expect(acLL.display).toBe('415.0');

    const acLN = measureMultimeter(DOL_STARTER_CIRCUIT, liveSim, 'ACV', 'g1:L1', 'g1:N');
    expect(acLN.display).toBe('230.0');

    // Resistance on live circuit warns & refuses
    const liveOhm = measureMultimeter(DOL_STARTER_CIRCUIT, liveSim, 'OHM', 'g1:L1', 'g1:N');
    expect(liveOhm.overRange).toBe(true);
    expect(liveOhm.warning).toContain('Danger');

    // Continuity on de-energized closed path
    const offSim = simulateCircuit(BASIC_LAMP_STARTER, false, {});
    const contClosed = measureMultimeter(BASIC_LAMP_STARTER, offSim, 'CONT', 'g1:L', 'q1:2');
    expect(contClosed.display).toBe('0.2');
    expect(contClosed.continuityBeep).toBe(true);
  });

  it('validates mission completion and rank thresholds', () => {
    const m16 = DV_LABS[0]!.levels[2]!.missions[1]!; // DOL starter
    const runningSim = simulateCircuit(DOL_STARTER_CIRCUIT, true, { k1: true });
    const check = validateMission(m16, DOL_STARTER_CIRCUIT, runningSim);
    expect(check.ok).toBe(true);

    expect(rankFor(0).current.name).toBe('Fresher');
    expect(rankFor(200).current.name).toBe('Lab Associate');
  });
});

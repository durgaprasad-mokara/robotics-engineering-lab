import { describe, expect, it } from 'vitest';
import {
  ALL_ROBOTICS_LESSONS,
  createInitialRobotSim,
  ROBOTICS_COMPANIES,
  ROBOTICS_MODULES,
  ROBOTICS_PROJECTS,
  stepRobotSim,
} from '../src/engine/roboticsCurriculum';

describe('Robotics Engineering Platform', () => {
  it('provides 20 structured modules across Beginner, Intermediate, and Advanced levels with full lessons', () => {
    expect(ROBOTICS_MODULES).toHaveLength(20);
    expect(ROBOTICS_MODULES.filter((m) => m.level === 'Beginner')).toHaveLength(8);
    expect(ROBOTICS_MODULES.filter((m) => m.level === 'Intermediate')).toHaveLength(6);
    expect(ROBOTICS_MODULES.filter((m) => m.level === 'Advanced')).toHaveLength(6);
    expect(ALL_ROBOTICS_LESSONS.length).toBeGreaterThanOrEqual(20);
    for (const l of ALL_ROBOTICS_LESSONS) {
      expect(l.whatIsIt.length).toBeGreaterThan(20);
      expect(l.mcqs).toHaveLength(5);
      expect(l.interviewQA).toHaveLength(5);
    }
  });

  it('includes 18 robotics companies and 25 guided projects', () => {
    expect(ROBOTICS_COMPANIES).toHaveLength(18);
    expect(ROBOTICS_COMPANIES.filter((c) => c.category === 'Indian Robotics')).toHaveLength(5);
    expect(ROBOTICS_PROJECTS).toHaveLength(25);
  });

  it('simulates obstacle avoidance and PID speed control deterministically', () => {
    let sim = createInitialRobotSim();
    expect(sim.mode).toBe('STOPPED');

    sim = stepRobotSim(sim, 60, 1.2, 0.25, 0.08);
    expect(sim.mode).toBe('CRUISE');
    expect(sim.rpmActual).toBeGreaterThan(0);

    sim = stepRobotSim(sim, 15, 1.2, 0.25, 0.08);
    expect(sim.mode).toBe('AVOID_TURN');
    expect(sim.leftPwm).toBeLessThan(0);
  });
});

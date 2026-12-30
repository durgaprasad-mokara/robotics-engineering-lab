import { describe, expect, it } from 'vitest';
import { ELECTRONICS_EQUIPMENT_LIBRARY, generateEquipmentPlans } from '../src/engine/lab3d/catalog';
import {
  buildSimulatedCloudPayload,
  createInitialFiveTankState,
  stepFiveTankSimulation,
} from '../src/engine/lab3d/waterTank5Sim';
import { getMissingNavigationSections } from '../src/engine/overviewDirectory';
import {
  buildIdempotentNotifications,
  canPerformAction,
  computeAttendanceDurationMs,
  computeProjectProgressPct,
  createStarterPlatformState,
  detectTimetableConflicts,
  generateDailyPlanProposal,
  getLocalDateString,
  isTaskBlocked,
} from '../src/engine/platform/engine';
import type { AttendanceRecord, TimetableBlock } from '../src/engine/platform/types';

describe('ROBOTICS & IoT LAB Unified Platform Engine', () => {
  it('enforces RBAC permissions and prevents unauthorized actions', () => {
    expect(canPerformAction('project_manager', 'create_project')).toBe(true);
    expect(canPerformAction('project_manager', 'assign_task')).toBe(true);
    expect(canPerformAction('engineer', 'create_project')).toBe(false);
    expect(canPerformAction('engineer', 'execute_task')).toBe(true);
    expect(canPerformAction('viewer', 'execute_task')).toBe(false);
    expect(canPerformAction('viewer', 'view_only')).toBe(true);
  });

  it('detects FS/SS/FF task dependencies and computes project progress from real task states', () => {
    const state = createStarterPlatformState();
    const task1 = state.tasks[0]!;
    const task2 = state.tasks[1]!; // FS dependency on task-1
    expect(isTaskBlocked(task2, state.tasks)).toBe(true);

    task1.status = 'completed';
    expect(isTaskBlocked(task2, state.tasks)).toBe(false);
    expect(computeProjectProgressPct(state.projects[0]!.id, state.tasks)).toBe(50);
  });

  it('builds 3-hour (180-min) daily schedule and detects overlapping timetable conflicts', () => {
    const state = createStarterPlatformState();
    const plan = generateDailyPlanProposal('2026-12-30', 3, '09:00', state.tasks);
    expect(plan.length).toBe(7);
    expect(plan[0]!.startTime).toBe('09:00');
    expect(plan[6]!.endTime).toBe('12:00');
    expect(detectTimetableConflicts(plan).length).toBe(0);

    const overlapping: TimetableBlock[] = [
      ...plan,
      { id: 'overlap', date: '2026-12-30', startTime: '09:30', endTime: '10:00', title: 'Conflict', kind: 'task', approved: false },
    ];
    expect(detectTimetableConflicts(overlapping).length).toBeGreaterThan(0);
  });

  it('calculates attendance duration, Asia/Kolkata date, and idempotent overdue reminders', () => {
    const dateStr = getLocalDateString(Date.UTC(2026, 11, 30, 18, 45), 'Asia/Kolkata'); // 00:15 IST next day
    expect(dateStr).toBe('2026-12-31');

    const att: AttendanceRecord = {
      id: 'att-1',
      userId: 'u1',
      localDate: '2026-12-30',
      timezone: 'Asia/Kolkata',
      checkInAt: 1000,
      sessions: [{ id: 's1', startedAt: 1000, endedAt: 3601_000, accumulatedMs: 3600_000, state: 'completed' }],
      breaks: [{ id: 'b1', startedAt: 2000, endedAt: 602_000, durationMs: 600_000 }],
      activeWorkMs: 0,
      totalBreakMs: 0,
      status: 'present',
      notes: '',
      corrections: [],
    };
    const dur = computeAttendanceDurationMs(att);
    expect(dur.activeWorkMs).toBe(3600_000);
    expect(dur.totalBreakMs).toBe(600_000);

    const state = createStarterPlatformState();
    state.tasks[0]!.dueDate = '2026-12-01'; // overdue
    const n1 = buildIdempotentNotifications(state.tasks, [], '2026-12-30');
    expect(n1.some((n) => n.title.includes('Overdue Task'))).toBe(true);
    // Overdue task is never auto-completed
    expect(state.tasks[0]!.status).not.toBe('completed');
    // Idempotent: running again does not duplicate
    const n2 = buildIdempotentNotifications(state.tasks, n1, '2026-12-30');
    expect(n2.length).toBe(n1.length);
  });

  it('includes 100% of existing navigation sections in the Overview directory', () => {
    expect(getMissingNavigationSections()).toEqual([]);
  });

  it('powers the 3D Engineering Lab: Equipment Advisor plans and 5-Tank Radar LoRaWAN simulation', () => {
    expect(ELECTRONICS_EQUIPMENT_LIBRARY.length).toBeGreaterThanOrEqual(10);
    const plans = generateEquipmentPlans('Industrial IoT', 'Monitor 5 water tanks with 5 radar sensors and LoRaWAN gateway');
    expect(plans.length).toBe(3);
    expect(plans[2]!.tier).toContain('Industrial');
    expect(plans[2]!.items.some((i) => i.qty === 5)).toBe(true);

    const s0 = createInitialFiveTankState();
    expect(s0.tanks.length).toBe(5);
    expect(s0.tanks[0]!.levelPercent).toBe(75);
    const payload = buildSimulatedCloudPayload(s0.tanks[0]!);
    expect(payload.simulation).toBe(true);
    expect(payload.tank_id).toBe('TANK_01');
    const s1 = stepFiveTankSimulation(s0);
    expect(s1.uplinkCount).toBe(2);
  });
});

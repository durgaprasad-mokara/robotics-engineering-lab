import type {
  AttendanceRecord,
  EngineeringTask,
  ManagedProject,
  PlatformNotification,
  PlatformRole,
  PlatformStateData,
  TimetableBlock,
} from './types';

export type PlatformAction =
  | 'create_project'
  | 'edit_project'
  | 'assign_task'
  | 'execute_task'
  | 'approve_task'
  | 'manage_roles'
  | 'view_only';

const ROLE_MATRIX: Record<PlatformRole, Set<PlatformAction>> = {
  super_admin: new Set(['create_project', 'edit_project', 'assign_task', 'execute_task', 'approve_task', 'manage_roles', 'view_only']),
  admin: new Set(['create_project', 'edit_project', 'assign_task', 'execute_task', 'approve_task', 'manage_roles', 'view_only']),
  project_manager: new Set(['create_project', 'edit_project', 'assign_task', 'execute_task', 'approve_task', 'view_only']),
  engineer: new Set(['execute_task', 'view_only']),
  learner: new Set(['execute_task', 'view_only']),
  viewer: new Set(['view_only']),
};

export function canPerformAction(role: PlatformRole, action: PlatformAction): boolean {
  return ROLE_MATRIX[role]?.has(action) ?? false;
}

export function getLocalDateString(ts = Date.now(), timezone = 'Asia/Kolkata'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date(ts));
    const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const m = parts.find((p) => p.type === 'month')?.value ?? '01';
    const d = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${y}-${m}-${d}`;
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

export function isTaskBlocked(task: EngineeringTask, allTasks: readonly EngineeringTask[]): boolean {
  for (const dep of task.dependencies) {
    const pred = allTasks.find((t) => t.id === dep.predecessorId);
    if (!pred) continue;
    if (dep.type === 'FS' && pred.status !== 'completed') return true;
    if (dep.type === 'SS' && (pred.status === 'backlog' || pred.status === 'assigned' || pred.status === 'not_started')) return true;
    if (dep.type === 'FF' && pred.status !== 'completed') return true;
  }
  return false;
}

export function computeProjectProgressPct(projectId: string, tasks: readonly EngineeringTask[]): number {
  const projTasks = tasks.filter((t) => t.projectId === projectId && t.status !== 'cancelled');
  if (projTasks.length === 0) return 0;
  const done = projTasks.filter((t) => t.status === 'completed').length;
  return Math.round((done / projTasks.length) * 100);
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function fromMinutes(total: number): string {
  const clamped = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function detectTimetableConflicts(blocks: readonly TimetableBlock[]): Array<[TimetableBlock, TimetableBlock]> {
  const conflicts: Array<[TimetableBlock, TimetableBlock]> = [];
  const byDate = new Map<string, TimetableBlock[]>();
  for (const b of blocks) {
    const arr = byDate.get(b.date) ?? [];
    arr.push(b);
    byDate.set(b.date, arr);
  }
  for (const dayBlocks of byDate.values()) {
    const sorted = [...dayBlocks].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i]!;
        const b = sorted[j]!;
        if (toMinutes(b.startTime) < toMinutes(a.endTime)) {
          conflicts.push([a, b]);
        }
      }
    }
  }
  return conflicts;
}

/**
 * Builds a recommended daily schedule for 2h, 3h (default 180-min template), 4h, or custom hours.
 * Never silently overwrites existing user schedules—returns proposed blocks for approval.
 */
export function generateDailyPlanProposal(
  date: string,
  hours: number,
  startHour = '09:00',
  pendingTasks: readonly EngineeringTask[],
): TimetableBlock[] {
  const totalMin = Math.max(60, Math.round(hours * 60));
  const scale = totalMin / 180;
  const template: Array<{ title: string; kind: TimetableBlock['kind']; mins: number }> = [
    { title: 'Planning and revision', kind: 'planning', mins: Math.round(15 * scale) },
    { title: 'Technical learning', kind: 'learning', mins: Math.round(45 * scale) },
    { title: 'Break', kind: 'break', mins: Math.round(10 * scale) },
    { title: pendingTasks[0] ? `Practical: ${pendingTasks[0].title}` : 'Practical engineering', kind: 'practical', mins: Math.round(50 * scale) },
    { title: 'Break', kind: 'break', mins: Math.round(10 * scale) },
    { title: pendingTasks[1] ? `Project: ${pendingTasks[1].title}` : 'Project development', kind: 'development', mins: Math.round(35 * scale) },
    { title: 'Testing and feedback', kind: 'testing', mins: Math.max(10, totalMin - (Math.round(15 * scale) + Math.round(45 * scale) + Math.round(10 * scale) + Math.round(50 * scale) + Math.round(10 * scale) + Math.round(35 * scale))) },
  ];

  let cursor = toMinutes(startHour);
  return template.map((slot, idx) => {
    const startTime = fromMinutes(cursor);
    cursor += slot.mins;
    const endTime = fromMinutes(cursor);
    return {
      id: `plan-${date}-${idx}`,
      date,
      startTime,
      endTime,
      title: slot.title,
      kind: slot.kind,
      taskId: idx === 3 ? pendingTasks[0]?.id : idx === 5 ? pendingTasks[1]?.id : undefined,
      approved: false,
    };
  });
}

export function computeAttendanceDurationMs(record: AttendanceRecord, now = Date.now()): { activeWorkMs: number; totalBreakMs: number } {
  let work = 0;
  for (const s of record.sessions) {
    if (s.state === 'completed' || s.state === 'paused') work += s.accumulatedMs;
    else if (s.state === 'running') work += s.accumulatedMs + Math.max(0, now - (s.pausedAt ?? s.startedAt));
  }
  let brk = 0;
  for (const b of record.breaks) {
    brk += b.endedAt ? b.durationMs : Math.max(0, now - b.startedAt);
  }
  return { activeWorkMs: work, totalBreakMs: brk };
}

export function buildIdempotentNotifications(
  tasks: readonly EngineeringTask[],
  existing: readonly PlatformNotification[],
  todayDate: string,
): PlatformNotification[] {
  const keys = new Set(existing.map((n) => n.idempotencyKey));
  const added: PlatformNotification[] = [];
  for (const t of tasks) {
    if (t.status === 'completed' || t.status === 'cancelled') continue;
    if (t.dueDate < todayDate) {
      const k = `overdue:${t.id}:${todayDate}`;
      if (!keys.has(k)) {
        added.push({
          id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          idempotencyKey: k,
          category: 'task',
          priority: 'critical',
          title: `Overdue Task: ${t.title}`,
          message: `Due date ${t.dueDate} has passed. Task remains ${t.status} until completed.`,
          read: false,
          createdAt: Date.now(),
        });
      }
    }
    if (isTaskBlocked(t, tasks)) {
      const k = `blocked:${t.id}:${todayDate}`;
      if (!keys.has(k)) {
        added.push({
          id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          idempotencyKey: k,
          category: 'task',
          priority: 'high',
          title: `Blocked Task: ${t.title}`,
          message: 'Waiting on predecessor dependency.',
          read: false,
          createdAt: Date.now(),
        });
      }
    }
  }
  return [...added, ...existing].slice(0, 100);
}

export function createStarterPlatformState(): PlatformStateData {
  const today = getLocalDateString(Date.now(), 'Asia/Kolkata');
  const projId = 'proj-lg5310-iiot';
  const projects: ManagedProject[] = [
    {
      id: projId,
      title: 'ElMeasure LG+ 5310 Industrial Energy Telemetry',
      description: 'Connect USB-to-RS485 energy meter, decode FLOAT32 registers, and build live monitoring.',
      objective: 'Real-time 3-phase power monitoring and diagnostics.',
      category: 'Industrial IoT & Modbus',
      owner: 'Lead Engineer',
      team: ['Lead Engineer', 'Firmware Engineer'],
      startDate: today,
      targetDate: '2027-01-30',
      priority: 'high',
      stage: 'development',
      technologies: ['Modbus RTU', 'RS485', 'TypeScript', 'Web Serial'],
      hardwareRequirements: ['ElMeasure LG+ 5310', 'Isolated USB-to-RS485 Adapter', '120Ω Terminators'],
      softwareRequirements: ['ROBOTICS & IoT LAB', 'Modbus Studio'],
      milestones: [
        { id: 'ms-1', title: 'RS485 Bench Wiring & Continuity Check', dueDate: today, completed: true },
        { id: 'ms-2', title: 'Verify 31-Register Map on Live Meter', dueDate: '2027-01-10', completed: false },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ];

  const tasks: EngineeringTask[] = [
    {
      id: 'task-1',
      title: 'Verify USB-to-RS485 COM Port & 9600 8E1 Framing',
      description: 'Confirm meter front-panel baud rate (9600), parity (Even), and Slave ID (1).',
      projectId: projId,
      phase: 'Hardware Integration',
      category: 'hardware_integration',
      assignedTo: 'Lead Engineer',
      assignedBy: 'Project Manager',
      startDate: today,
      dueDate: today,
      estimatedMinutes: 45,
      actualMinutes: 0,
      priority: 'high',
      status: 'in_progress',
      dependencies: [],
      subtasks: [{ id: 'st-1', title: 'Check A/B polarity and 120Ω termination', done: true }],
      deliverables: ['Verified COM port screenshot'],
      comments: [],
      approvalHistory: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
    {
      id: 'task-2',
      title: 'Validate FLOAT32 Word Order (CDAB vs ABCD) against LCD',
      description: 'Compare decoded VLL Average (40133) against the meter front-panel display.',
      projectId: projId,
      phase: 'Testing',
      category: 'testing',
      assignedTo: 'Lead Engineer',
      assignedBy: 'Project Manager',
      startDate: today,
      dueDate: '2027-01-05',
      estimatedMinutes: 35,
      actualMinutes: 0,
      priority: 'medium',
      status: 'not_started',
      dependencies: [{ predecessorId: 'task-1', type: 'FS' }],
      subtasks: [],
      deliverables: ['Endianness verification report'],
      comments: [],
      approvalHistory: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ];

  return {
    timezone: 'Asia/Kolkata',
    activeUser: 'Lead Engineer',
    activeRole: 'project_manager',
    dailyHoursTarget: 3,
    projects,
    tasks,
    attendance: [],
    timetable: generateDailyPlanProposal(today, 3, '09:00', tasks),
    notifications: [],
    quietHours: { enabled: false, start: '22:00', end: '07:00' },
    feedback: [],
    testCases: [
      {
        id: 'qa-1',
        projectId: projId,
        title: 'LG+ 5310 Block 1 FC03 Read (40101–40159)',
        kind: 'hardware',
        expectedResult: 'Valid CRC-16 and 30 decoded FLOAT32 values matching LCD',
        actualResult: 'Verified on Simulated LG+ 5310; pending physical meter',
        status: 'pending',
        firmwareOrCodeVersion: 'v1.0.0',
        safetyChecked: true,
        updatedAt: Date.now(),
      },
    ],
    bugs: [],
    documents: [
      {
        id: 'doc-lgp',
        title: 'ElMeasure Little Genius Plus Programming Guide (PG/LGP/R06/0113)',
        folder: 'Datasheets / Energy Meters',
        fileType: 'PDF',
        projectId: projId,
        tags: ['Modbus RTU', 'LG+ 5310', 'Energy Meter'],
        version: 'R06/0113',
        summary: 'Official 31-register Modbus RTU holding register map (40101–40217), setup steps 1–28, and technical specs.',
        updatedAt: Date.now(),
      },
    ],
    auditLogs: [],
  };
}

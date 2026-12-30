'use client';
import { useEffect, useMemo, useState } from 'react';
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
} from '@/engine/platform/engine';
import type {
  AttendanceRecord,
  DailyFeedbackEntry,
  EngineeringTask,
  ManagedProject,
  PlatformRole,
  PlatformStateData,
  ProjectLifecycleStage,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from '@/engine/platform/types';
import { download } from '@/platform/download';
import { useApp } from '@/state/store';

type HubTab =
  | 'dashboard'
  | 'tasks'
  | 'projects'
  | 'timetable'
  | 'attendance'
  | 'feedback'
  | 'notifications'
  | 'qa'
  | 'docs'
  | 'reports';

const STORAGE_KEY = 'ev_unified_platform_v1';

const LIFECYCLE_STAGES: ProjectLifecycleStage[] = [
  'idea', 'research', 'planning', 'design', 'development', 'hardware_integration', 'testing', 'review', 'deployment', 'completed',
];

const TASK_STATUSES: TaskStatus[] = [
  'backlog', 'assigned', 'not_started', 'in_progress', 'paused', 'blocked', 'under_review', 'changes_requested', 'completed', 'cancelled',
];

export default function PlatformWorkspaceView() {
  const { progress } = useApp();
  const S = useApp.getState();

  const [data, setData] = useState<PlatformStateData>(() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) return JSON.parse(raw) as PlatformStateData;
    } catch { /* fallback */ }
    return createStarterPlatformState();
  });

  const [tab, setTab] = useState<HubTab>('dashboard');
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [taskViewMode, setTaskViewMode] = useState<'list' | 'kanban'>('list');

  // New Task Form
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskProj, setNewTaskProj] = useState(data.projects[0]?.id ?? '');
  const [newTaskCat, setNewTaskCat] = useState<TaskCategory>('development');
  const [newTaskPrio, setNewTaskPrio] = useState<TaskPriority>('medium');
  const [newTaskDue, setNewTaskDue] = useState(() => getLocalDateString(Date.now(), data.timezone));
  const [newTaskMins, setNewTaskMins] = useState(45);

  // New Project Form
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjCat, setNewProjCat] = useState('Robotics & IoT');

  // Daily Feedback Form
  const [fbLearned, setFbLearned] = useState('');
  const [fbCompleted, setFbCompleted] = useState('');
  const [fbPractical, setFbPractical] = useState('');
  const [fbProblems, setFbProblems] = useState('');
  const [fbImprove, setFbImprove] = useState('');
  const [fbTechRating, setFbTechRating] = useState(4);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* ignore */ }
  }, [data]);

  useEffect(() => {
    const t = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const today = getLocalDateString(nowTs, data.timezone);
  const liveClock = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: data.timezone,
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date(nowTs));
    } catch {
      return new Date(nowTs).toLocaleString();
    }
  }, [nowTs, data.timezone]);

  const audit = (action: string, entity: string, detail: string) => {
    setData((prev) => ({
      ...prev,
      auditLogs: [
        { id: `aud-${Date.now().toString(36)}`, at: Date.now(), actor: prev.activeUser, role: prev.activeRole, action, entity, detail },
        ...prev.auditLogs,
      ].slice(0, 120),
    }));
  };

  // Sync notifications idempotently
  useEffect(() => {
    const nextNotifs = buildIdempotentNotifications(data.tasks, data.notifications, today);
    if (nextNotifs.length !== data.notifications.length) {
      setData((p) => ({ ...p, notifications: nextNotifs }));
    }
  }, [data.tasks, today]);

  const todayAtt = data.attendance.find((a) => a.localDate === today);
  const attDur = todayAtt ? computeAttendanceDurationMs(todayAtt, nowTs) : { activeWorkMs: 0, totalBreakMs: 0 };
  const activeSession = todayAtt?.sessions.find((s) => s.state === 'running' || s.state === 'paused');

  const checkIn = () => {
    if (todayAtt?.checkInAt) return;
    const rec: AttendanceRecord = {
      id: `att-${today}`,
      userId: data.activeUser,
      localDate: today,
      timezone: data.timezone,
      checkInAt: Date.now(),
      sessions: [],
      breaks: [],
      activeWorkMs: 0,
      totalBreakMs: 0,
      status: 'present',
      notes: '',
      corrections: [],
    };
    setData((p) => ({ ...p, attendance: [rec, ...p.attendance] }));
    audit('CHECK_IN', 'attendance', `Checked in at ${today} (${data.timezone})`);
    S.say('Checked in.');
  };

  const checkOut = () => {
    if (!todayAtt) return;
    const now = Date.now();
    setData((p) => ({
      ...p,
      attendance: p.attendance.map((a) => {
        if (a.id !== todayAtt.id) return a;
        const sessions = a.sessions.map((s) =>
          s.state === 'running'
            ? { ...s, state: 'completed' as const, endedAt: now, accumulatedMs: s.accumulatedMs + (now - (s.pausedAt ?? s.startedAt)) }
            : s.state === 'paused'
              ? { ...s, state: 'completed' as const, endedAt: now }
              : s,
        );
        const dur = computeAttendanceDurationMs({ ...a, sessions }, now);
        return { ...a, checkOutAt: now, sessions, activeWorkMs: dur.activeWorkMs, totalBreakMs: dur.totalBreakMs };
      }),
    }));
    audit('CHECK_OUT', 'attendance', `Checked out at ${today}`);
    S.say('Checked out.');
  };

  const startWorkSession = () => {
    if (!todayAtt) { checkIn(); return; }
    if (activeSession) return;
    const now = Date.now();
    setData((p) => ({
      ...p,
      attendance: p.attendance.map((a) =>
        a.id === todayAtt.id
          ? { ...a, sessions: [...a.sessions, { id: `ws-${now.toString(36)}`, startedAt: now, accumulatedMs: 0, state: 'running' }] }
          : a,
      ),
    }));
    audit('START_SESSION', 'work_session', 'Started work session');
  };

  const togglePauseSession = () => {
    if (!todayAtt || !activeSession) return;
    const now = Date.now();
    setData((p) => ({
      ...p,
      attendance: p.attendance.map((a) => {
        if (a.id !== todayAtt.id) return a;
        const sessions = a.sessions.map((s) => {
          if (s.id !== activeSession.id) return s;
          if (s.state === 'running') {
            return { ...s, state: 'paused' as const, accumulatedMs: s.accumulatedMs + (now - (s.pausedAt ?? s.startedAt)), pausedAt: now };
          }
          return { ...s, state: 'running' as const, pausedAt: now };
        });
        return { ...a, sessions };
      }),
    }));
  };

  const createTask = () => {
    if (!canPerformAction(data.activeRole, 'assign_task')) {
      S.say(`Role "${data.activeRole}" cannot create/assign tasks.`);
      return;
    }
    if (!newTaskTitle.trim()) return;
    const t: EngineeringTask = {
      id: `task-${Date.now().toString(36)}`,
      title: newTaskTitle.trim(),
      description: '',
      projectId: newTaskProj || data.projects[0]?.id || 'general',
      phase: 'Development',
      category: newTaskCat,
      assignedTo: data.activeUser,
      assignedBy: data.activeUser,
      startDate: today,
      dueDate: newTaskDue,
      estimatedMinutes: newTaskMins,
      actualMinutes: 0,
      priority: newTaskPrio,
      status: 'not_started',
      dependencies: [],
      subtasks: [],
      deliverables: [],
      comments: [],
      approvalHistory: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setData((p) => ({ ...p, tasks: [t, ...p.tasks] }));
    setNewTaskTitle('');
    audit('CREATE_TASK', t.id, t.title);
  };

  const createProject = () => {
    if (!canPerformAction(data.activeRole, 'create_project')) {
      S.say(`Role "${data.activeRole}" cannot create projects.`);
      return;
    }
    if (!newProjTitle.trim()) return;
    const np: ManagedProject = {
      id: `proj-${Date.now().toString(36)}`,
      title: newProjTitle.trim(),
      description: 'Engineering project managed in ROBOTICS & IoT LAB.',
      objective: 'Deliver tested hardware/software solution.',
      category: newProjCat,
      owner: data.activeUser,
      team: [data.activeUser],
      startDate: today,
      targetDate: newTaskDue,
      priority: 'medium',
      stage: 'planning',
      technologies: [],
      hardwareRequirements: [],
      softwareRequirements: [],
      milestones: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setData((p) => ({ ...p, projects: [np, ...p.projects] }));
    setNewProjTitle('');
    audit('CREATE_PROJECT', np.id, np.title);
  };

  const submitFeedback = () => {
    const entry: DailyFeedbackEntry = {
      id: `fb-${Date.now().toString(36)}`,
      date: today,
      learned: fbLearned,
      completedTasks: fbCompleted,
      practicalWork: fbPractical,
      projectProgress: fbProblems,
      problems: fbProblems,
      solved: '',
      pending: '',
      improveTomorrow: fbImprove,
      ratings: {
        technicalUnderstanding: fbTechRating,
        practicalImplementation: fbTechRating,
        projectDevelopment: fbTechRating,
        problemSolving: fbTechRating,
        timeManagement: fbTechRating,
        documentation: fbTechRating,
      },
      aiSummary: `Recorded ${completedTasks.length} completed task(s) and ${(attDur.activeWorkMs / 3600_000).toFixed(2)}h active work on ${today}.`,
      createdAt: Date.now(),
    };
    setData((p) => ({ ...p, feedback: [entry, ...p.feedback] }));
    setFbLearned(''); setFbCompleted(''); setFbPractical(''); setFbProblems(''); setFbImprove('');
    audit('SUBMIT_FEEDBACK', entry.id, `Daily review for ${today}`);
    S.say('Daily feedback saved.');
  };

  const completedTasks = data.tasks.filter((t) => t.status === 'completed');
  const pendingTasks = data.tasks.filter((t) => t.status !== 'completed' && t.status !== 'cancelled');
  const overdueTasks = pendingTasks.filter((t) => t.dueDate < today);
  const unreadNotifs = data.notifications.filter((n) => !n.read).length;
  const conflicts = useMemo(() => detectTimetableConflicts(data.timetable), [data.timetable]);

  const modbusDoneCount = Object.values(progress.modbusDone ?? {}).filter(Boolean).length;
  const roboticsDoneCount = Object.values(progress.roboticsDone ?? {}).filter(Boolean).length;
  const embeddedDoneCount = Object.values(progress.embeddedDone ?? {}).filter(Boolean).length;

  const exportReportCsv = () => {
    const bom = '\uFEFF';
    const meta = `Report,ROBOTICS & IoT LAB Unified Report\nGenerated,${new Date().toISOString()}\nTimezone,${data.timezone}\nActive User,${data.activeUser}\nRole,${data.activeRole}\n\n`;
    const header = 'Task ID,Title,Project,Category,Priority,Status,Due Date,Est Min,Actual Min\n';
    const rows = data.tasks.map((t) =>
      [t.id, `"${t.title.replace(/"/g, '""')}"`, t.projectId, t.category, t.priority, t.status, t.dueDate, t.estimatedMinutes, t.actualMinutes].join(','),
    );
    download(`robotics_iot_lab_report_${today}.csv`, bom + meta + header + rows.join('\n'));
  };

  return (
    <div className="mb-shell">
      <header className="mb-top">
        <div>
          <strong>ROBOTICS &amp; IoT LAB · Execution &amp; Management Hub</strong>
          <small className="dim">{liveClock} ({data.timezone}) · Role: {data.activeRole.toUpperCase()}</small>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select aria-label="Role" value={data.activeRole} onChange={(e) => setData((p) => ({ ...p, activeRole: e.target.value as PlatformRole }))}>
            <option value="super_admin">Super Admin</option>
            <option value="admin">Admin</option>
            <option value="project_manager">Project Manager</option>
            <option value="engineer">Engineer</option>
            <option value="learner">Learner</option>
            <option value="viewer">Viewer (Read-Only)</option>
          </select>
          <button type="button" className={todayAtt?.checkInAt ? '' : 'pri'} onClick={checkIn} disabled={Boolean(todayAtt?.checkInAt)}>
            {todayAtt?.checkInAt ? '✓ Checked In' : 'Check In'}
          </button>
          <button type="button" onClick={() => setTab('notifications')}>
            🔔 {unreadNotifs}
          </button>
        </div>
      </header>

      <nav className="mb-nav" aria-label="Execution Hub Tabs">
        {(
          [
            ['dashboard', '1. Master Dashboard'],
            ['tasks', `2. Tasks (${pendingTasks.length})`],
            ['projects', `3. Projects (${data.projects.length})`],
            ['timetable', '4. Daily Planner & Timetable'],
            ['attendance', '5. Attendance & Sessions'],
            ['feedback', '6. Daily Feedback'],
            ['qa', '7. QA & Testing'],
            ['notifications', `8. Notifications (${unreadNotifs})`],
            ['docs', '9. Knowledge Library'],
            ['reports', '10. Reports & Audit'],
          ] as Array<[HubTab, string]>
        ).map(([id, lbl]) => (
          <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{lbl}</button>
        ))}
      </nav>

      <div className="mb-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {tab === 'dashboard' && (
          <>
            <div className="mb-kpi-grid">
              <div className="mb-kpi"><b>{todayAtt?.status?.toUpperCase() ?? 'NOT CHECKED IN'}</b><span>Attendance ({today})</span></div>
              <div className="mb-kpi"><b>{(attDur.activeWorkMs / 3600_000).toFixed(2)}h / {data.dailyHoursTarget}h</b><span>Actual vs Planned Hours</span></div>
              <div className="mb-kpi"><b style={{ color: 'var(--ok)' }}>{completedTasks.length}</b><span>Tasks Completed</span></div>
              <div className="mb-kpi"><b style={{ color: 'var(--bl)' }}>{pendingTasks.length}</b><span>Tasks Pending</span></div>
              <div className="mb-kpi"><b style={{ color: 'var(--red)' }}>{overdueTasks.length}</b><span>Overdue Tasks</span></div>
              <div className="mb-kpi"><b>{modbusDoneCount + roboticsDoneCount + embeddedDoneCount}</b><span>Lessons Completed</span></div>
            </div>

            <div className="mb-grid-2">
              <section className="mb-card">
                <h2 style={{ margin: '0 0 8px' }}>What Should I Do Today? ({data.dailyHoursTarget}h Plan)</h2>
                {data.timetable.filter((b) => b.date === today).map((b) => (
                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--ln)', fontSize: 13.5 }}>
                    <span><code>{b.startTime}–{b.endTime}</code> {b.title}</span>
                    <span className={`mb-badge ${b.approved ? 'ok' : 'warn'}`}>{b.approved ? 'Approved' : 'Proposed'}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="pri" onClick={() => setTab('timetable')}>Open Planner</button>
                  <button type="button" onClick={() => setTab('tasks')}>Add Task</button>
                  <button type="button" onClick={() => S.go('modbus')}>Open Modbus Lab</button>
                </div>
              </section>

              <section className="mb-card">
                <h2 style={{ margin: '0 0 8px' }}>Active Engineering Projects</h2>
                {data.projects.map((p) => {
                  const pct = computeProjectProgressPct(p.id, data.tasks);
                  return (
                    <div key={p.id} className="mb-subcard" style={{ marginBottom: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <strong>{p.title}</strong>
                        <span className="mb-badge">{p.stage} · {pct}%</span>
                      </div>
                      <small className="dim">Owner: {p.owner} · Target: {p.targetDate}</small>
                    </div>
                  );
                })}
              </section>
            </div>
          </>
        )}

        {tab === 'tasks' && (
          <section className="mb-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <h2 style={{ margin: 0 }}>Advanced Task &amp; Dependency Manager</h2>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className={taskViewMode === 'list' ? 'pri' : ''} onClick={() => setTaskViewMode('list')}>List</button>
                <button type="button" className={taskViewMode === 'kanban' ? 'pri' : ''} onClick={() => setTaskViewMode('kanban')}>Kanban</button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <input value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="New engineering task title…" style={{ flex: '1 1 220px' }} />
              <select value={newTaskProj} onChange={(e) => setNewTaskProj(e.target.value)}>
                {data.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
              <select value={newTaskCat} onChange={(e) => setNewTaskCat(e.target.value as TaskCategory)}>
                <option value="learning">Learning</option>
                <option value="research">Research</option>
                <option value="development">Development</option>
                <option value="hardware_integration">Hardware Integration</option>
                <option value="testing">Testing</option>
                <option value="documentation">Documentation</option>
              </select>
              <select value={newTaskPrio} onChange={(e) => setNewTaskPrio(e.target.value as TaskPriority)}>
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
              </select>
              <input type="date" value={newTaskDue} onChange={(e) => setNewTaskDue(e.target.value)} />
              <input type="number" min={10} max={480} value={newTaskMins} onChange={(e) => setNewTaskMins(Number(e.target.value) || 30)} style={{ width: 75 }} title="Est. minutes" />
              <button type="button" className="pri" onClick={createTask}>+ Add Task</button>
            </div>

            {taskViewMode === 'list' ? (
              <div className="scroll">
                <table className="tb">
                  <thead><tr><th>Task</th><th>Category</th><th>Priority</th><th>Due</th><th>Est</th><th>Status</th><th>Deps</th></tr></thead>
                  <tbody>
                    {data.tasks.map((t) => {
                      const blocked = isTaskBlocked(t, data.tasks);
                      return (
                        <tr key={t.id}>
                          <td><strong>{t.title}</strong></td>
                          <td>{t.category}</td>
                          <td><span className={`mb-badge ${t.priority === 'critical' ? 'bad' : t.priority === 'high' ? 'warn' : ''}`}>{t.priority}</span></td>
                          <td>{t.dueDate}</td>
                          <td>{t.estimatedMinutes}m</td>
                          <td>
                            <select
                              value={t.status}
                              onChange={(e) => {
                                const next = e.target.value as TaskStatus;
                                setData((p) => ({ ...p, tasks: p.tasks.map((x) => (x.id === t.id ? { ...x, status: next, updatedAt: Date.now() } : x)) }));
                                audit('UPDATE_TASK', t.id, `Status -> ${next}`);
                              }}
                            >
                              {TASK_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </td>
                          <td>{blocked ? <span className="mb-badge bad">BLOCKED</span> : 'Clear'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                {(['not_started', 'in_progress', 'under_review', 'completed'] as TaskStatus[]).map((col) => (
                  <div key={col} className="mb-subcard">
                    <strong style={{ textTransform: 'uppercase', fontSize: 12 }}>{col.replace('_', ' ')}</strong>
                    {data.tasks.filter((t) => t.status === col).map((t) => (
                      <div key={t.id} className="mb-card" style={{ marginTop: 8, padding: 10 }}>
                        <div style={{ fontWeight: 600, fontSize: 13.5 }}>{t.title}</div>
                        <small className="dim">{t.dueDate} · {t.estimatedMinutes}m</small>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'projects' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 10px' }}>Project Lifecycle Management</h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <input value={newProjTitle} onChange={(e) => setNewProjTitle(e.target.value)} placeholder="New project title…" style={{ flex: '1 1 240px' }} />
              <input value={newProjCat} onChange={(e) => setNewProjCat(e.target.value)} placeholder="Category…" />
              <button type="button" className="pri" onClick={createProject}>Create Project</button>
            </div>
            {data.projects.map((p) => (
              <div key={p.id} className="mb-subcard" style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <strong>{p.title}</strong> ({computeProjectProgressPct(p.id, data.tasks)}% complete)
                    <small className="dim">{p.description}</small>
                  </div>
                  <select
                    value={p.stage}
                    onChange={(e) => setData((prev) => ({ ...prev, projects: prev.projects.map((x) => (x.id === p.id ? { ...x, stage: e.target.value as ProjectLifecycleStage } : x)) }))}
                  >
                    {LIFECYCLE_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
              </div>
            ))}
          </section>
        )}

        {tab === 'timetable' && (
          <section className="mb-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <div>
                <h2 style={{ margin: 0 }}>Intelligent Daily Planner (2h / 3h / 4h / Custom)</h2>
                <small className="dim">Proposes schedule blocks from pending tasks without overwriting approved slots.</small>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[2, 3, 4].map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={data.dailyHoursTarget === h ? 'pri' : ''}
                    onClick={() => {
                      const proposal = generateDailyPlanProposal(today, h, '09:00', pendingTasks);
                      setData((p) => ({ ...p, dailyHoursTarget: h, timetable: [...proposal, ...p.timetable.filter((b) => b.date !== today)] }));
                    }}
                  >
                    {h} Hours Plan
                  </button>
                ))}
                <button
                  type="button"
                  className="pri"
                  onClick={() => setData((p) => ({ ...p, timetable: p.timetable.map((b) => (b.date === today ? { ...b, approved: true } : b)) }))}
                >
                  Approve Today&apos;s Plan
                </button>
              </div>
            </div>
            {conflicts.length > 0 && (
              <div className="note bad" style={{ marginBottom: 10 }}>Detected {conflicts.length} overlapping timetable conflict(s)!</div>
            )}
            <table className="tb">
              <thead><tr><th>Time</th><th>Activity</th><th>Type</th><th>Status</th></tr></thead>
              <tbody>
                {data.timetable.filter((b) => b.date === today).map((b) => (
                  <tr key={b.id}>
                    <td><code>{b.startTime} – {b.endTime}</code></td>
                    <td>{b.title}</td>
                    <td>{b.kind}</td>
                    <td><span className={`mb-badge ${b.approved ? 'ok' : 'warn'}`}>{b.approved ? 'Approved' : 'Pending Approval'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === 'attendance' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Attendance &amp; Work Session Tracker ({data.timezone})</h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <button type="button" className="pri" onClick={checkIn} disabled={Boolean(todayAtt?.checkInAt)}>Check In</button>
              <button type="button" onClick={startWorkSession} disabled={!todayAtt || Boolean(activeSession)}>Start Work Session</button>
              <button type="button" onClick={togglePauseSession} disabled={!activeSession}>{activeSession?.state === 'paused' ? 'Resume Session' : 'Pause Session'}</button>
              <button type="button" className="dng" onClick={checkOut} disabled={!todayAtt || Boolean(todayAtt.checkOutAt)}>Check Out</button>
            </div>
            <div className="mb-kpi-grid">
              <div className="mb-kpi"><b>{todayAtt?.checkInAt ? new Date(todayAtt.checkInAt).toLocaleTimeString() : '—'}</b><span>Check-In</span></div>
              <div className="mb-kpi"><b>{todayAtt?.checkOutAt ? new Date(todayAtt.checkOutAt).toLocaleTimeString() : '—'}</b><span>Check-Out</span></div>
              <div className="mb-kpi"><b>{Math.round(attDur.activeWorkMs / 60000)} min</b><span>Active Work Time</span></div>
              <div className="mb-kpi"><b>{Math.round(attDur.totalBreakMs / 60000)} min</b><span>Break Time</span></div>
            </div>
          </section>
        )}

        {tab === 'feedback' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Daily Engineering Feedback &amp; Reflection</h2>
            <div style={{ display: 'grid', gap: 8 }}>
              <input value={fbLearned} onChange={(e) => setFbLearned(e.target.value)} placeholder="1. What did I learn today?" />
              <input value={fbCompleted} onChange={(e) => setFbCompleted(e.target.value)} placeholder="2. What tasks did I complete?" />
              <input value={fbPractical} onChange={(e) => setFbPractical(e.target.value)} placeholder="3. What practical work did I perform?" />
              <input value={fbProblems} onChange={(e) => setFbProblems(e.target.value)} placeholder="4. Problems encountered / solved?" />
              <input value={fbImprove} onChange={(e) => setFbImprove(e.target.value)} placeholder="5. What should I improve tomorrow?" />
              <label>
                <small className="dim">Self Rating (1–5): {fbTechRating}</small>
                <input type="range" min={1} max={5} value={fbTechRating} onChange={(e) => setFbTechRating(Number(e.target.value))} />
              </label>
              <button type="button" className="pri" onClick={submitFeedback}>Submit Daily Feedback</button>
            </div>
          </section>
        )}

        {tab === 'qa' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Project Quality &amp; Test Management</h2>
            <table className="tb">
              <thead><tr><th>Test Case</th><th>Kind</th><th>Expected</th><th>Actual</th><th>Status</th></tr></thead>
              <tbody>
                {data.testCases.map((tc) => (
                  <tr key={tc.id}>
                    <td>{tc.title}</td>
                    <td>{tc.kind}</td>
                    <td>{tc.expectedResult}</td>
                    <td>{tc.actualResult}</td>
                    <td>
                      <select
                        value={tc.status}
                        onChange={(e) => setData((p) => ({ ...p, testCases: p.testCases.map((x) => (x.id === tc.id ? { ...x, status: e.target.value as any } : x)) }))}
                      >
                        <option value="pending">pending</option><option value="pass">pass</option><option value="fail">fail</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === 'notifications' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Smart Notifications ({unreadNotifs} Unread)</h2>
            {data.notifications.length === 0 ? (
              <p className="dim">No notifications right now.</p>
            ) : (
              <ul className="sv">
                {data.notifications.map((n) => (
                  <li key={n.id}>
                    <span>
                      <strong>{n.title}</strong> <span className={`mb-badge ${n.priority === 'critical' ? 'bad' : 'warn'}`}>{n.priority}</span>
                      <small className="dim">{n.message}</small>
                    </span>
                    {!n.read && (
                      <button type="button" onClick={() => setData((p) => ({ ...p, notifications: p.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }))}>
                        Mark Read
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tab === 'docs' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Documentation &amp; Knowledge Library</h2>
            <table className="tb">
              <thead><tr><th>Title</th><th>Folder</th><th>Type</th><th>Version</th><th>Summary</th></tr></thead>
              <tbody>
                {data.documents.map((d) => (
                  <tr key={d.id}>
                    <td><strong>{d.title}</strong></td>
                    <td>{d.folder}</td>
                    <td>{d.fileType}</td>
                    <td>{d.version}</td>
                    <td>{d.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === 'reports' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Reports, Exports &amp; Audit History</h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <button type="button" className="pri" onClick={exportReportCsv}>Export Excel CSV Report</button>
              <button type="button" onClick={() => download(`robotics_iot_lab_full_${today}.json`, JSON.stringify({ generatedAt: new Date().toISOString(), timezone: data.timezone, data }, null, 2))}>Export Full JSON</button>
            </div>
            <h3>Recent Audit Trail</h3>
            <ul className="lst">
              {data.auditLogs.slice(0, 15).map((a) => (
                <li key={a.id} style={{ padding: '4px 0', borderBottom: '1px solid var(--ln)', fontSize: 13 }}>
                  <span className="dim">[{new Date(a.at).toLocaleTimeString()}]</span> <strong>{a.actor} ({a.role})</strong> · {a.action} · {a.entity} — {a.detail}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

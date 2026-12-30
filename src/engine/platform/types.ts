export type PlatformRole =
  | 'super_admin'
  | 'admin'
  | 'project_manager'
  | 'engineer'
  | 'learner'
  | 'viewer';

export type ProjectLifecycleStage =
  | 'idea'
  | 'research'
  | 'planning'
  | 'design'
  | 'development'
  | 'hardware_integration'
  | 'testing'
  | 'review'
  | 'deployment'
  | 'completed';

export type TaskCategory =
  | 'learning'
  | 'research'
  | 'development'
  | 'hardware_integration'
  | 'software_development'
  | 'testing'
  | 'debugging'
  | 'documentation'
  | 'review'
  | 'deployment';

export type TaskStatus =
  | 'backlog'
  | 'assigned'
  | 'not_started'
  | 'in_progress'
  | 'paused'
  | 'blocked'
  | 'under_review'
  | 'changes_requested'
  | 'completed'
  | 'cancelled';

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type DependencyType = 'FS' | 'SS' | 'FF';

export interface TaskDependency {
  predecessorId: string;
  type: DependencyType;
}

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  author: string;
  text: string;
  at: number;
}

export interface EngineeringTask {
  id: string;
  title: string;
  description: string;
  projectId: string;
  phase: string;
  category: TaskCategory;
  assignedTo: string;
  assignedBy: string;
  startDate: string; // YYYY-MM-DD
  dueDate: string;   // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string;   // HH:mm
  estimatedMinutes: number;
  actualMinutes: number;
  priority: TaskPriority;
  status: TaskStatus;
  dependencies: TaskDependency[];
  subtasks: SubtaskItem[];
  deliverables: string[];
  comments: TaskComment[];
  approvalHistory: Array<{ by: string; decision: 'approved' | 'changes_requested'; note: string; at: number }>;
  createdAt: number;
  updatedAt: number;
}

export interface ManagedProject {
  id: string;
  title: string;
  description: string;
  objective: string;
  category: string;
  owner: string;
  team: string[];
  startDate: string;
  targetDate: string;
  priority: TaskPriority;
  stage: ProjectLifecycleStage;
  technologies: string[];
  hardwareRequirements: string[];
  softwareRequirements: string[];
  milestones: Array<{ id: string; title: string; dueDate: string; completed: boolean }>;
  createdAt: number;
  updatedAt: number;
}

export interface WorkSession {
  id: string;
  startedAt: number;
  pausedAt?: number;
  endedAt?: number;
  accumulatedMs: number;
  state: 'running' | 'paused' | 'completed';
  taskId?: string;
}

export interface BreakRecord {
  id: string;
  startedAt: number;
  endedAt?: number;
  durationMs: number;
}

export type AttendanceStatus = 'present' | 'partial' | 'absent' | 'leave' | 'holiday';

export interface AttendanceRecord {
  id: string;
  userId: string;
  localDate: string; // YYYY-MM-DD
  timezone: string;  // e.g. Asia/Kolkata
  checkInAt?: number;
  checkOutAt?: number;
  sessions: WorkSession[];
  breaks: BreakRecord[];
  activeWorkMs: number;
  totalBreakMs: number;
  status: AttendanceStatus;
  notes: string;
  corrections: Array<{ at: number; by: string; reason: string }>;
}

export interface TimetableBlock {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  title: string;
  kind: 'planning' | 'learning' | 'break' | 'practical' | 'development' | 'testing' | 'task';
  taskId?: string;
  approved: boolean;
}

export interface PlatformNotification {
  id: string;
  idempotencyKey: string;
  category: 'daily' | 'task' | 'project' | 'learning';
  priority: TaskPriority;
  title: string;
  message: string;
  read: boolean;
  snoozedUntil?: number;
  createdAt: number;
}

export interface DailyFeedbackEntry {
  id: string;
  date: string;
  learned: string;
  completedTasks: string;
  practicalWork: string;
  projectProgress: string;
  problems: string;
  solved: string;
  pending: string;
  improveTomorrow: string;
  ratings: {
    technicalUnderstanding: number;
    practicalImplementation: number;
    projectDevelopment: number;
    problemSolving: number;
    timeManagement: number;
    documentation: number;
  };
  aiSummary?: string;
  createdAt: number;
}

export interface TestCaseRecord {
  id: string;
  projectId: string;
  title: string;
  kind: 'hardware' | 'software';
  expectedResult: string;
  actualResult: string;
  status: 'pending' | 'pass' | 'fail';
  firmwareOrCodeVersion: string;
  safetyChecked: boolean;
  updatedAt: number;
}

export interface BugReportRecord {
  id: string;
  projectId: string;
  title: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  rootCause: string;
  correctiveAction: string;
  status: 'open' | 'retesting' | 'resolved';
  createdAt: number;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  folder: string;
  fileType: 'PDF' | 'DOCX' | 'XLSX' | 'CSV' | 'Image' | 'Code' | 'Manual' | 'Report';
  projectId?: string;
  tags: string[];
  version: string;
  summary: string;
  updatedAt: number;
}

export interface AuditLogEntry {
  id: string;
  at: number;
  actor: string;
  role: PlatformRole;
  action: string;
  entity: string;
  detail: string;
}

export interface PlatformStateData {
  timezone: string;
  activeUser: string;
  activeRole: PlatformRole;
  dailyHoursTarget: number;
  projects: ManagedProject[];
  tasks: EngineeringTask[];
  attendance: AttendanceRecord[];
  timetable: TimetableBlock[];
  notifications: PlatformNotification[];
  quietHours: { enabled: boolean; start: string; end: string };
  feedback: DailyFeedbackEntry[];
  testCases: TestCaseRecord[];
  bugs: BugReportRecord[];
  documents: KnowledgeDocument[];
  auditLogs: AuditLogEntry[];
}

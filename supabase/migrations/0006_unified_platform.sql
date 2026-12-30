-- 0006_unified_platform.sql
-- ROBOTICS & IoT LAB Unified Execution, Attendance, Planner, QA & Audit Schema

create table if not exists public.platform_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('super_admin', 'admin', 'project_manager', 'engineer', 'learner', 'viewer')),
  timezone text not null default 'Asia/Kolkata',
  daily_hours_target numeric(4,2) not null default 3.0,
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_projects (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  objective text not null default '',
  category text not null default 'General',
  stage text not null default 'idea',
  priority text not null default 'medium',
  start_date date,
  target_date date,
  technologies jsonb not null default '[]'::jsonb,
  hardware_requirements jsonb not null default '[]'::jsonb,
  software_requirements jsonb not null default '[]'::jsonb,
  milestones jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_tasks (
  id text primary key,
  project_id text not null references public.platform_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  phase text not null default 'Development',
  category text not null default 'development',
  assigned_to text not null default '',
  assigned_by text not null default '',
  start_date date,
  due_date date,
  estimated_minutes integer not null default 30,
  actual_minutes integer not null default 0,
  priority text not null default 'medium',
  status text not null default 'not_started',
  subtasks jsonb not null default '[]'::jsonb,
  deliverables jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_task_dependencies (
  task_id text not null references public.platform_tasks(id) on delete cascade,
  predecessor_id text not null references public.platform_tasks(id) on delete cascade,
  dep_type text not null check (dep_type in ('FS', 'SS', 'FF')),
  primary key (task_id, predecessor_id)
);

create table if not exists public.platform_attendance_records (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  timezone text not null default 'Asia/Kolkata',
  check_in_at timestamptz,
  check_out_at timestamptz,
  sessions jsonb not null default '[]'::jsonb,
  breaks jsonb not null default '[]'::jsonb,
  active_work_ms bigint not null default 0,
  total_break_ms bigint not null default 0,
  status text not null check (status in ('present', 'partial', 'absent', 'leave', 'holiday')),
  notes text not null default '',
  corrections jsonb not null default '[]'::jsonb,
  unique (user_id, local_date)
);

create table if not exists public.platform_calendar_events (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_date date not null,
  start_time text not null,
  end_time text not null,
  title text not null,
  kind text not null,
  task_id text references public.platform_tasks(id) on delete set null,
  approved boolean not null default false
);

create table if not exists public.platform_notifications (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  idempotency_key text not null,
  category text not null,
  priority text not null,
  title text not null,
  message text not null,
  read boolean not null default false,
  snoozed_until timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create table if not exists public.platform_daily_feedback (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  feedback_date date not null,
  answers jsonb not null default '{}'::jsonb,
  ratings jsonb not null default '{}'::jsonb,
  ai_summary text,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_test_cases (
  id text primary key,
  project_id text not null references public.platform_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  kind text not null check (kind in ('hardware', 'software')),
  expected_result text not null,
  actual_result text not null default '',
  status text not null check (status in ('pending', 'pass', 'fail')),
  version_ref text not null default '',
  safety_checked boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_bug_reports (
  id text primary key,
  project_id text not null references public.platform_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  root_cause text not null default '',
  corrective_action text not null default '',
  status text not null check (status in ('open', 'retesting', 'resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.platform_documents (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id text references public.platform_projects(id) on delete set null,
  title text not null,
  folder text not null default 'General',
  file_type text not null,
  tags jsonb not null default '[]'::jsonb,
  version text not null default '1.0',
  summary text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_audit_logs (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  actor text not null,
  role text not null,
  action text not null,
  entity text not null,
  detail text not null default '',
  recorded_at timestamptz not null default now()
);

-- Enable RLS on all user-owned tables
alter table public.platform_roles enable row level security;
alter table public.platform_projects enable row level security;
alter table public.platform_tasks enable row level security;
alter table public.platform_attendance_records enable row level security;
alter table public.platform_calendar_events enable row level security;
alter table public.platform_notifications enable row level security;
alter table public.platform_daily_feedback enable row level security;
alter table public.platform_test_cases enable row level security;
alter table public.platform_bug_reports enable row level security;
alter table public.platform_documents enable row level security;
alter table public.platform_audit_logs enable row level security;

create policy p_roles_own on public.platform_roles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy p_projects_own on public.platform_projects for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy p_tasks_own on public.platform_tasks for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy p_att_own on public.platform_attendance_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy p_cal_own on public.platform_calendar_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy p_notif_own on public.platform_notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy p_fb_own on public.platform_daily_feedback for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy p_qa_own on public.platform_test_cases for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy p_bug_own on public.platform_bug_reports for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy p_doc_own on public.platform_documents for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy p_audit_own on public.platform_audit_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists idx_ptasks_proj on public.platform_tasks (project_id, status);
create index if not exists idx_patt_date on public.platform_attendance_records (user_id, local_date);
create index if not exists idx_pcal_date on public.platform_calendar_events (user_id, event_date);

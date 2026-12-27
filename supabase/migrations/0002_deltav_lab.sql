-- DeltaV Lab schema extension for EngineeringVerse AI.
-- Every table has Row Level Security (RLS) enabled.

create table deltav_ranks (
  id text primary key,
  name text not null,
  min_points integer not null check (min_points >= 0),
  sort_order smallint not null
);

create table deltav_labs (
  id text primary key,
  name text not null,
  description text not null,
  free_for_guest boolean not null default false,
  sort_order smallint not null
);

create table deltav_levels (
  id text primary key,
  lab_id text not null references deltav_labs (id) on delete cascade,
  level_number smallint not null,
  title text not null,
  unique (lab_id, level_number)
);

create table deltav_missions (
  id text primary key,
  level_id text not null references deltav_levels (id) on delete cascade,
  mission_number smallint not null,
  title text not null,
  objective text not null,
  required_components jsonb not null default '[]',
  points integer not null default 20 check (points > 0),
  unique (level_id, mission_number)
);

create table deltav_quizzes (
  id text primary key,
  level_id text not null unique references deltav_levels (id) on delete cascade,
  title text not null,
  pass_score smallint not null default 70 check (pass_score between 1 and 100)
);

create table deltav_quiz_questions (
  id text primary key,
  quiz_id text not null references deltav_quizzes (id) on delete cascade,
  question text not null,
  options jsonb not null,
  correct_index smallint not null check (correct_index between 0 and 3),
  explanation text not null
);

create table deltav_components (
  id text primary key,
  name text not null,
  iec_code text not null,
  category text not null,
  specs jsonb not null default '{}'
);

create table deltav_component_terminals (
  component_id text not null references deltav_components (id) on delete cascade,
  terminal_id text not null,
  label text not null,
  role text not null,
  primary key (component_id, terminal_id)
);

create table deltav_circuit_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lab_id text not null references deltav_labs (id),
  name text not null check (char_length(name) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table deltav_circuit_components (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references deltav_circuit_projects (id) on delete cascade,
  component_id text not null references deltav_components (id),
  x numeric not null,
  y numeric not null,
  rotation smallint not null default 0,
  state jsonb not null default '{}'
);

create table deltav_circuit_wires (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references deltav_circuit_projects (id) on delete cascade,
  from_component uuid not null references deltav_circuit_components (id) on delete cascade,
  from_terminal text not null,
  to_component uuid not null references deltav_circuit_components (id) on delete cascade,
  to_terminal text not null,
  wire_color text not null check (wire_color in ('R', 'Y', 'B', 'N', 'PE', 'CTRL'))
);

create table deltav_mission_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mission_id text not null references deltav_missions (id) on delete cascade,
  passed boolean not null,
  created_at timestamptz not null default now()
);

create table deltav_quiz_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  quiz_id text not null references deltav_quizzes (id) on delete cascade,
  score smallint not null check (score between 0 and 100),
  passed boolean not null,
  created_at timestamptz not null default now()
);

create table deltav_progress (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  total_points integer not null default 0 check (total_points >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_lab_id text references deltav_labs (id),
  last_mission_id text references deltav_missions (id),
  completed_missions jsonb not null default '[]',
  passed_quizzes jsonb not null default '[]',
  updated_at timestamptz not null default now()
);

create table deltav_points_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  delta integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security on every table
alter table deltav_ranks enable row level security;
alter table deltav_labs enable row level security;
alter table deltav_levels enable row level security;
alter table deltav_missions enable row level security;
alter table deltav_quizzes enable row level security;
alter table deltav_quiz_questions enable row level security;
alter table deltav_components enable row level security;
alter table deltav_component_terminals enable row level security;
alter table deltav_circuit_projects enable row level security;
alter table deltav_circuit_components enable row level security;
alter table deltav_circuit_wires enable row level security;
alter table deltav_mission_attempts enable row level security;
alter table deltav_quiz_attempts enable row level security;
alter table deltav_progress enable row level security;
alter table deltav_points_transactions enable row level security;

-- Public read-only curriculum & catalog policies
create policy deltav_ranks_read on deltav_ranks for select using (true);
create policy deltav_labs_read on deltav_labs for select using (true);
create policy deltav_levels_read on deltav_levels for select using (true);
create policy deltav_missions_read on deltav_missions for select using (true);
create policy deltav_quizzes_read on deltav_quizzes for select using (true);
create policy deltav_quiz_questions_read on deltav_quiz_questions for select using (true);
create policy deltav_components_read on deltav_components for select using (true);
create policy deltav_component_terminals_read on deltav_component_terminals for select using (true);

-- User-owned data policies
create policy deltav_projects_own on deltav_circuit_projects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy deltav_comp_own on deltav_circuit_components for all using (
  exists (select 1 from deltav_circuit_projects p where p.id = project_id and p.user_id = auth.uid())
);
create policy deltav_wires_own on deltav_circuit_wires for all using (
  exists (select 1 from deltav_circuit_projects p where p.id = project_id and p.user_id = auth.uid())
);
create policy deltav_mission_attempts_own on deltav_mission_attempts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy deltav_quiz_attempts_own on deltav_quiz_attempts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy deltav_progress_own on deltav_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy deltav_points_own on deltav_points_transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

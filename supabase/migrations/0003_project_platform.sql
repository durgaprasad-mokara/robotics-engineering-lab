-- Reusable 3D Engineering Project Platform tables (Engineering Lab)
create table project_categories (
  id text primary key,
  code text not null,
  name jsonb not null
);

create table project_library (
  id text primary key,
  category_id text not null references project_categories (id) on delete cascade,
  title jsonb not null,
  difficulty text not null,
  estimated_time text not null,
  spec jsonb not null default '{}'
);

create table project_lessons (
  id text primary key,
  project_id text not null references project_library (id) on delete cascade,
  lesson_no smallint not null,
  title text not null,
  summary text not null
);

create table user_project_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id text not null references project_library (id) on delete cascade,
  completed_lessons jsonb not null default '[]',
  saved_code text,
  updated_at timestamptz not null default now(),
  primary key (user_id, project_id)
);

alter table project_categories enable row level security;
alter table project_library enable row level security;
alter table project_lessons enable row level security;
alter table user_project_progress enable row level security;

create policy project_categories_read on project_categories for select using (true);
create policy project_library_read on project_library for select using (true);
create policy project_lessons_read on project_lessons for select using (true);
create policy user_project_progress_own on user_project_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

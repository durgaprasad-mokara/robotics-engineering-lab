-- EngineeringVerse AI core schema. Every table has row level security.
-- Not applied to any project yet: the app currently stores work through src/platform/storage.ts.

create type trust_level as enum ('datasheet', 'mixed', 'unverified');
create type severity as enum ('danger', 'error', 'warning', 'info');

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  language text not null default 'en' check (language in ('en', 'te', 'hi')),
  is_editor boolean not null default false,
  created_at timestamptz not null default now()
);

-- Component library: shared, written only by editors.
create table manufacturers (id bigint generated always as identity primary key, name text not null unique, website text check (website like 'https://%'));
create table components (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  manufacturer_id bigint references manufacturers (id),
  name text not null, mpn text not null, category text not null, summary text not null,
  trust trust_level not null default 'unverified', trust_note text not null,
  model_kind text not null default 'illustrative' check (model_kind in ('illustrative', 'manufacturer_cad')), model_path text,
  content jsonb not null default '{}'
);
create table component_revisions (id bigint generated always as identity primary key, component_id text not null references components (id) on delete cascade, revision text not null, notes text, unique (component_id, revision));
create table sources (id bigint generated always as identity primary key, component_id text not null references components (id) on delete cascade, label text not null, url text not null check (url like 'https://%'), document_version text, checked_on date not null);
create table component_specs (
  id bigint generated always as identity primary key, component_id text not null references components (id) on delete cascade,
  name text not null, value text not null, min_value numeric, max_value numeric, unit text, source_id bigint references sources (id),
  verified boolean not null default false,
  -- A verified rating must name the document that proves it.
  constraint verified_needs_source check (not verified or source_id is not null)
);
create table component_pins (
  component_id text not null references components (id) on delete cascade, pin text not null, label text not null, kind text not null, role text, gpio smallint,
  supply_min numeric, supply_max numeric, v_max numeric, v_high numeric, flags jsonb not null default '{}', position smallint not null, primary key (component_id, pin)
);

-- User work: private to its owner.
create table projects (
  id uuid primary key default gen_random_uuid(), owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80), template text, bench jsonb not null, code text not null default '' check (char_length(code) <= 200000), code_edited boolean not null default false,
  phase text not null default 'design' check (phase in ('design', 'simulate', 'build', 'test', 'deployed')), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on projects (owner, updated_at desc);
create table code_versions (id bigint generated always as identity primary key, project_id uuid not null references projects (id) on delete cascade, code text not null, note text not null default '', created_at timestamptz not null default now());
create index on code_versions (project_id);
create table project_tasks (id uuid primary key default gen_random_uuid(), project_id uuid not null references projects (id) on delete cascade, title text not null, due date, confirmed_done_at timestamptz);
create index on project_tasks (project_id);
create table lesson_progress (user_id uuid not null default auth.uid() references auth.users (id) on delete cascade, day smallint not null check (day between 1 and 365), confirmed_done_at timestamptz, best_quiz smallint check (best_quiz between 0 and 100), primary key (user_id, day));
create table conversations (id uuid primary key default gen_random_uuid(), owner uuid not null default auth.uid() references auth.users (id) on delete cascade, project_id uuid references projects (id) on delete cascade, component_id text references components (id), language text not null default 'en', created_at timestamptz not null default now());
create index on conversations (owner);
create table messages (id bigint generated always as identity primary key, conversation_id uuid not null references conversations (id) on delete cascade, role text not null check (role in ('user', 'assistant')), content text not null, created_at timestamptz not null default now());
create index on messages (conversation_id);

create function touch() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
create trigger projects_touch before update on projects for each row execute function touch();
create function is_editor() returns boolean language sql stable security definer set search_path = '' as $$ select coalesce((select p.is_editor from public.profiles p where p.id = auth.uid()), false) $$;
revoke execute on function is_editor() from public, anon;
grant execute on function is_editor() to authenticated;

do $$ declare t text; begin
  foreach t in array array['profiles','manufacturers','components','component_revisions','sources','component_specs','component_pins','projects','code_versions','project_tasks','lesson_progress','conversations','messages'] loop execute format('alter table %I enable row level security', t); end loop;
  foreach t in array array['manufacturers','components','component_revisions','sources','component_specs','component_pins'] loop
    execute format('create policy read_all on %I for select using (true)', t);
    execute format('create policy editors_write on %I for all to authenticated using ((select is_editor())) with check ((select is_editor()))', t);
  end loop;
  foreach t in array array['projects','conversations'] loop execute format('create policy own on %I for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()))', t); end loop;
  foreach t in array array['code_versions','project_tasks'] loop execute format('create policy own on %I for all to authenticated using (exists (select 1 from projects p where p.id = project_id and p.owner = (select auth.uid()))) with check (exists (select 1 from projects p where p.id = project_id and p.owner = (select auth.uid())))', t); end loop;
end $$;
create policy own on lesson_progress for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on messages for all to authenticated using (exists (select 1 from conversations c where c.id = conversation_id and c.owner = (select auth.uid()))) with check (exists (select 1 from conversations c where c.id = conversation_id and c.owner = (select auth.uid())));
create policy own_read on profiles for select to authenticated using (id = (select auth.uid()));
create policy own_insert on profiles for insert to authenticated with check (id = (select auth.uid()) and not is_editor);
create policy own_update on profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- Users may change their name and language, never their editor flag.
revoke update on profiles from authenticated;
grant update (display_name, language) on profiles to authenticated;

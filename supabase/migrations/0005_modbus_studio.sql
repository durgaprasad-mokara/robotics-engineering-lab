-- 0005_modbus_studio.sql
-- Industrial Modbus Engineering Studio schema (separates configuration from bounded telemetry).

create table if not exists public.modbus_device_profiles (
  id text primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null,
  category text not null,
  manufacturer text not null,
  model text not null,
  protocol text not null check (protocol in ('rtu', 'ascii', 'tcp')),
  default_serial jsonb not null default '{}'::jsonb,
  default_tcp jsonb,
  slave_id integer not null check (slave_id between 1 and 247),
  address_convention text not null check (address_convention in ('zero_based', 'modbus_reference_1based')),
  verification_status text not null check (verification_status in ('verified_doc', 'example_template', 'user_defined')),
  manual_reference text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.modbus_projects (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  archived boolean not null default false,
  protocol text not null check (protocol in ('rtu', 'ascii', 'tcp')),
  slave_id integer not null check (slave_id between 1 and 247),
  address_convention text not null,
  read_only_mode boolean not null default true,
  retention_limit integer not null default 200,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.modbus_devices (
  id text primary key,
  project_id text not null references public.modbus_projects(id) on delete cascade,
  profile_id text references public.modbus_device_profiles(id) on delete set null,
  name text not null,
  manufacturer text not null default '',
  model text not null default '',
  slave_id integer not null check (slave_id between 1 and 247)
);

create table if not exists public.modbus_connections (
  id text primary key,
  project_id text not null references public.modbus_projects(id) on delete cascade,
  connection_type text not null,
  baud_rate integer not null,
  data_bits integer not null check (data_bits in (7, 8)),
  parity text not null check (parity in ('none', 'even', 'odd')),
  stop_bits integer not null check (stop_bits in (1, 2)),
  timeout_ms integer not null,
  retries integer not null,
  polling_interval_ms integer not null,
  tcp_host text,
  tcp_port integer default 502
);

create table if not exists public.modbus_register_maps (
  id text primary key,
  project_id text not null references public.modbus_projects(id) on delete cascade,
  name text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.modbus_register_definitions (
  id text primary key,
  register_map_id text not null references public.modbus_register_maps(id) on delete cascade,
  group_name text,
  parameter text not null,
  register_reference integer not null,
  protocol_offset integer not null,
  register_type text not null check (register_type in ('coil', 'discrete', 'holding', 'input')),
  function_code integer not null,
  data_type text not null,
  word_count integer not null,
  byte_order text not null,
  word_order text not null,
  scale double precision not null default 1,
  offset_val double precision not null default 0,
  unit text not null default '',
  access text not null check (access in ('R', 'RW')),
  description text not null default ''
);

create table if not exists public.modbus_decoder_profiles (
  id text primary key,
  project_id text not null references public.modbus_projects(id) on delete cascade,
  name text not null,
  default_byte_order text not null,
  default_word_order text not null
);

-- Telemetry tables (kept separate from configuration; subject to retention pruning & export)
create table if not exists public.modbus_readings (
  id bigserial primary key,
  project_id text not null references public.modbus_projects(id) on delete cascade,
  register_id text not null,
  slave_id integer not null,
  quality text not null,
  raw_hex text not null,
  engineering_value text,
  unit text,
  recorded_at timestamptz not null default now()
);

create table if not exists public.modbus_communication_logs (
  id bigserial primary key,
  project_id text not null references public.modbus_projects(id) on delete cascade,
  level text not null,
  category text not null,
  message text not null,
  detail text,
  recorded_at timestamptz not null default now()
);

create table if not exists public.modbus_packet_captures (
  id bigserial primary key,
  project_id text not null references public.modbus_projects(id) on delete cascade,
  protocol text not null,
  slave_id integer not null,
  function_code integer not null,
  tx_hex text not null,
  rx_hex text not null,
  crc_valid boolean,
  status text not null,
  latency_ms integer not null,
  recorded_at timestamptz not null default now()
);

create table if not exists public.modbus_test_results (
  id text primary key,
  project_id text not null references public.modbus_projects(id) on delete cascade,
  name text not null,
  passed boolean not null,
  detail text not null,
  tested_at timestamptz not null default now()
);

create table if not exists public.modbus_learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  completed boolean not null default false,
  quiz_score integer,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

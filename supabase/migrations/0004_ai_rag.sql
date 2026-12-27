-- Advanced AI Engineering Trainer (RAG + Document Intelligence + Voice)
create extension if not exists vector;

create table ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'New Conversation',
  language text not null default 'en' check (language in ('en', 'te', 'hi')),
  selected_doc_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table ai_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references ai_conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  citations jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table uploaded_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  file_type text not null,
  size_bytes integer not null check (size_bytes >= 0),
  page_count integer not null default 1,
  status text not null default 'Uploaded',
  created_at timestamptz not null default now()
);

create table document_pages (
  id bigint generated always as identity primary key,
  document_id uuid not null references uploaded_documents (id) on delete cascade,
  page_number integer not null,
  section_title text not null default '',
  raw_text text not null
);

create table document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references uploaded_documents (id) on delete cascade,
  page_number integer not null,
  section_title text not null default '',
  chunk_text text not null
);

create table document_embeddings (
  chunk_id uuid primary key references document_chunks (id) on delete cascade,
  embedding vector(768)
);

create table document_summaries (
  document_id uuid primary key references uploaded_documents (id) on delete cascade,
  analysis jsonb not null default '{}'
);

create table suggested_questions (
  id bigint generated always as identity primary key,
  document_id uuid not null references uploaded_documents (id) on delete cascade,
  language text not null check (language in ('en', 'te', 'hi')),
  questions jsonb not null default '[]'
);

create table user_language_preferences (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  language text not null default 'en' check (language in ('en', 'te', 'hi'))
);

create table ai_model_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  mode text not null default 'local' check (mode in ('local', 'cloud')),
  local_model text not null default 'qwen2.5:7b'
);

create table ai_processing_jobs (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references uploaded_documents (id) on delete cascade,
  status text not null,
  error_message text,
  updated_at timestamptz not null default now()
);

create table ai_voice_preferences (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  read_aloud boolean not null default false,
  speed numeric not null default 1.0
);

create table engineering_knowledge (
  id text primary key,
  domain text not null,
  title jsonb not null,
  content jsonb not null
);

create table ai_feedback (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  message_id bigint references ai_messages (id) on delete cascade,
  rating smallint check (rating in (-1, 1)),
  comment text
);

alter table ai_conversations enable row level security;
alter table ai_messages enable row level security;
alter table uploaded_documents enable row level security;
alter table document_pages enable row level security;
alter table document_chunks enable row level security;
alter table document_embeddings enable row level security;
alter table document_summaries enable row level security;
alter table suggested_questions enable row level security;
alter table user_language_preferences enable row level security;
alter table ai_model_settings enable row level security;
alter table ai_processing_jobs enable row level security;
alter table ai_voice_preferences enable row level security;
alter table engineering_knowledge enable row level security;
alter table ai_feedback enable row level security;

create policy ai_conv_own on ai_conversations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy ai_msg_own on ai_messages for all using (exists (select 1 from ai_conversations c where c.id = conversation_id and c.user_id = auth.uid()));
create policy up_doc_own on uploaded_documents for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy doc_pages_own on document_pages for all using (exists (select 1 from uploaded_documents d where d.id = document_id and d.user_id = auth.uid()));
create policy doc_chunks_own on document_chunks for all using (exists (select 1 from uploaded_documents d where d.id = document_id and d.user_id = auth.uid()));
create policy doc_emb_own on document_embeddings for all using (exists (select 1 from document_chunks c join uploaded_documents d on d.id = c.document_id where c.id = chunk_id and d.user_id = auth.uid()));
create policy doc_sum_own on document_summaries for all using (exists (select 1 from uploaded_documents d where d.id = document_id and d.user_id = auth.uid()));
create policy sug_q_own on suggested_questions for all using (exists (select 1 from uploaded_documents d where d.id = document_id and d.user_id = auth.uid()));
create policy lang_pref_own on user_language_preferences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy model_set_own on ai_model_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy proc_job_own on ai_processing_jobs for all using (exists (select 1 from uploaded_documents d where d.id = document_id and d.user_id = auth.uid()));
create policy voice_pref_own on ai_voice_preferences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy eng_know_read on engineering_knowledge for select using (true);
create policy ai_fb_own on ai_feedback for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

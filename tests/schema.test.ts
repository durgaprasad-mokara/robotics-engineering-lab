import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, expect, test } from 'vitest';

// Runs the migration on a real Postgres engine with a stand-in for Supabase Auth.
const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b';
let db: PGlite;
const as = async <T,>(id: string | null, f: () => Promise<T>) => { await db.exec(`set role ${id ? 'authenticated' : 'anon'}; select set_config('test.uid', '${id ?? ''}', false)`); try { return await f(); } finally { await db.exec('reset role'); } };
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users (id uuid primary key); insert into auth.users values ('${A}'), ('${B}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$; grant usage on schema auth, public to anon, authenticated; alter default privileges in schema public grant all on tables to anon, authenticated;`);
  await db.exec(readFileSync('supabase/migrations/0001_core.sql', 'utf8'));
}, 60000);
const mk = (u: string) => as(u, () => db.query<{ id: string }>(`insert into projects (name, bench) values ('p', '{}') returning id`)).then((r) => r.rows[0]!.id);

test('a user sees only their own projects', async () => { await mk(A); await as(B, async () => { expect((await db.query('select * from projects')).rows).toEqual([]); }); await as(A, async () => { expect((await db.query('select * from projects')).rows).toHaveLength(1); }); await as(null, async () => { expect((await db.query('select * from projects')).rows).toEqual([]); }); });
test('a user cannot create or change work for someone else', async () => { const id = await mk(A); await as(B, async () => { await expect(db.query(`insert into projects (owner, name, bench) values ('${A}', 'x', '{}')`)).rejects.toThrow(/row-level/); expect((await db.query(`update projects set name = 'hacked' where id = '${id}' returning id`)).rows).toEqual([]); await expect(db.query(`insert into code_versions (project_id, code) values ('${id}', 'x')`)).rejects.toThrow(/row-level/); }); });
test('users cannot make themselves editors', async () => { await as(A, async () => { await expect(db.query(`insert into profiles (id, is_editor) values ('${A}', true)`)).rejects.toThrow(/row-level/); await db.query(`insert into profiles (id) values ('${A}')`); await db.query(`update profiles set language = 'te'`); await expect(db.query('update profiles set is_editor = true')).rejects.toThrow(/permission denied/); await expect(db.query(`insert into manufacturers (name) values ('x')`)).rejects.toThrow(/row-level/); }); });
test('a verified rating needs a source', async () => { await db.exec(`insert into components (id, name, mpn, category, summary, trust_note) values ('t', 'T', 'T', 'c', 's', 'n')`); await expect(db.query(`insert into component_specs (component_id, name, value, verified) values ('t', 'Supply', '5 V', true)`)).rejects.toThrow(/verified_needs_source/); });
test('every table has row level security', async () => { expect((await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`)).rows).toEqual([]); });

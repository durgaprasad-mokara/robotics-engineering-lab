import { inArtifact, use } from './claude';

/**
 * Where work is kept. As an artifact: the viewer's private folder in the artifact database.
 * Elsewhere: this browser's localStorage. A Supabase adapter belongs behind the same interface.
 */
export interface Store { kind: 'account' | 'browser' | 'memory'; load(): Promise<Record<string, unknown>>; put(key: string, v: unknown): Promise<void>; del(key: string): Promise<void> }

const P = 'ev:';
const mem = new Map<string, string>();
const ls = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return mem.get(k) ?? null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { mem.set(k, v); } },
  del(k: string) { try { localStorage.removeItem(k); } catch { mem.delete(k); } },
  keys(): string[] { try { return Object.keys(localStorage); } catch { return [...mem.keys()]; } },
};
export const draft = {
  get<T>(k: string): T | null { try { return JSON.parse(ls.get(`${P}draft:${k}`) ?? 'null'); } catch { return null; } },
  set(k: string, v: unknown) { ls.set(`${P}draft:${k}`, JSON.stringify(v)); },
};
const browser: Store = {
  kind: 'browser',
  async load() { const o: Record<string, unknown> = {}; for (const k of ls.keys()) if (k.startsWith(P + 'doc:')) try { o[k.slice(P.length + 4)] = JSON.parse(ls.get(k)!); } catch { /* skip a damaged entry */ } return o; },
  async put(k, v) { ls.set(`${P}doc:${k}`, JSON.stringify(v)); },
  async del(k) { ls.del(`${P}doc:${k}`); },
};
const limit = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

export async function openStore(): Promise<Store> {
  if (!inArtifact()) return browser;
  try {
    const [db, user] = await limit(Promise.all([use('db'), use('user')]), 10000);
    const id = db && user ? await limit(Promise.resolve(user.id()), 8000) : null;
    if (!db || !id) return browser;
    const col = db.collection(`data/users/${id}`), doc = (k: string) => db.doc(`data/users/${id}/${k}`);
    const queue = new Map<string, Promise<void>>();
    return {
      kind: 'account',
      async load() { const s: any = await limit(Promise.resolve(col.get()), 10000); const o: Record<string, unknown> = {}; for (const d of s.docs) o[d.id] = structuredClone(d.data()); return o; },
      // One write at a time for each document.
      put(k, v) { const n = (queue.get(k) ?? Promise.resolve()).catch(() => {}).then(() => doc(k).set(JSON.parse(JSON.stringify(v)))); queue.set(k, n); return n; },
      async del(k) { await doc(k).delete(); },
    };
  } catch { return browser; }
}

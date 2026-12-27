/** Optional host services when the app runs as a Claude artifact. Absent everywhere else. */
export interface ClaudeHost { use(name: string): Promise<any | null>; hot?: { ready?(f: (d: any) => void): void; snapshot?(f: () => unknown): void } }
declare global { interface Window { claude?: ClaudeHost } }
export const host = () => (typeof window === 'undefined' ? undefined : window.claude);
export const inArtifact = () => typeof host()?.use === 'function';
const cache = new Map<string, Promise<any | null>>();
export const use = (name: string): Promise<any | null> => {
  const h = host();
  if (!h?.use) return Promise.resolve(null);
  if (!cache.has(name)) cache.set(name, Promise.resolve(h.use(name)).catch(() => null));
  return cache.get(name)!;
};

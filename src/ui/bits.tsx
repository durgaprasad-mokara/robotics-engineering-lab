'use client';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { Severity } from '@/engine/types';

export const Md = ({ text }: { text: string }) => { const html = useMemo(() => DOMPurify.sanitize(marked.parse(text, { async: false }), { FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe', 'img', 'svg'], FORBID_ATTR: ['style', 'class', 'id'] }), [text]); return <div className="md" dangerouslySetInnerHTML={{ __html: html }} />; };
export function Tabs<T extends string>({ items, value, on, label }: { items: [NoInfer<T>, ReactNode][]; value: T; on(v: NoInfer<T>): void; label: string }) {
  return <div className="tabs" role="tablist" aria-label={label} onKeyDown={(e) => { const i = items.findIndex(([k]) => k === value), n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -9; if (n > -9) { const k = items[(n + items.length) % items.length]![0]; on(k); (e.currentTarget.children[(n + items.length) % items.length] as HTMLElement).focus(); } }}>
    {items.map(([k, l]) => <button key={k} role="tab" aria-selected={k === value} tabIndex={k === value ? 0 : -1} onClick={() => on(k)}>{l}</button>)}</div>;
}
export const SEV: Record<Severity, string> = { danger: 'Danger', error: 'Error', warning: 'Warning', info: 'Note' };
export const useWide = (q: string) => useSyncExternalStore((f) => { const m = matchMedia(q); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia(q).matches, () => true);
export const Num = ({ id, label, unit, value, on, min, max, step = 'any' }: { id: string; label: string; unit?: string; value: number; on(v: number): void; min?: number; max?: number; step?: number | 'any' }) => (
  <label className="num" htmlFor={id}><span>{label}</span><span className="nb"><input id={id} type="number" inputMode="decimal" value={Number.isFinite(value) ? value : ''} min={min} max={max} step={step} onChange={(e) => on(e.target.value === '' ? NaN : +e.target.value)} />{unit && <i>{unit}</i>}</span></label>
);
export const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };

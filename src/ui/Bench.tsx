'use client';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { refLabel } from '@/engine/nets';
import { useApp } from '@/state/store';
import Assistant from './Assistant';
import { Tabs, useWide } from './bits';
import Code from './Code';
import { Checks, Inspector, Palette, Surroundings, Wires } from './Panels';
import Serial from './Serial';
const Scene = lazy(() => import('./Scene'));

type R = 'part' | 'code' | 'ai';
type B = 'checks' | 'serial' | 'env' | 'wires';
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

export default function Bench() {
  const { bench, sel, selWire, from, status, check, live, past, future, error, project } = useApp();
  const S = useApp.getState();
  const wide = useWide('(min-width: 1080px)');
  const [right, setRight] = useState<R>('code'), [bot, setBot] = useState<B>('checks'), [tab, setTab] = useState<R | B | 'parts'>('checks');
  const [view, setView] = useState({ k: '3d', t: 0 }), [gl] = useState(webgl), [sz, setSz] = useState({ r: 440, b: 250 });
  const root = useRef<HTMLDivElement>(null);
  const n = (s: string) => check.findings.filter((f) => f.severity === s).length, bad = n('danger') + n('error');
  useEffect(() => { setView((v) => ({ k: v.k, t: v.t + 1 })); }, [project.id]);
  useEffect(() => { if (sel.length === 1 && right !== 'part' && right !== 'ai' && status === 'off') setRight('part'); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable || t.closest('.monaco-editor')) return;
      const c = e.ctrlKey || e.metaKey, d = e.shiftKey ? 10 : 2, key = e.key.toLowerCase();
      if (c && key === 'z') { e.preventDefault(); if (e.shiftKey) S.redo(); else S.undo(); } else if (c && key === 'y') { e.preventDefault(); S.redo(); } else if (c && key === 'd') { e.preventDefault(); S.duplicate(); } else if (c && key === 's') { e.preventDefault(); void S.save(); }
      else if (c) return;
      else if (e.key === 'Delete' || e.key === 'Backspace') S.remove(); else if (key === 'r') S.rotate(); else if (e.key === 'Escape') S.set({ from: null, sel: [], selWire: null });
      else if (e.key.startsWith('Arrow') && useApp.getState().sel.length && !t.closest('[role=tablist]')) { e.preventDefault(); S.nudge(e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [S]);
  const grip = (axis: 'r' | 'b') => ({
    role: 'separator', tabIndex: 0, 'aria-orientation': (axis === 'r' ? 'vertical' : 'horizontal') as 'vertical' | 'horizontal', 'aria-label': axis === 'r' ? 'Resize the right panel' : 'Resize the bottom panel', className: `grip ${axis}`,
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); const x = e.clientX, y = e.clientY, o = { ...sz }, el = e.currentTarget; el.setPointerCapture(e.pointerId); const m = (q: PointerEvent) => setSz(axis === 'r' ? { ...o, r: Math.max(300, Math.min(900, o.r + x - q.clientX)) } : { ...o, b: Math.max(110, Math.min(560, o.b + y - q.clientY)) }); el.addEventListener('pointermove', m as EventListener); el.addEventListener('pointerup', () => el.removeEventListener('pointermove', m as EventListener), { once: true }); },
    onKeyDown: (e: React.KeyboardEvent) => { const s = { ArrowLeft: 30, ArrowUp: 30, ArrowRight: -30, ArrowDown: -30 }[e.key]; if (s) { e.preventDefault(); setSz((z) => (axis === 'r' ? { ...z, r: Math.max(300, Math.min(900, z.r + s)) } : { ...z, b: Math.max(110, Math.min(560, z.b + s)) })); } },
  });
  const cl = <>Checks{bad ? <u className="cnt bad">{bad}</u> : n('warning') ? <u className="cnt">{n('warning')}</u> : null}</>;
  const P: Record<R | B | 'parts', ReactNode> = { parts: <Palette />, part: <Inspector />, code: <Code />, ai: <Assistant />, checks: <Checks />, serial: <Serial />, env: <Surroundings />, wires: <Wires /> };
  const show = (b: B) => { setBot(b); setTab(b); };
  return <div ref={root} className={`bench ${wide ? 'wide' : 'thin'}`} style={{ '--rw': sz.r + 'px', '--bh': sz.b + 'px' } as React.CSSProperties}>
    {wide && <aside className="left">{P.parts}</aside>}
    <section className="stage">
      <div className="tool">
        {status === 'running' ? <button className="run" onClick={S.pause}>Pause</button> : <button className="run" disabled={check.blocked || !bench.parts.length} onClick={() => { S.run(); show('serial'); }}>{status === 'paused' ? 'Resume' : 'Run'}</button>}
        <button disabled={status === 'off'} onClick={S.stop}>Stop</button><button disabled={status === 'off'} onClick={() => { S.stop(); S.run(); }}>Reset</button>
        <span className={`st ${status}`}>{check.blocked ? 'Power blocked: fix the danger below' : error ? 'Stopped by an error' : status === 'off' ? 'Off' : `${status === 'paused' ? 'Paused' : 'Simulating'} ${(live.time / 1000).toFixed(1)} s`}</span><span className="sp" />
        <button disabled={!past.length} onClick={S.undo}>Undo</button><button disabled={!future.length} onClick={S.redo}>Redo</button>
        <button onClick={() => setView({ k: view.k === 'top' ? '3d' : 'top', t: view.t + 1 })}>{view.k === 'top' ? '3D view' : 'Top view'}</button><button onClick={() => setView({ ...view, t: view.t + 1 })}>Fit</button>
        {typeof document !== 'undefined' && document.fullscreenEnabled && <button onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else root.current?.requestFullscreen().catch(() => S.say('Full screen is not available here.')); }}>Full screen</button>}
      </div>
      <div className="cv">{gl ? <Suspense fallback={<p className="pad dim">Loading the 3D bench…</p>}><Scene view={view} /></Suspense> : <p className="pad">This browser cannot show 3D graphics. You can still add parts, wire them in the Wires tab, check and run.</p>}
        {from && <p className="hint">Wiring from <b>{refLabel(bench, from)}</b>. Click the other pin, or press Esc.</p>}
        {selWire && <p className="hint">Wire selected. <button onClick={S.remove}>Remove wire</button></p>}
        {!bench.parts.length && <div className="empty"><p>The bench is empty.</p><button onClick={() => S.go('projects')}>Open a starter project</button></div>}
        <p className="legal">Illustrative models, not manufacturer CAD. Simulated behaviour only.</p></div>
      {wide && <><div {...grip('b')} /><div className="bottom"><Tabs label="Bench details" items={[['checks', cl], ['serial', 'Serial'], ['env', 'Surroundings'], ['wires', `Wires ${bench.wires.length}`]]} value={bot} on={setBot} /><div className="pane">{P[bot]}</div></div></>}
    </section>
    {wide ? <><div {...grip('r')} /><aside className="right"><Tabs label="Tools" items={[['code', 'Code'], ['part', 'Selected part'], ['ai', 'Assistant']]} value={right} on={setRight} /><div className="pane">{P[right]}</div></aside></>
      : <section className="below"><Tabs label="Bench tools" items={[['checks', cl], ['serial', 'Serial'], ['env', 'Surroundings'], ['code', 'Code'], ['ai', 'Assistant'], ['wires', 'Wires'], ['parts', 'Parts'], ['part', 'Selected']]} value={tab} on={setTab} /><div className="pane">{P[tab]}</div></section>}
  </div>;
}

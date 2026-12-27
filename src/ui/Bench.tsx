'use client';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { refLabel } from '@/engine/nets';
import { useApp } from '@/state/store';
import { Tabs, useWide } from './bits';
import Code from './Code';
import { Checks, Inspector, Palette, ProjectDocs, ProjectSpecs, SimOutput, Surroundings, Wires } from './Panels';
import Serial from './Serial';
const Scene = lazy(() => import('./Scene'));

type R = 'part' | 'code' | 'wiring' | 'specs' | 'docs';
type B = 'checks' | 'serial' | 'env' | 'wires' | 'output';
type CamView = '3d' | 'top' | 'front' | 'side';
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

export default function Bench() {
  const { bench, sel, selWire, from, status, check, live, past, future, error, project, dirty } = useApp();
  const S = useApp.getState();
  const wide = useWide('(min-width: 1080px)');
  const [right, setRight] = useState<R>('code');
  const [bot, setBot] = useState<B>('checks');
  const [botOpen, setBotOpen] = useState(true);
  const [tab, setTab] = useState<R | B | 'parts'>('checks');
  const [view, setView] = useState<{ k: CamView; t: number }>({ k: '3d', t: 0 });
  const [gl] = useState(webgl);
  const [sz, setSz] = useState({ r: 440, b: 250 });
  const root = useRef<HTMLDivElement>(null);

  const n = (s: string) => check.findings.filter((f) => f.severity === s).length;
  const bad = n('danger') + n('error');

  useEffect(() => { setView((v) => ({ k: v.k, t: v.t + 1 })); }, [project.id]);
  useEffect(() => { if (sel.length === 1 && right !== 'part' && status === 'off') setRight('part'); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable || t.closest('.monaco-editor')) return;
      const c = e.ctrlKey || e.metaKey, d = e.shiftKey ? 10 : 2, key = e.key.toLowerCase();
      if (c && key === 'z') { e.preventDefault(); if (e.shiftKey) S.redo(); else S.undo(); }
      else if (c && key === 'y') { e.preventDefault(); S.redo(); }
      else if (c && key === 'd') { e.preventDefault(); S.duplicate(); }
      else if (c && key === 's') { e.preventDefault(); void S.save(); }
      else if (c) return;
      else if (e.key === 'Delete' || e.key === 'Backspace') S.remove();
      else if (key === 'r') S.rotate();
      else if (e.key === 'Escape') S.set({ from: null, sel: [], selWire: null });
      else if (e.key.startsWith('Arrow') && useApp.getState().sel.length && !t.closest('[role=tablist]')) {
        e.preventDefault();
        S.nudge(e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0);
      }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [S]);

  const grip = (axis: 'r' | 'b') => ({
    role: 'separator',
    tabIndex: 0,
    'aria-orientation': (axis === 'r' ? 'vertical' : 'horizontal') as 'vertical' | 'horizontal',
    'aria-label': axis === 'r' ? 'Resize the right panel' : 'Resize the bottom panel',
    className: `grip ${axis}`,
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      const x = e.clientX, y = e.clientY, o = { ...sz }, el = e.currentTarget;
      el.setPointerCapture(e.pointerId);
      const m = (q: PointerEvent) => setSz(axis === 'r'
        ? { ...o, r: Math.max(320, Math.min(900, o.r + x - q.clientX)) }
        : { ...o, b: Math.max(120, Math.min(560, o.b + y - q.clientY)) });
      el.addEventListener('pointermove', m as EventListener);
      el.addEventListener('pointerup', () => el.removeEventListener('pointermove', m as EventListener), { once: true });
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      const s = { ArrowLeft: 30, ArrowUp: 30, ArrowRight: -30, ArrowDown: -30 }[e.key];
      if (s) {
        e.preventDefault();
        setSz((z) => (axis === 'r'
          ? { ...z, r: Math.max(320, Math.min(900, z.r + s)) }
          : { ...z, b: Math.max(120, Math.min(560, z.b + s)) }));
      }
    },
  });

  const cl = <>Checks{bad ? <u className="cnt bad">{bad}</u> : n('warning') ? <u className="cnt">{n('warning')}</u> : null}</>;
  const P: Record<R | B | 'parts', ReactNode> = {
    parts: <Palette />,
    part: <Inspector />,
    code: <Code />,
    wiring: <Wires />,
    specs: <ProjectSpecs />,
    docs: <ProjectDocs />,
    checks: <Checks />,
    serial: <Serial />,
    env: <Surroundings />,
    wires: <Wires />,
    output: <SimOutput />,
  };

  const show = (b: B) => { setBot(b); setBotOpen(true); setTab(b); };
  const simStateLabel =
    check.blocked ? 'Error: fix danger'
      : error ? 'Error'
        : status === 'off' ? 'Ready'
          : `${status === 'paused' ? 'Paused' : 'Running'} ${(live.time / 1000).toFixed(1)}s`;
  const simStateCls = (check.blocked || error) ? 'err' : status;

  return (
    <div ref={root} className={`bench ${wide ? 'wide' : 'thin'}`} style={{ '--rw': sz.r + 'px', '--bh': (botOpen ? sz.b : 38) + 'px' } as React.CSSProperties}>
      {wide && <aside className="left">{P.parts}</aside>}
      <section className="stage">
        <div className="tool">
          <button className="wb-proj-pill" onClick={() => S.go('projects')} title="Manage or switch projects">
            {project.name}{dirty ? <span className="wb-dirty" title="Unsaved changes">*</span> : null}
          </button>
          {status === 'running'
            ? <button className="run" onClick={S.pause}>Pause</button>
            : <button className="run" disabled={check.blocked || !bench.parts.length} onClick={() => { S.run(); show('serial'); }}>{status === 'paused' ? 'Resume' : 'Run'}</button>}
          <button disabled={status === 'off'} onClick={S.stop}>Stop</button>
          <button disabled={status === 'off'} onClick={() => { S.stop(); S.run(); }}>Reset</button>
          <span className={`st ${simStateCls}`}>{simStateLabel}</span>
          <span className="sp" />
          <button disabled={!past.length} onClick={S.undo} title="Undo (Ctrl+Z)">Undo</button>
          <button disabled={!future.length} onClick={S.redo} title="Redo (Ctrl+Y)">Redo</button>
          <button onClick={() => { S.regenerate(); setRight('code'); S.say('Firmware generated from current wiring.'); }} title="Generate firmware code from wiring">Generate Code</button>
          <button onClick={() => { show('checks'); S.say(check.findings.length ? `${check.findings.length} check finding(s) shown below.` : 'Circuit validated: no issues found.'); }} title="Validate circuit & wiring">Validate</button>
          <button onClick={() => void S.save()} title="Save Project (Ctrl+S)">{dirty ? 'Save*' : 'Save'}</button>
          <div className="wb-cam-group" role="group" aria-label="Camera views">
            {(['3d', 'top', 'front', 'side'] as const).map((k) => (
              <button key={k} className={view.k === k ? 'on' : ''} onClick={() => setView({ k, t: view.t + 1 })}>
                {k === '3d' ? '3D' : k[0]!.toUpperCase() + k.slice(1)}
              </button>
            ))}
            <button onClick={() => setView({ ...view, t: view.t + 1 })} title="Fit all components to screen">Fit</button>
          </div>
          {typeof document !== 'undefined' && document.fullscreenEnabled && (
            <button onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen();
              else root.current?.requestFullscreen().catch(() => S.say('Full screen is not available here.'));
            }}>Full Screen</button>
          )}
        </div>

        <div
          className="cv"
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('application/x-ev-part')) {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
            }
          }}
          onDrop={(e) => {
            const pid = e.dataTransfer.getData('application/x-ev-part');
            if (pid) {
              e.preventDefault();
              S.add(pid);
              S.say('Component added to 3D workspace.');
            }
          }}
        >
          {gl ? (
            <Suspense fallback={<p className="pad dim">Loading the 3D bench…</p>}>
              <Scene view={view} />
            </Suspense>
          ) : (
            <p className="pad">This browser cannot show 3D graphics. You can still add parts, wire them in the Wires tab, check and run.</p>
          )}
          {from && <p className="hint">Wiring from <b>{refLabel(bench, from)}</b>. Click the other pin, or press Esc.</p>}
          {selWire && <p className="hint">Wire selected. <button onClick={S.remove}>Remove wire</button></p>}
          {sel.length > 0 && !from && (
            <div className="wb-sel-bar">
              <span>{sel.length} selected</span>
              <button onClick={S.rotate}>Rotate</button>
              <button onClick={S.duplicate}>Duplicate</button>
              <button className="dng" onClick={S.remove}>Delete</button>
              <button onClick={() => { setRight('part'); setTab('part'); }}>Inspect</button>
            </div>
          )}
          {!bench.parts.length && (
            <div className="empty">
              <p>The 3D workspace is empty. Click or drag a component from the left library.</p>
              <button className="pri" onClick={() => S.go('projects')}>Open a starter project</button>
            </div>
          )}
          <p className="legal">Illustrative educational 3D models, not manufacturer CAD. Simulated behaviour only.</p>
        </div>

        {wide && (
          <>
            {botOpen && <div {...grip('b')} />}
            <div className="bottom">
              <div className="wb-bot-head">
                <Tabs
                  label="Bench details"
                  items={[
                    ['checks', cl],
                    ['serial', 'Serial Monitor'],
                    ['env', 'Surroundings'],
                    ['wires', `Wires ${bench.wires.length}`],
                    ['output', 'Simulation Output'],
                  ]}
                  value={bot}
                  on={(v) => { setBot(v); setBotOpen(true); }}
                />
                <button className="wb-mini" onClick={() => setBotOpen((o) => !o)} title={botOpen ? 'Collapse bottom panel' : 'Expand bottom panel'}>
                  {botOpen ? '▾' : '▴'}
                </button>
              </div>
              {botOpen && <div className="pane">{P[bot]}</div>}
            </div>
          </>
        )}
      </section>

      {wide ? (
        <>
          <div {...grip('r')} />
          <aside className="right">
            <Tabs
              label="Tools"
              items={[
                ['code', 'Code'],
                ['part', 'Selected Part'],
                ['wiring', 'Wiring'],
                ['specs', 'Specs'],
                ['docs', 'Docs'],
              ]}
              value={right}
              on={setRight}
            />
            <div className="pane">{P[right]}</div>
          </aside>
        </>
      ) : (
        <section className="below">
          <Tabs
            label="Bench tools"
            items={[
              ['parts', 'Parts'],
              ['checks', cl],
              ['serial', 'Serial'],
              ['env', 'Surroundings'],
              ['wires', 'Wires'],
              ['output', 'Output'],
              ['code', 'Code'],
              ['part', 'Selected'],
              ['specs', 'Specs'],
              ['docs', 'Docs'],
            ]}
            value={tab}
            on={setTab}
          />
          <div className="pane">{P[tab]}</div>
        </section>
      )}
    </div>
  );
}

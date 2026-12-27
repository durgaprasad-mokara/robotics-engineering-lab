'use client';
import { useMemo, useRef, useState } from 'react';
import { DV_COMP_MAP, DV_COMPONENTS } from '@/engine/deltav/components';
import { DV_LABS } from '@/engine/deltav/curriculum';
import { WIRE_COLORS, type DvPlacedComponent, type MultimeterMode, type WireColor } from '@/engine/deltav/types';
import { useDeltaV } from '@/state/deltavStore';
import Assistant from '../Assistant';

export default function Workspace() {
  const {
    isFreeLab, activeLabId, activeMissionId,
    circuit, past, future, selectedUid, wireColor, wireFrom,
    zoom, pan, snapToGrid, running, sim, faults,
    mmMode, mmProbeA, mmProbeB, mmReading,
    savedCircuits,
    addComponent, moveComponent, rotateComponent, duplicateComponent, deleteComponent,
    selectComponent, toggleComponentState, setWireColor, clickTerminal, deleteWire,
    undo, redo, setZoom, setPan, toggleSnap, loadCircuit, saveCircuitAs, clearCircuit,
    playSim, pauseSim, stopSim, resetSim, toggleFault,
    setMmMode, setMmProbe, checkCurrentMission, setPage,
  } = useDeltaV();

  const lab = DV_LABS.find((l) => l.id === activeLabId) ?? DV_LABS[0]!;
  const mission = !isFreeLab ? lab.levels.flatMap((lv) => lv.missions).find((m) => m.id === activeMissionId) : null;

  const [catFilter, setCatFilter] = useState<string>('All');
  const [rightTab, setRightTab] = useState<'mission' | 'inspect' | 'ai'>(mission ? 'mission' : 'inspect');
  const [missionFeedback, setMissionFeedback] = useState<string>('');
  const [saveName, setSaveName] = useState('');
  const [dragging, setDragging] = useState<{ uid: string; ox: number; oy: number } | null>(null);
  const [panning, setPanning] = useState<{ sx: number; sy: number; px: number; py: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const selectedComp = circuit.components.find((c) => c.uid === selectedUid) ?? null;
  const selectedDef = selectedComp ? DV_COMP_MAP[selectedComp.componentId] : null;

  const allTerminals = useMemo(() => {
    const list: Array<{ ref: string; label: string }> = [];
    for (const c of circuit.components) {
      const def = DV_COMP_MAP[c.componentId];
      if (!def) continue;
      for (const t of def.terminals) list.push({ ref: `${c.uid}:${t.id}`, label: `${c.tag}.${t.label}` });
    }
    return list;
  }, [circuit.components]);

  const termPos = (c: DvPlacedComponent, termId: string) => {
    const def = DV_COMP_MAP[c.componentId];
    const t = def?.terminals.find((x) => x.id === termId);
    if (!def || !t) return { x: c.x, y: c.y };
    if (c.rotation === 90) return { x: c.x + (def.height - t.y), y: c.y + t.x };
    if (c.rotation === 180) return { x: c.x + (def.width - t.x), y: c.y + (def.height - t.y) };
    if (c.rotation === 270) return { x: c.x + t.y, y: c.y + (def.width - t.x) };
    return { x: c.x + t.x, y: c.y + t.y };
  };

  const toSvgCoords = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  const categories = ['All', ...new Set(DV_COMPONENTS.map((c) => c.category))];
  const visibleParts = DV_COMPONENTS.filter((c) => catFilter === 'All' || c.category === catFilter);

  return (
    <div className="dv-ws">
      {/* LEFT: Component Library */}
      <aside className="dv-ws-left">
        <div className="dv-ws-head">
          <b>Component Library</b>
          <select aria-label="Filter category" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="dv-comp-list">
          {visibleParts.map((c) => (
            <button
              key={c.id}
              className="dv-comp-btn"
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)}
              onClick={() => addComponent(c.id)}
              title={c.workingPrinciple}
            >
              <span className="dv-iec">{c.iecCode}</span>
              <div>
                <b>{c.name}</b>
                <small>{c.iecSymbol}</small>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* CENTER: DIN-Rail Interactive Electrical Panel */}
      <section className="dv-ws-center">
        <div className="dv-toolbar">
          <button onClick={() => setPage(mission ? 'missions' : 'home')}>← Back</button>
          <span className="dv-ws-title">
            {isFreeLab ? `Free Lab: ${lab.name}` : `Mission #${mission?.number}: ${mission?.title}`}
          </span>
          <span className="sp" />
          <div className="dv-wire-colors" role="group" aria-label="Wire colour">
            {(Object.keys(WIRE_COLORS) as WireColor[]).map((wc) => (
              <button
                key={wc}
                className={`dv-wc ${wireColor === wc ? 'active' : ''}`}
                style={{ borderColor: WIRE_COLORS[wc].hex }}
                onClick={() => setWireColor(wc)}
                title={WIRE_COLORS[wc].desc}
              >
                <i style={{ background: WIRE_COLORS[wc].hex }} />
                {wc}
              </button>
            ))}
          </div>
          <button onClick={undo} disabled={!past.length}>Undo</button>
          <button onClick={redo} disabled={!future.length}>Redo</button>
          <button onClick={toggleSnap}>{snapToGrid ? 'Grid: ON' : 'Grid: OFF'}</button>
          <button onClick={() => setZoom(zoom + 0.15)}>+</button>
          <button onClick={() => setZoom(zoom - 0.15)}>−</button>
          <button onClick={clearCircuit}>Clear</button>
        </div>

        <div
          className="dv-canvas-wrap"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const cid = e.dataTransfer.getData('text/plain');
            if (cid && DV_COMP_MAP[cid]) {
              const pt = toSvgCoords(e.clientX, e.clientY);
              addComponent(cid, pt.x - 40, pt.y - 30);
            }
          }}
        >
          <svg
            ref={svgRef}
            className="dv-svg"
            onMouseDown={(e) => {
              if (e.target === svgRef.current) {
                selectComponent(null);
                setPanning({ sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y });
              }
            }}
            onMouseMove={(e) => {
              if (dragging) {
                const pt = toSvgCoords(e.clientX, e.clientY);
                moveComponent(dragging.uid, pt.x - dragging.ox, pt.y - dragging.oy);
              } else if (panning) {
                setPan(panning.px + (e.clientX - panning.sx), panning.py + (e.clientY - panning.sy));
              }
            }}
            onMouseUp={() => { setDragging(null); setPanning(null); }}
          >
            <defs>
              <pattern id="dv-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="#0f172a" />
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              <rect x="-400" y="-400" width="2000" height="1400" fill="url(#dv-grid)" />
              {/* DIN Rails */}
              <rect x="20" y="64" width="760" height="14" rx="2" fill="#334155" stroke="#475569" />
              <rect x="20" y="184" width="760" height="14" rx="2" fill="#334155" stroke="#475569" />
              <rect x="20" y="294" width="760" height="14" rx="2" fill="#334155" stroke="#475569" />

              {/* Wires */}
              {circuit.wires.map((w) => {
                const a = termPos(circuit.components.find((c) => c.uid === w.fromUid)!, w.fromTerminal);
                const b = termPos(circuit.components.find((c) => c.uid === w.toUid)!, w.toTerminal);
                const midY = (a.y + b.y) / 2;
                const d = `M ${a.x} ${a.y} L ${a.x} ${midY} L ${b.x} ${midY} L ${b.x} ${b.y}`;
                const energized = !!sim.energizedWires[w.id];
                const stroke = WIRE_COLORS[w.color].hex;
                return (
                  <g key={w.id} className="dv-wire" onClick={() => deleteWire(w.id)}>
                    <title>Click to delete wire ({WIRE_COLORS[w.color].label})</title>
                    <path d={d} fill="none" stroke="transparent" strokeWidth="12" />
                    {energized && <path d={d} fill="none" stroke={stroke} strokeWidth="6" opacity="0.35" />}
                    <path
                      d={d}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={energized ? 3 : 2.2}
                      strokeDasharray={w.color === 'PE' ? '6 4' : undefined}
                    />
                  </g>
                );
              })}

              {/* Components */}
              {circuit.components.map((c) => {
                const def = DV_COMP_MAP[c.componentId];
                if (!def) return null;
                const sel = selectedUid === c.uid;
                const energized = !!sim.energizedCoils[c.uid];
                const lit = !!sim.lampsLit[c.uid];
                const isMotor = c.componentId === 'motor-3ph' || c.componentId === 'motor-1ph';
                const isSwitch = ['mcb', 'mccb', 'rccb', 'rcbo', 'btn-start', 'btn-stop', 'btn-estop', 'pb-no', 'pb-nc', 'selector-switch', 'float-switch', 'limit-switch', 'overload-relay'].includes(c.componentId);
                const isClosed = c.componentId === 'btn-stop' || c.componentId === 'btn-estop' || c.componentId === 'pb-nc'
                  ? !c.state.pressed
                  : c.componentId === 'btn-start' || c.componentId === 'pb-no'
                    ? !!c.state.pressed
                    : c.componentId === 'overload-relay'
                      ? !c.state.tripped && !faults.overloadTrip
                      : c.state.closed !== false;

                return (
                  <g
                    key={c.uid}
                    transform={`translate(${c.x}, ${c.y})`}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      selectComponent(c.uid);
                      const pt = toSvgCoords(e.clientX, e.clientY);
                      setDragging({ uid: c.uid, ox: pt.x - c.x, oy: pt.y - c.y });
                    }}
                    style={{ cursor: 'grab' }}
                  >
                    <rect
                      width={def.width}
                      height={def.height}
                      rx="6"
                      fill="#1e293b"
                      stroke={sel ? '#38bdf8' : energized ? '#22c55e' : '#475569'}
                      strokeWidth={sel ? 2.5 : 1.5}
                    />
                    <text x="8" y="24" fill="#f8fafc" fontSize="11" fontWeight="700">{c.tag}</text>
                    <text x="8" y="37" fill="#94a3b8" fontSize="9">{def.name.slice(0, 16)}</text>

                    {/* Lamp glow */}
                    {(c.componentId === 'lamp-run' || c.componentId === 'lamp-trip') && (
                      <circle
                        cx={def.width / 2}
                        cy={def.height / 2 + 2}
                        r="11"
                        fill={lit ? (c.componentId === 'lamp-run' ? '#22c55e' : '#f59e0b') : '#334155'}
                        stroke="#64748b"
                      />
                    )}

                    {/* Contactor indicator */}
                    {(c.componentId === 'contactor-k1' || c.componentId === 'contactor-k2') && (
                      <rect
                        x={def.width / 2 - 14}
                        y="44"
                        width="28"
                        height="12"
                        rx="2"
                        fill={energized ? '#22c55e' : '#334155'}
                      />
                    )}

                    {/* Motor shaft rotation */}
                    {isMotor && (
                      <g transform={`translate(${def.width / 2}, ${def.height / 2 + 10})`}>
                        <circle r="17" fill="#0f172a" stroke={sim.motorRunning ? '#22c55e' : '#475569'} strokeWidth="2" />
                        <g className={sim.motorRunning ? (sim.motorDirection === 'REV' ? 'dv-spin-rev' : 'dv-spin') : ''}>
                          <line x1="-11" y1="0" x2="11" y2="0" stroke="#38bdf8" strokeWidth="2.5" />
                          <line x1="0" y1="-11" x2="0" y2="11" stroke="#38bdf8" strokeWidth="2.5" />
                        </g>
                      </g>
                    )}

                    {/* Interactive toggle button on switches/breakers */}
                    {isSwitch && (
                      <g
                        transform={`translate(${def.width - 34}, 24)`}
                        onClick={(e) => { e.stopPropagation(); toggleComponentState(c.uid); }}
                        style={{ cursor: 'pointer' }}
                      >
                        <rect width="28" height="16" rx="3" fill={isClosed ? '#16a34a' : '#dc2626'} />
                        <text x="14" y="11" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="700">
                          {c.componentId === 'selector-switch' ? `P${c.state.position ?? 0}` : isClosed ? 'ON' : 'OFF'}
                        </text>
                      </g>
                    )}

                    {/* Terminals */}
                    {def.terminals.map((t) => {
                      const isFrom = wireFrom?.uid === c.uid && wireFrom?.terminal === t.id;
                      const pot = sim.potentials[`${c.uid}:${t.id}`];
                      return (
                        <g
                          key={t.id}
                          transform={`translate(${t.x}, ${t.y})`}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => { e.stopPropagation(); clickTerminal(c.uid, t.id); }}
                          style={{ cursor: 'crosshair' }}
                        >
                          <circle
                            r={isFrom ? 6.5 : 5}
                            fill={isFrom ? '#f97316' : pot && pot.acV > 0 ? '#ef4444' : '#cbd5e1'}
                            stroke="#0f172a"
                            strokeWidth="1.5"
                          />
                          <text x="0" y="-7" textAnchor="middle" fill="#cbd5e1" fontSize="8">{t.label}</text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* BOTTOM: Simulation Controls, Fault Injection & Virtual Multimeter */}
        <div className="dv-bottom">
          <div className="dv-sim-bar">
            <button className="pri" onClick={playSim} disabled={running}>▶ Play</button>
            <button onClick={pauseSim} disabled={!running}>⏸ Pause</button>
            <button onClick={stopSim}>⏹ Stop</button>
            <button onClick={resetSim}>↺ Reset</button>
            <span className="sp" />
            <label className="ck"><input type="checkbox" checked={!!faults.openWire} onChange={() => toggleFault('openWire')} />Fault: Open Wire</label>
            <label className="ck"><input type="checkbox" checked={!!faults.overloadTrip} onChange={() => toggleFault('overloadTrip')} />Fault: Overload Trip</label>
            <label className="ck"><input type="checkbox" checked={!!faults.phaseLoss} onChange={() => toggleFault('phaseLoss')} />Fault: Phase Loss</label>
          </div>

          <div className="dv-bottom-grid">
            <div className="dv-status-log">
              <b>Simulation &amp; Motor Status</b>
              <div className="dv-motor-readout">
                <span>Motor: <b>{sim.motorRunning ? `${sim.motorDirection} @ ${sim.motorRpm} RPM` : 'STOPPED (0 RPM)'}</b></span>
                <span>Supply: <b>{sim.supplyAvailable ? 'Available' : 'OFF'}</b></span>
              </div>
              <ul>
                {sim.messages.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </div>

            <div className="dv-multimeter">
              <div className="dv-mm-head">
                <b>Virtual Multimeter</b>
                <div className="dv-mm-modes">
                  {(['ACV', 'DCV', 'OHM', 'CONT'] as MultimeterMode[]).map((m) => (
                    <button key={m} className={mmMode === m ? 'pri' : ''} onClick={() => setMmMode(m)}>{m}</button>
                  ))}
                </div>
              </div>
              <div className="dv-mm-screen">
                <strong>{mmReading.display}</strong>
                <span>{mmReading.unit}</span>
                {mmReading.continuityBeep && <span className="dv-beep">♪ BEEP</span>}
              </div>
              <div className="dv-mm-probes">
                <label>
                  <span style={{ color: '#ef4444' }}>Red Probe (+):</span>
                  <select value={mmProbeA ?? ''} onChange={(e) => setMmProbe('A', e.target.value || null)}>
                    <option value="">-- Select terminal --</option>
                    {allTerminals.map((t) => <option key={t.ref} value={t.ref}>{t.label}</option>)}
                  </select>
                </label>
                <label>
                  <span style={{ color: '#94a3b8' }}>Black Probe (−):</span>
                  <select value={mmProbeB ?? ''} onChange={(e) => setMmProbe('B', e.target.value || null)}>
                    <option value="">-- Select terminal --</option>
                    {allTerminals.map((t) => <option key={t.ref} value={t.ref}>{t.label}</option>)}
                  </select>
                </label>
              </div>
              {mmReading.warning && <p className="note warn" style={{ margin: '4px 0 0', fontSize: 12 }}>{mmReading.warning}</p>}
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT: Mission / Component Inspector / AI Assistant */}
      <aside className="dv-ws-right">
        <div className="bar">
          {mission && <button aria-current={rightTab === 'mission'} onClick={() => setRightTab('mission')}>Mission</button>}
          <button aria-current={rightTab === 'inspect'} onClick={() => setRightTab('inspect')}>Inspector</button>
          <button aria-current={rightTab === 'ai'} onClick={() => setRightTab('ai')}>AI Tutor</button>
        </div>

        {rightTab === 'mission' && mission && (
          <div className="pad dv-mission-panel">
            <h3>Mission #{mission.number}: {mission.title}</h3>
            <p>{mission.objective}</p>
            <b>Wiring Instructions</b>
            <ul>{mission.wiringInstructions.map((w) => <li key={w}>{w}</li>)}</ul>
            <b>Simulation Steps</b>
            <ul>{mission.simulationInstructions.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="dim"><b>Hint:</b> {mission.hint}</p>
            <button
              className="pri"
              style={{ width: '100%', marginTop: 8 }}
              onClick={() => setMissionFeedback(checkCurrentMission().reason)}
            >
              Verify &amp; Complete Mission (+{mission.points} pts)
            </button>
            {missionFeedback && <p className="note" role="status">{missionFeedback}</p>}
          </div>
        )}

        {rightTab === 'inspect' && (
          <div className="pad">
            {selectedComp && selectedDef ? (
              <>
                <h3>{selectedComp.tag} — {selectedDef.name}</h3>
                <p className="dim">{selectedDef.iecSymbol} ({selectedDef.datasheetRef})</p>
                <p>{selectedDef.workingPrinciple}</p>
                <ul>{selectedDef.specs.map((s) => <li key={s}>{s}</li>)}</ul>
                <div className="dv-hero-actions">
                  <button onClick={() => rotateComponent(selectedComp.uid)}>Rotate 90°</button>
                  <button onClick={() => duplicateComponent(selectedComp.uid)}>Duplicate</button>
                  <button onClick={() => deleteComponent(selectedComp.uid)}>Delete</button>
                </div>
              </>
            ) : (
              <p className="dim">Click any component on the DIN-rail panel to inspect its IEC specs, rotate, duplicate, or delete it.</p>
            )}

            <hr style={{ borderColor: 'var(--ln)', margin: '14px 0' }} />
            <b>Save / Load Panel</b>
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <input value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder="Panel name" />
              <button onClick={() => { saveCircuitAs(saveName); setSaveName(''); }}>Save</button>
            </div>
            {Object.entries(savedCircuits).map(([id, sc]) => (
              <div key={id} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                <span>{sc.name}</span>
                <button onClick={() => loadCircuit(sc.circuit)}>Load</button>
              </div>
            ))}
          </div>
        )}

        {rightTab === 'ai' && <Assistant />}
      </aside>
    </div>
  );
}

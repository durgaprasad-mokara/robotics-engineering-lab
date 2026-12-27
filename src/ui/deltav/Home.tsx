'use client';
import { useState } from 'react';
import { curriculumStats, DOL_STARTER_CIRCUIT, DV_LABS, rankFor } from '@/engine/deltav/curriculum';
import { simulateCircuit } from '@/engine/deltav/sim';
import { tr } from '@/engine/i18n';
import { useDeltaV } from '@/state/deltavStore';
import { useApp } from '@/state/store';

export default function Home() {
  const {
    points,
    streak,
    completedMissions,
    passedQuizzes,
    lastLabId,
    lastMissionId,
    user,
    openLab,
    openMission,
    openFreeLab,
    setPage,
    resetProgress,
  } = useDeltaV();

  const { lang } = useApp();
  const t = tr(lang);
  const stats = curriculumStats();
  const rank = rankFor(points);
  const lastLab = DV_LABS.find((l) => l.id === lastLabId) ?? DV_LABS[0]!;
  const allMissions = lastLab.levels.flatMap((lv) => lv.missions);
  const lastMission = allMissions.find((m) => m.id === lastMissionId) ?? allMissions[0]!;
  const nextMission = allMissions.find((m) => !completedMissions.includes(m.id)) ?? lastMission;

  // Live Mini Motor Starter Preview state
  const [miniRunning, setMiniRunning] = useState(true);
  const [miniK1Held, setMiniK1Held] = useState(true);
  const miniCircuit = structuredClone(DOL_STARTER_CIRCUIT);
  const miniSim = simulateCircuit(miniCircuit, miniRunning, miniK1Held ? { k1: true } : {});

  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="dv-home">
      <section className="dv-hero">
        <div className="dv-hero-left">
          <span className="dv-badge">IEC 81346 · IEC 60617 · IEC 60898 · IEC 61008 · Indian Colour Code</span>
          <h1>{t.dvWelcome}{user ? `, ${user.name}` : ''}!</h1>
          <p className="dv-sub">
            {lastLab.name} · {completedMissions.length} of {stats.missions} missions completed
          </p>
          <div className="dv-next-box">
            <div>
              <strong>Next Mission #{nextMission.number}:</strong> {nextMission.title}
            </div>
            <p className="dim">{nextMission.objective}</p>
          </div>
          <div className="dv-hero-actions">
            <button className="pri" onClick={() => openMission(lastLab.id, nextMission.id)}>
              Continue: {nextMission.title} →
            </button>
            <button onClick={() => openFreeLab('lab1')}>{t.dvOpenFreeLab}</button>
            <button onClick={() => setPage('iot')}>ESP32 Water Pump Project</button>
          </div>
        </div>

        <div className="dv-mini-preview" aria-label="Live Mini Motor Starter Preview">
          <div className="dv-mini-head">
            <b>Live Mini Preview — DOL Starter</b>
            <span className={miniSim.motorRunning ? 'dv-pill on' : 'dv-pill'}>
              {miniSim.motorRunning ? `${miniSim.motorRpm} RPM` : 'STOPPED'}
            </span>
          </div>
          <div className="dv-mini-visual">
            <svg viewBox="0 0 180 90" width="100%" height="90">
              <rect x="8" y="12" width="44" height="66" rx="4" fill="#1e293b" stroke="#475569" />
              <text x="30" y="30" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">K1</text>
              <rect x="18" y="38" width="24" height="14" rx="2" fill={miniSim.energizedCoils.k1 ? '#22c55e' : '#475569'} />
              <text x="30" y="68" textAnchor="middle" fill="#94a3b8" fontSize="9">
                {miniSim.energizedCoils.k1 ? 'ENERGIZED' : 'IDLE'}
              </text>

              <line x1="52" y1="45" x2="104" y2="45" stroke={miniSim.motorRunning ? '#ef4444' : '#475569'} strokeWidth="3" />
              <circle cx="136" cy="45" r="30" fill="#1e293b" stroke={miniSim.motorRunning ? '#22c55e' : '#475569'} strokeWidth="2.5" />
              <g transform={`translate(136,45)`}>
                <g className={miniSim.motorRunning ? 'dv-spin' : ''}>
                  <line x1="-18" y1="0" x2="18" y2="0" stroke="#38bdf8" strokeWidth="3" />
                  <line x1="0" y1="-18" x2="0" y2="18" stroke="#38bdf8" strokeWidth="3" />
                </g>
                <circle cx="0" cy="0" r="5" fill="#f8fafc" />
              </g>
            </svg>
          </div>
          <div className="dv-mini-status">
            {miniSim.motorRunning
              ? 'Motor running at 1448 RPM. K1 contactor energized. Self-holding contact active.'
              : 'Motor stopped. Press Play to energize K1 DOL starter.'}
          </div>
          <div className="dv-mini-controls">
            <button onClick={() => { setMiniRunning(true); setMiniK1Held(true); }}>Play</button>
            <button onClick={() => setMiniRunning(false)}>Pause</button>
            <button onClick={() => { setMiniRunning(false); setMiniK1Held(false); }}>Stop</button>
            <button onClick={() => { setMiniRunning(true); setMiniK1Held(true); }}>Reset</button>
          </div>
        </div>
      </section>

      <section className="dv-stats-bar" aria-label="Progress statistics">
        <div className="dv-stat">
          <b>{completedMissions.length} / {stats.missions}</b>
          <span>{t.dvMissionsCompleted}</span>
        </div>
        <div className="dv-stat">
          <b>{Object.keys(passedQuizzes).length} / {stats.quizzes}</b>
          <span>{t.dvQuizzesPassed}</span>
        </div>
        <div className="dv-stat">
          <b>{points} pts</b>
          <span>{t.dvPointsEarned} · {streak}d streak</span>
        </div>
        <div className="dv-stat">
          <b>{rank.current.name}</b>
          <span>
            {rank.next ? `${rank.next.minPoints - points} pts to ${rank.next.name}` : 'Max Rank'}
          </span>
          <div className="bar2"><b style={{ width: `${rank.progressPct}%` }} /></div>
        </div>
      </section>

      <section className="dv-labs-section">
        <div className="dv-section-head">
          <h2>Seven Virtual Electrical &amp; Automation Laboratories</h2>
          <span className="dim">{stats.labs} Labs · {stats.levels} Levels · {stats.missions} Missions · {stats.quizzes} Quizzes</span>
        </div>
        <div className="dv-lab-grid">
          {DV_LABS.map((lab) => {
            const labMissions = lab.levels.flatMap((lv) => lv.missions);
            const done = labMissions.filter((m) => completedMissions.includes(m.id)).length;
            const locked = !lab.freeForGuest && !user;
            return (
              <div key={lab.id} className={`dv-lab-card ${locked ? 'locked' : ''}`}>
                <div className="dv-lab-top">
                  <h3>{lab.name}</h3>
                  <span className={`dv-tag ${locked ? 'lock' : 'open'}`}>
                    {locked ? 'Sign in to unlock' : lab.freeForGuest ? 'Free for Guest' : 'Unlocked'}
                  </span>
                </div>
                <p>{lab.description}</p>
                <div className="dv-lab-foot">
                  <span>{done} / {labMissions.length} missions</span>
                  <div className="dv-lab-btns">
                    <button className="pri" onClick={() => openLab(lab.id)}>Open Lab</button>
                    <button onClick={() => openFreeLab(lab.id)}>Free Lab</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="dv-reset-bar">
        {!confirmReset ? (
          <button onClick={() => setConfirmReset(true)}>Reset my progress</button>
        ) : (
          <div className="dv-confirm">
            <span>Are you sure? This will clear all points, missions, and quiz scores.</span>
            <button className="pri" onClick={() => { resetProgress(); setConfirmReset(false); }}>Confirm Reset</button>
            <button onClick={() => setConfirmReset(false)}>Cancel</button>
          </div>
        )}
      </section>
    </div>
  );
}

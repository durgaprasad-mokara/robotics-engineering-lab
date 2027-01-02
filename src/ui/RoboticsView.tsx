'use client';
import { useEffect, useState } from 'react';
import {
  ALL_ROBOTICS_LESSONS,
  createInitialRobotSim,
  ROBOTICS_COMPANIES,
  ROBOTICS_MODULES,
  ROBOTICS_PROJECTS,
  stepRobotSim,
  type RoboticsDiagramKind,
  type RoboticsLesson,
  type RoboticsLevel,
} from '@/engine/roboticsCurriculum';
import { useApp } from '@/state/store';
import { RoboticsLearningHubPanel, RoboticsLearningVideosPanel } from './RoboticsHubPanel';

type SubTab = 'home' | 'hub' | 'videos' | 'lessons' | 'lab' | 'projects' | 'companies' | 'progress';

function RoboticsDiagram({ kind, caption }: { kind: RoboticsDiagramKind; caption: string }) {
  return (
    <figure style={{ margin: '14px 0', padding: 12, background: '#0b1322', border: '1px solid #293850', borderRadius: 8 }}>
      <svg viewBox="0 0 640 160" width="100%" style={{ maxHeight: 170, display: 'block' }} role="img" aria-label={caption}>
        {kind === 'sense-think-act' && (
          <g fontFamily="IBM Plex Sans, sans-serif" fontSize="12" fill="#e8eef7" textAnchor="middle">
            <rect x="20" y="45" width="120" height="52" rx="8" fill="#17253b" stroke="#5aa9ff" />
            <text x="80" y="68" fontWeight="600">SENSE</text>
            <text x="80" y="85" fontSize="10" fill="#9fb0c6">Ultrasonic / LiDAR / IMU</text>
            <path d="M140 71h45" stroke="#5aa9ff" strokeWidth="2" markerEnd="url(#arr)" />
            <rect x="190" y="45" width="130" height="52" rx="8" fill="#17253b" stroke="#ff7a3d" />
            <text x="255" y="68" fontWeight="600">THINK</text>
            <text x="255" y="85" fontSize="10" fill="#9fb0c6">ESP32 / ROS 2 / PID</text>
            <path d="M320 71h45" stroke="#ff7a3d" strokeWidth="2" />
            <rect x="370" y="45" width="120" height="52" rx="8" fill="#17253b" stroke="#6fd08c" />
            <text x="430" y="68" fontWeight="600">ACT</text>
            <text x="430" y="85" fontSize="10" fill="#9fb0c6">H-Bridge / Motors</text>
            <path d="M490 71h40" stroke="#6fd08c" strokeWidth="2" />
            <rect x="530" y="45" width="90" height="52" rx="8" fill="#1e293b" stroke="#f2c14e" />
            <text x="575" y="68" fontWeight="600">MOTION</text>
            <text x="575" y="85" fontSize="10" fill="#9fb0c6">World State</text>
            <path d="M575 97v32H80V97" fill="none" stroke="#9fb0c6" strokeDasharray="5 4" strokeWidth="1.6" />
            <text x="325" y="144" fontSize="11" fill="#93c5fd">Closed-Loop Feedback (Encoders / Sensors)</text>
          </g>
        )}
        {kind === 'h-bridge' && (
          <g fontFamily="IBM Plex Sans, sans-serif" fontSize="12" fill="#e8eef7" textAnchor="middle">
            <line x1="160" y1="22" x2="480" y2="22" stroke="#ff7a3d" strokeWidth="3" />
            <text x="320" y="15" fontSize="11" fill="#ffb38a">+V Motor Supply (12 V / 24 V)</text>
            <rect x="170" y="34" width="80" height="30" rx="5" fill="#17253b" stroke="#5aa9ff" /><text x="210" y="53">Q1 (HS)</text>
            <rect x="390" y="34" width="80" height="30" rx="5" fill="#17253b" stroke="#5aa9ff" /><text x="430" y="53">Q3 (HS)</text>
            <line x1="210" y1="64" x2="210" y2="96" stroke="#5aa9ff" strokeWidth="2" />
            <line x1="430" y1="64" x2="430" y2="96" stroke="#5aa9ff" strokeWidth="2" />
            <rect x="275" y="62" width="90" height="36" rx="18" fill="#1e293b" stroke="#6fd08c" strokeWidth="2" /><text x="320" y="84" fontWeight="600">DC MOTOR</text>
            <line x1="210" y1="80" x2="275" y2="80" stroke="#6fd08c" strokeWidth="2" />
            <line x1="365" y1="80" x2="430" y2="80" stroke="#6fd08c" strokeWidth="2" />
            <rect x="170" y="96" width="80" height="30" rx="5" fill="#17253b" stroke="#5aa9ff" /><text x="210" y="115">Q2 (LS)</text>
            <rect x="390" y="96" width="80" height="30" rx="5" fill="#17253b" stroke="#5aa9ff" /><text x="430" y="115">Q4 (LS)</text>
            <line x1="160" y1="142" x2="480" y2="142" stroke="#9fb0c6" strokeWidth="2" />
            <text x="320" y="155" fontSize="11" fill="#9fb0c6">GND · Q1+Q4 = Forward | Q3+Q2 = Reverse</text>
          </g>
        )}
        {kind === 'pid-loop' && (
          <g fontFamily="IBM Plex Sans, sans-serif" fontSize="12" fill="#e8eef7" textAnchor="middle">
            <text x="55" y="68" fill="#93c5fd">Setpoint r(t)</text>
            <circle cx="130" cy="64" r="16" fill="#17253b" stroke="#5aa9ff" /><text x="130" y="68">Σ</text>
            <path d="M95 64h19" stroke="#5aa9ff" strokeWidth="2" />
            <rect x="175" y="38" width="145" height="52" rx="8" fill="#17253b" stroke="#ff7a3d" />
            <text x="247" y="60" fontWeight="600">PID Controller</text>
            <text x="247" y="77" fontSize="10" fill="#ffb38a">Kp·e + Ki∫e dt + Kd·de/dt</text>
            <path d="M146 64h29M320 64h35" stroke="#ff7a3d" strokeWidth="2" />
            <rect x="355" y="38" width="130" height="52" rx="8" fill="#17253b" stroke="#6fd08c" />
            <text x="420" y="60" fontWeight="600">Motor + Load</text>
            <text x="420" y="77" fontSize="10" fill="#9fb0c6">Plant Dynamics</text>
            <path d="M485 64h95" stroke="#6fd08c" strokeWidth="2" />
            <text x="560" y="54" fill="#6fd08c">Output y(t)</text>
            <path d="M525 64v58H130V80" fill="none" stroke="#9fb0c6" strokeWidth="1.8" />
            <rect x="275" y="106" width="120" height="28" rx="6" fill="#1e293b" stroke="#5aa9ff" /><text x="335" y="124" fontSize="11">Encoder / Sensor</text>
          </g>
        )}
        {kind === 'kinematics-2dof' && (
          <g fontFamily="IBM Plex Sans, sans-serif" fontSize="12" fill="#e8eef7">
            <line x1="140" y1="130" x2="480" y2="130" stroke="#334155" strokeWidth="2" />
            <circle cx="190" cy="130" r="8" fill="#ff7a3d" />
            <line x1="190" y1="130" x2="310" y2="75" stroke="#5aa9ff" strokeWidth="6" strokeLinecap="round" />
            <circle cx="310" cy="75" r="7" fill="#ff7a3d" />
            <line x1="310" y1="75" x2="430" y2="45" stroke="#6fd08c" strokeWidth="5" strokeLinecap="round" />
            <circle cx="430" cy="45" r="6" fill="#f2c14e" />
            <text x="205" y="120" fill="#ffb38a">θ₁</text>
            <text x="242" y="92" fill="#93c5fd">L₁</text>
            <text x="325" y="70" fill="#ffb38a">θ₂</text>
            <text x="368" y="50" fill="#6fd08c">L₂</text>
            <text x="442" y="48" fill="#f2c14e">End Effector (x, y)</text>
          </g>
        )}
        {kind === 'ros2-graph' && (
          <g fontFamily="IBM Plex Sans, sans-serif" fontSize="12" fill="#e8eef7" textAnchor="middle">
            <ellipse cx="95" cy="75" rx="70" ry="28" fill="#17253b" stroke="#5aa9ff" /><text x="95" y="79">/lidar_node</text>
            <rect x="195" y="57" width="80" height="36" rx="4" fill="#1e293b" stroke="#f2c14e" /><text x="235" y="79">/scan</text>
            <ellipse cx="365" cy="75" rx="68" ry="28" fill="#17253b" stroke="#ff7a3d" /><text x="365" y="79">/nav2_node</text>
            <rect x="460" y="57" width="90" height="36" rx="4" fill="#1e293b" stroke="#6fd08c" /><text x="505" y="79">/cmd_vel</text>
            <path d="M165 75h30M275 75h22M433 75h27" stroke="#9fb0c6" strokeWidth="2" />
            <text x="320" y="135" fontSize="11" fill="#93c5fd">DDS Publish / Subscribe Middleware + TF2 Coordinate Tree</text>
          </g>
        )}
        {kind === 'diff-drive' && (
          <g fontFamily="IBM Plex Sans, sans-serif" fontSize="12" fill="#e8eef7" textAnchor="middle">
            <rect x="240" y="34" width="160" height="90" rx="12" fill="#17253b" stroke="#5aa9ff" strokeWidth="2" />
            <rect x="224" y="46" width="16" height="66" rx="4" fill="#ff7a3d" />
            <rect x="400" y="46" width="16" height="66" rx="4" fill="#ff7a3d" />
            <circle cx="320" cy="48" r="10" fill="#6fd08c" />
            <text x="320" y="84" fontWeight="600">Robot Base</text>
            <text x="320" y="102" fontSize="10" fill="#9fb0c6">Track Width W</text>
            <text x="175" y="84" fill="#ffb38a">v_L (Left)</text>
            <text x="465" y="84" fill="#ffb38a">v_R (Right)</text>
            <text x="320" y="22" fill="#6fd08c">Ultrasonic / LiDAR Front Scan</text>
          </g>
        )}
      </svg>
      <figcaption className="dim" style={{ fontSize: 12, marginTop: 6 }}>{caption}</figcaption>
    </figure>
  );
}

function LessonDetail({ lesson, onSelectLesson }: { lesson: RoboticsLesson; onSelectLesson: (id: string) => void }) {
  const { progress } = useApp();
  const S = useApp.getState();
  const done = !!progress.roboticsDone?.[lesson.id];
  const savedScore = progress.roboticsQuiz?.[lesson.id];
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
  }, [lesson.id]);

  const submitQuiz = () => {
    let correct = 0;
    lesson.mcqs.forEach((m, idx) => { if (answers[idx] === m.correct) correct++; });
    const pct = Math.round((correct / lesson.mcqs.length) * 100);
    setSubmitted(true);
    S.recordRoboticsQuiz(lesson.id, pct);
  };

  return (
    <article className="rob-lesson">
      <header className="ph">
        <div>
          <span className="wb-cat-pill">{lesson.level}</span>
          <h1>{lesson.title}</h1>
          <p className="dim">Prerequisites: {lesson.prerequisites.join(', ')}</p>
        </div>
        <div className="qs">
          <button className={done ? 'ok' : 'pri'} onClick={() => S.toggleRoboticsLesson(lesson.id)}>
            {done ? '✓ Completed' : 'Mark Complete'}
          </button>
          {lesson.nextLessonId && (
            <button onClick={() => onSelectLesson(lesson.nextLessonId!)}>Next Lesson →</button>
          )}
        </div>
      </header>

      <section className="rob-card">
        <h3>Learning Objectives</h3>
        <ul>{lesson.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
      </section>

      <div className="two">
        <section className="rob-card"><h3>What Is It?</h3><p>{lesson.whatIsIt}</p></section>
        <section className="rob-card"><h3>Why Is It Needed?</h3><p>{lesson.whyNeeded}</p></section>
      </div>

      <section className="rob-card">
        <h3>How It Works &amp; Working Principle</h3>
        <p>{lesson.howItWorks}</p>
        <p><b>Principle:</b> {lesson.workingPrinciple}</p>
        <p>{lesson.detailedExplanation}</p>
      </section>

      <RoboticsDiagram kind={lesson.diagram} caption={lesson.diagramCaption} />

      <div className="two">
        <section className="rob-card"><h3>Internal Components</h3><ul>{lesson.internalComponents.map((c) => <li key={c}>{c}</li>)}</ul></section>
        <section className="rob-card"><h3>Types &amp; Classifications</h3><ul>{lesson.types.map((t) => <li key={t}>{t}</li>)}</ul></section>
      </div>

      <section className="rob-card">
        <h3>Formulas &amp; Worked Numerical Example</h3>
        <pre className="ser">{lesson.formulas.join('\n')}</pre>
        <p style={{ marginTop: 8 }}><b>Worked Example:</b> {lesson.workedExample}</p>
      </section>

      <div className="two">
        <section className="rob-card"><h3>Real-World Examples</h3><ul>{lesson.realWorldExamples.map((e) => <li key={e}>{e}</li>)}</ul></section>
        <section className="rob-card"><h3>Industrial Applications</h3><ul>{lesson.industrialApplications.map((e) => <li key={e}>{e}</li>)}</ul></section>
      </div>

      <section className="rob-card">
        <h3>Practical Experiment</h3>
        <p>{lesson.practicalExperiment}</p>
        {lesson.wiringNotes && <p><b>Wiring:</b> {lesson.wiringNotes}</p>}
        {lesson.code && (
          <>
            <pre className="ser">{lesson.code}</pre>
            {lesson.codeExplanation && <ul>{lesson.codeExplanation.map((line) => <li key={line}>{line}</li>)}</ul>}
            {lesson.expectedOutput && <p><b>Expected Output:</b> {lesson.expectedOutput}</p>}
          </>
        )}
      </section>

      <div className="two">
        <section className="rob-card"><h3>Common Errors &amp; Troubleshooting</h3><ul>{[...lesson.commonErrors, ...lesson.troubleshooting].map((x) => <li key={x}>{x}</li>)}</ul></section>
        <section className="rob-card"><h3>Advantages, Limits &amp; Safety</h3><ul>{lesson.advantages.map((a) => <li key={a}>+ {a}</li>)}{lesson.limitations.map((l) => <li key={l}>− {l}</li>)}</ul><p className="safe">{lesson.safetyPrecautions.join(' ')}</p></section>
      </div>

      <section className="rob-card">
        <h3>Technical Interview Q&amp;A (5)</h3>
        <dl>{lesson.interviewQA.map((qa) => <div key={qa.q}><dt>{qa.q}</dt><dd>{qa.a}</dd></div>)}</dl>
      </section>

      <section className="rob-card">
        <h3>Knowledge Check — 5 MCQs {savedScore !== undefined && <span className="dv-tag open">Best: {savedScore}%</span>}</h3>
        {lesson.mcqs.map((m, idx) => (
          <fieldset key={idx}>
            <legend>{idx + 1}. {m.q}</legend>
            {m.options.map((opt, oi) => {
              const cls = submitted ? (oi === m.correct ? 'yes' : answers[idx] === oi ? 'no' : '') : '';
              return (
                <label key={oi} className={cls}>
                  <input type="radio" name={`q-${lesson.id}-${idx}`} checked={answers[idx] === oi} onChange={() => setAnswers((p) => ({ ...p, [idx]: oi }))} />
                  <span>{opt}</span>
                </label>
              );
            })}
            {submitted && <p className="dim" style={{ fontSize: 13 }}>{m.why}</p>}
          </fieldset>
        ))}
        <button className="pri" style={{ marginTop: 10 }} onClick={submitQuiz}>Submit Quiz</button>
      </section>

      <section className="rob-card">
        <h3>Practical Assignment &amp; Summary</h3>
        <p><b>Assignment:</b> {lesson.assignment}</p>
        <p><b>Summary:</b> {lesson.summary}</p>
      </section>
    </article>
  );
}

export default function RoboticsView() {
  const { progress } = useApp();
  const S = useApp.getState();
  const [sub, setSub] = useState<SubTab>('home');
  const [levelFilter, setLevelFilter] = useState<'All' | RoboticsLevel>('All');
  const [compCat, setCompCat] = useState<string>('All');

  const activeLesson = ALL_ROBOTICS_LESSONS.find((l) => l.id === progress.lastRoboticsLesson) ?? ALL_ROBOTICS_LESSONS[0]!;
  const selectLesson = (id: string) => {
    S.setLastRoboticsLesson(id);
    setSub('lessons');
  };

  // Interactive Robotics Lab state
  const [sim, setSim] = useState(createInitialRobotSim);
  const [obstacleCm, setObstacleCm] = useState(45);
  const [kp, setKp] = useState(1.2);
  const [ki, setKi] = useState(0.25);
  const [kd, setKd] = useState(0.08);
  const [theta1, setTheta1] = useState(35);
  const [theta2, setTheta2] = useState(40);
  const L1 = 75, L2 = 55;

  useEffect(() => {
    if (!sim.running) return;
    const id = setInterval(() => {
      setSim((prev) => stepRobotSim(prev, obstacleCm, kp, ki, kd));
    }, 250);
    return () => clearInterval(id);
  }, [sim.running, obstacleCm, kp, ki, kd]);

  const doneMap = progress.roboticsDone ?? {};
  const quizMap = progress.roboticsQuiz ?? {};
  const completedCount = ALL_ROBOTICS_LESSONS.filter((l) => doneMap[l.id]).length;
  const pct = Math.round((completedCount / ALL_ROBOTICS_LESSONS.length) * 100);

  const t1Rad = (theta1 * Math.PI) / 180;
  const t12Rad = ((theta1 + theta2) * Math.PI) / 180;
  const jx = 120 + L1 * Math.cos(t1Rad);
  const jy = 145 - L1 * Math.sin(t1Rad);
  const ex = jx + L2 * Math.cos(t12Rad);
  const ey = jy - L2 * Math.sin(t12Rad);

  return (
    <div className="page rob-wrap">
      <header className="ph">
        <div>
          <h1>Robotics Engineering — Complete Learning Platform</h1>
          <p className="dim">Understand → Learn → Explore → Calculate → Design → Program → Simulate → Build → Test → Innovate</p>
        </div>
        <div className="qs">
          {([
            ['home', 'Robotics Home'],
            ['hub', 'Learning Hub (15)'],
            ['videos', 'Robotics Videos'],
            ['lessons', `Modules & Lessons (${ROBOTICS_MODULES.length})`],
            ['lab', 'Robotics Lab'],
            ['projects', `Projects (${ROBOTICS_PROJECTS.length})`],
            ['companies', `Companies (${ROBOTICS_COMPANIES.length})`],
            ['progress', 'My Progress'],
          ] as [SubTab, string][]).map(([k, label]) => (
            <button key={k} className={sub === k ? 'pri' : ''} onClick={() => setSub(k)}>{label}</button>
          ))}
        </div>
      </header>

      {sub === 'home' && (
        <div>
          <section className="dv-stats-bar">
            <div className="dv-stat"><b>{completedCount} / {ALL_ROBOTICS_LESSONS.length}</b><span>Core Lessons Completed ({pct}%)</span></div>
            <div className="dv-stat"><b>20 Modules</b><span>Beginner · Intermediate · Advanced</span></div>
            <div className="dv-stat"><b>{ROBOTICS_PROJECTS.length} Projects</b><span>Guided Hardware &amp; ROS 2 Builds</span></div>
            <div className="dv-stat"><b>{ROBOTICS_COMPANIES.length} Companies</b><span>Global &amp; Indian Robotics Case Studies</span></div>
          </section>

          <section className="rob-card" style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <span className="wb-cat-pill">Recommended Next Lesson</span>
                <h2 style={{ margin: '4px 0' }}>{activeLesson.title}</h2>
                <p className="dim">{activeLesson.whatIsIt}</p>
              </div>
              <div className="qs">
                <button className="pri" onClick={() => selectLesson(activeLesson.id)}>Continue Learning →</button>
                <button onClick={() => setSub('lab')}>Open Robotics Lab</button>
              </div>
            </div>
          </section>

          <h2>3-Level Learning Paths</h2>
          <div className="dv-lab-grid">
            {(['Beginner', 'Intermediate', 'Advanced'] as RoboticsLevel[]).map((lvl) => {
              const mods = ROBOTICS_MODULES.filter((m) => m.level === lvl);
              const lsn = mods.flatMap((m) => m.lessons);
              const dn = lsn.filter((l) => doneMap[l.id]).length;
              return (
                <div key={lvl} className="dv-lab-card">
                  <div className="dv-lab-top">
                    <h3>{lvl} Robotics</h3>
                    <span className="dv-tag open">{dn}/{lsn.length}</span>
                  </div>
                  <p className="dim" style={{ fontSize: 13 }}>{mods.map((m) => `${m.number}. ${m.title}`).join(' · ')}</p>
                  <div className="dv-lab-foot">
                    <button className="pri" onClick={() => { setLevelFilter(lvl); selectLesson(lsn[0]!.id); }}>Explore {lvl} →</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {sub === 'lessons' && (
        <div className="rob-split">
          <aside className="rob-sidebar">
            <div className="bar">
              <select aria-label="Filter level" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value as 'All' | RoboticsLevel)} style={{ width: '100%' }}>
                <option value="All">All Levels (20 Modules)</option>
                <option value="Beginner">Beginner (Modules 1–8)</option>
                <option value="Intermediate">Intermediate (Modules 9–14)</option>
                <option value="Advanced">Advanced (Modules 15–20)</option>
              </select>
            </div>
            <div className="scr">
              {ROBOTICS_MODULES.filter((m) => levelFilter === 'All' || m.level === levelFilter).map((m) => (
                <div key={m.id} className="rob-mod-group">
                  <div className="rob-mod-title">M{m.number}. {m.title}</div>
                  {m.lessons.map((l) => (
                    <button
                      key={l.id}
                      className={`rob-lsn-btn ${activeLesson.id === l.id ? 'on' : ''}`}
                      onClick={() => selectLesson(l.id)}
                    >
                      <span>{doneMap[l.id] ? '✓ ' : ''}{l.title}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </aside>
          <div className="rob-main">
            <LessonDetail lesson={activeLesson} onSelectLesson={selectLesson} />
          </div>
        </div>
      )}

      {sub === 'lab' && (
        <div className="two">
          <section className="rob-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ margin: 0 }}>Mobile Robot &amp; PID Simulator</h2>
              <div className="qs" style={{ margin: 0 }}>
                {sim.running
                  ? <button className="run" onClick={() => setSim((s) => ({ ...s, running: false }))}>Pause</button>
                  : <button className="run" onClick={() => setSim((s) => ({ ...s, running: true }))}>Run</button>}
                <button onClick={() => setSim(createInitialRobotSim())}>Reset</button>
              </div>
            </div>
            <svg viewBox="0 0 320 220" width="100%" style={{ background: '#0b1322', borderRadius: 8, border: '1px solid #293850' }}>
              <rect x="10" y="10" width="300" height="200" fill="none" stroke="#1e293b" />
              <g transform={`translate(${sim.x}, ${sim.y}) rotate(${sim.headingDeg})`}>
                <circle cx="0" cy="0" r="14" fill="#1e3a5f" stroke="#5aa9ff" strokeWidth="2" />
                <line x1="0" y1="0" x2="18" y2="0" stroke="#ff7a3d" strokeWidth="3" />
              </g>
              <text x="16" y="26" fontSize="11" fill="#93c5fd">Mode: {sim.mode} · Speed: {sim.rpmActual} RPM</text>
            </svg>
            <div className="env" style={{ marginTop: 12 }}>
              <label className="sl"><span>Obstacle Distance<b>{obstacleCm} cm</b></span><input type="range" min={5} max={100} value={obstacleCm} onChange={(e) => setObstacleCm(+e.target.value)} /></label>
              <label className="sl"><span>PID Kp<b>{kp}</b></span><input type="range" min={0.2} max={3} step={0.1} value={kp} onChange={(e) => setKp(+e.target.value)} /></label>
              <label className="sl"><span>PID Ki<b>{ki}</b></span><input type="range" min={0} max={1} step={0.05} value={ki} onChange={(e) => setKi(+e.target.value)} /></label>
              <label className="sl"><span>PID Kd<b>{kd}</b></span><input type="range" min={0} max={0.5} step={0.02} value={kd} onChange={(e) => setKd(+e.target.value)} /></label>
            </div>
            <pre className="ser" style={{ maxHeight: 130, marginTop: 10 }}>{sim.log.join('\n')}</pre>
          </section>

          <section className="rob-card">
            <h2 style={{ marginTop: 0 }}>2-DOF Robotic Arm Forward Kinematics</h2>
            <svg viewBox="0 0 260 180" width="100%" style={{ background: '#0b1322', borderRadius: 8, border: '1px solid #293850' }}>
              <line x1="20" y1="145" x2="240" y2="145" stroke="#334155" strokeWidth="2" />
              <circle cx="120" cy="145" r="7" fill="#ff7a3d" />
              <line x1="120" y1="145" x2={jx} y2={jy} stroke="#5aa9ff" strokeWidth="6" strokeLinecap="round" />
              <circle cx={jx} cy={jy} r="6" fill="#ff7a3d" />
              <line x1={jx} y1={jy} x2={ex} y2={ey} stroke="#6fd08c" strokeWidth="5" strokeLinecap="round" />
              <circle cx={ex} cy={ey} r="5" fill="#f2c14e" />
              <text x="14" y="22" fontSize="11" fill="#f2c14e">End Effector: x={(ex - 120).toFixed(1)} mm, y={(145 - ey).toFixed(1)} mm</text>
            </svg>
            <div className="env" style={{ marginTop: 12 }}>
              <label className="sl"><span>Joint θ₁<b>{theta1}°</b></span><input type="range" min={0} max={160} value={theta1} onChange={(e) => setTheta1(+e.target.value)} /></label>
              <label className="sl"><span>Joint θ₂<b>{theta2}°</b></span><input type="range" min={-120} max={120} value={theta2} onChange={(e) => setTheta2(+e.target.value)} /></label>
            </div>
            <p className="dim" style={{ fontSize: 13, marginTop: 8 }}>Virtual simulation only. Link lengths L₁ = 75 mm, L₂ = 55 mm.</p>
          </section>
        </div>
      )}

      {sub === 'projects' && (
        <div>
          <div className="qs" style={{ marginBottom: 14 }}>
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button key={lvl} className={levelFilter === lvl ? 'pri' : ''} onClick={() => setLevelFilter(lvl)}>{lvl}</button>
            ))}
          </div>
          <div className="dv-lab-grid">
            {ROBOTICS_PROJECTS.filter((p) => levelFilter === 'All' || p.level === levelFilter).map((p) => (
              <div key={p.id} className="dv-lab-card">
                <div className="dv-lab-top">
                  <h3>{p.number}. {p.title}</h3>
                  <span className="dv-tag open">{p.level}</span>
                </div>
                <p className="dim" style={{ fontSize: 13 }}>{p.summary}</p>
                <p style={{ fontSize: 12 }}><b>BOM:</b> {p.components.join(', ')}</p>
                <p style={{ fontSize: 12 }}><b>Architecture:</b> {p.architecture}</p>
                <p style={{ fontSize: 12 }}><b>Wiring:</b> {p.wiring.join(' · ')}</p>
                <p style={{ fontSize: 12, color: '#fca5a5' }}><b>Safety:</b> {p.safety}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {sub === 'companies' && (
        <div>
          <div className="qs" style={{ marginBottom: 14 }}>
            {['All', 'Industrial Robotics', 'Autonomous & Mobile', 'AI & Robotics Tech', 'Indian Robotics'].map((cat) => (
              <button key={cat} className={compCat === cat ? 'pri' : ''} onClick={() => setCompCat(cat)}>{cat}</button>
            ))}
          </div>
          <div className="dv-lab-grid">
            {ROBOTICS_COMPANIES.filter((c) => compCat === 'All' || c.category === compCat).map((c) => (
              <div key={c.id} className="dv-lab-card">
                <div className="dv-lab-top">
                  <h3>{c.name}</h3>
                  <span className="dv-tag">{c.category}</span>
                </div>
                <small>{c.hq}</small>
                <p style={{ fontSize: 13 }}>{c.intro}</p>
                <p style={{ fontSize: 12 }}><b>Products:</b> {c.manufactures.join(', ')}</p>
                <p style={{ fontSize: 12 }}><b>Controllers &amp; Sensors:</b> {c.sensorsAndControllers}</p>
                <p style={{ fontSize: 12 }}><b>Software:</b> {c.softwareStack}</p>
                <p style={{ fontSize: 12 }}><b>Skills:</b> {c.skillsRequired.join(', ')}</p>
                <div className="dv-lab-foot">
                  <a href={c.officialUrl} target="_blank" rel="noreferrer">Official Resource ↗</a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {sub === 'hub' && <RoboticsLearningHubPanel onOpenVideos={() => setSub('videos')} />}

      {sub === 'videos' && <RoboticsLearningVideosPanel />}

      {sub === 'progress' && (
        <div className="dv-lab-grid">
          {ROBOTICS_MODULES.map((m) => {
            const dn = m.lessons.filter((l) => doneMap[l.id]).length;
            const scores = m.lessons.map((l) => quizMap[l.id]).filter((s): s is number => s !== undefined);
            const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
            return (
              <div key={m.id} className="dv-lab-card">
                <div className="dv-lab-top">
                  <h3>M{m.number}. {m.title}</h3>
                  <span className={`dv-tag ${dn === m.lessons.length ? 'open' : ''}`}>{dn}/{m.lessons.length}</span>
                </div>
                <small>{m.level} · Avg Quiz: {avg}%</small>
                <div className="dv-lab-foot">
                  <button className="pri" onClick={() => selectLesson(m.lessons[0]!.id)}>Open Module</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

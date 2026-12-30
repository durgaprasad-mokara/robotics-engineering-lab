'use client';
import { useMemo, useState } from 'react';
import { MODBUS_CURRICULUM, type ModbusLevel } from '@/engine/modbus/curriculum';
import type { ModbusSectionId } from '@/engine/modbus/types';
import { useApp } from '@/state/store';

interface Props {
  section: ModbusSectionId;
  onGoSection: (s: ModbusSectionId) => void;
}

const SECTION_DEFAULT_LESSON: Partial<Record<ModbusSectionId, string>> = {
  fundamentals: 'beg-01-what-is-modbus',
  architecture: 'beg-03-master-slave-client-server',
  rtu: 'beg-04-modbus-rtu',
  ascii: 'beg-05-modbus-ascii',
  tcp: 'beg-06-modbus-tcp',
  rs232: 'beg-07-rs232',
  rs485: 'beg-08-rs485',
};

export default function ModbusLearningPanel({ section, onGoSection }: Props) {
  const { progress } = useApp();
  const S = useApp.getState();

  const [levelFilter, setLevelFilter] = useState<ModbusLevel | 'All'>('All');
  const [selectedId, setSelectedId] = useState<string>(
    SECTION_DEFAULT_LESSON[section] ?? progress.lastModbusLesson ?? MODBUS_CURRICULUM[0]!.id,
  );
  const [quizAns, setQuizAns] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const filtered = useMemo(
    () => (levelFilter === 'All' ? MODBUS_CURRICULUM : MODBUS_CURRICULUM.filter((l) => l.level === levelFilter)),
    [levelFilter],
  );

  const activeLesson = useMemo(() => {
    const mappedId = SECTION_DEFAULT_LESSON[section];
    if (mappedId && section !== 'learning_assessments') {
      return MODBUS_CURRICULUM.find((l) => l.id === mappedId) ?? MODBUS_CURRICULUM[0]!;
    }
    return MODBUS_CURRICULUM.find((l) => l.id === selectedId) ?? MODBUS_CURRICULUM[0]!;
  }, [section, selectedId]);

  const doneMap = progress.modbusDone ?? {};
  const quizMap = progress.modbusQuiz ?? {};
  const completedCount = MODBUS_CURRICULUM.filter((l) => doneMap[l.id]).length;

  const selectLesson = (id: string) => {
    setSelectedId(id);
    setQuizAns({});
    setQuizSubmitted(false);
    S.setLastModbusLesson(id);
    if (section !== 'learning_assessments') onGoSection('learning_assessments');
  };

  const submitQuiz = () => {
    let score = 0;
    activeLesson.mcqs.forEach((m, i) => {
      if (quizAns[i] === m.answer) score++;
    });
    setQuizSubmitted(true);
    S.recordModbusQuiz(activeLesson.id, score);
    S.say(`Quiz scored ${score}/5 for "${activeLesson.title}".`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {section === 'rs485' && (
        <section className="mb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h2 style={{ margin: 0 }}>Interactive RS485 Differential Bus Wiring</h2>
              <small className="dim">Half-duplex 2-wire twisted-pair daisy-chain topology (TIA/EIA-485)</small>
            </div>
            <span className="mb-badge warn">120Ω Termination at Ends Only</span>
          </div>
          <div style={{ overflowX: 'auto', marginTop: 12 }}>
            <svg viewBox="0 0 860 190" style={{ width: '100%', minWidth: 620, height: 180, background: '#09101d', borderRadius: 8, border: '1px solid var(--ln)' }}>
              <rect x="20" y="52" width="130" height="76" rx="8" fill="#132238" stroke="#5aa9ff" />
              <text x="85" y="84" textAnchor="middle" fill="#e8eef7" fontSize="13" fontWeight="600">Laptop / PC</text>
              <text x="85" y="104" textAnchor="middle" fill="#9fb0c6" fontSize="11">Web Serial / Agent</text>

              <line x1="150" y1="90" x2="205" y2="90" stroke="#9fb0c6" strokeWidth="3" />
              <text x="177" y="80" textAnchor="middle" fill="#9fb0c6" fontSize="10">USB</text>

              <rect x="205" y="52" width="145" height="76" rx="8" fill="#1b2b44" stroke="#ff7a3d" />
              <text x="277" y="82" textAnchor="middle" fill="#e8eef7" fontSize="12" fontWeight="600">USB-to-RS485</text>
              <text x="277" y="100" textAnchor="middle" fill="#ff7a3d" fontSize="11">Galvanic Isolation</text>
              <text x="277" y="116" textAnchor="middle" fill="#9fb0c6" fontSize="10">[120Ω End Term]</text>

              {/* A & B Twisted Pair Bus */}
              <line x1="350" y1="76" x2="825" y2="76" stroke="#ff7a3d" strokeWidth="2.5" />
              <line x1="350" y1="104" x2="825" y2="104" stroke="#5aa9ff" strokeWidth="2.5" />
              <text x="385" y="69" fill="#ff7a3d" fontSize="11" fontWeight="600">A (+ / D+)</text>
              <text x="385" y="121" fill="#5aa9ff" fontSize="11" fontWeight="600">B (− / D−)</text>

              {/* Slaves */}
              {[
                { x: 455, id: 'Device 1', sub: 'Slave ID 1' },
                { x: 590, id: 'Device 2', sub: 'Slave ID 2' },
                { x: 725, id: 'Device 3', sub: 'Slave ID 3 [120Ω]' },
              ].map((d) => (
                <g key={d.id}>
                  <line x1={d.x + 35} y1="76" x2={d.x + 35} y2="132" stroke="#ff7a3d" strokeWidth="1.5" />
                  <line x1={d.x + 55} y1="104" x2={d.x + 55} y2="132" stroke="#5aa9ff" strokeWidth="1.5" />
                  <rect x={d.x} y="132" width="110" height="44" rx="6" fill="#131c2a" stroke="#293850" />
                  <text x={d.x + 55} y="151" textAnchor="middle" fill="#e8eef7" fontSize="11.5" fontWeight="600">{d.id}</text>
                  <text x={d.x + 55} y="167" textAnchor="middle" fill="#6fd08c" fontSize="10.5">{d.sub}</text>
                </g>
              ))}
            </svg>
          </div>
          <div className="mb-grid-2" style={{ marginTop: 12 }}>
            <div className="note warn">
              <strong>Engineering Precautions:</strong>
              <ul style={{ margin: '6px 0 0', paddingInlineStart: 18 }}>
                <li>A/B terminal naming varies by manufacturer — verify polarity in the datasheet.</li>
                <li>Use shielded twisted-pair RS485 cable; avoid star wiring.</li>
                <li>Terminate with 120Ω only at the two physical ends of the bus.</li>
                <li>Never connect RS485 lines directly to USB or MCU GPIO pins without a transceiver.</li>
              </ul>
            </div>
            <div className="note">
              <strong>Bus Limits & Isolation:</strong>
              <ul style={{ margin: '6px 0 0', paddingInlineStart: 18 }}>
                <li>Max cable length: ~1200 m at lower baud rates (e.g., 9600 bps).</li>
                <li>Standard transceivers support 32 unit loads (up to 256 with 1/8-load chips).</li>
                <li>Use galvanically isolated USB-to-RS485 adapters on VFD/switchgear panels.</li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Curriculum Navigator + Active Lesson */}
      <div className="mb-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0 }}>Modbus Learning Centre ({completedCount}/{MODBUS_CURRICULUM.length} Completed)</h2>
            <small className="dim">Official Reference: Modbus Application Protocol V1.1b3 &amp; Serial Line V1.02</small>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={levelFilter === lvl ? 'pri' : ''}
                onClick={() => setLevelFilter(lvl)}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 8, borderBottom: '1px solid var(--ln)' }}>
          {filtered.map((l) => {
            const active = l.id === activeLesson.id;
            const done = Boolean(doneMap[l.id]);
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => selectLesson(l.id)}
                style={{
                  flex: '0 0 auto',
                  background: active ? '#1d4ed8' : 'var(--p2)',
                  borderColor: active ? '#3b82f6' : done ? 'var(--ok)' : 'var(--ln)',
                  color: active ? '#fff' : 'var(--ink)',
                  fontSize: 13,
                  padding: '6px 10px',
                }}
              >
                {done ? '✓ ' : ''}{l.order}. {l.title}
              </button>
            );
          })}
        </div>

        {/* Lesson Content */}
        <article style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span className="mb-badge">{activeLesson.level} · Topic {activeLesson.order}/52</span>
              <h2 style={{ margin: '6px 0 4px' }}>{activeLesson.title}</h2>
            </div>
            <button
              type="button"
              className={doneMap[activeLesson.id] ? 'pri' : ''}
              onClick={() => S.toggleModbusLesson(activeLesson.id)}
            >
              {doneMap[activeLesson.id] ? '✓ Completed' : 'Mark Topic Complete'}
            </button>
          </div>

          <div className="mb-grid-2" style={{ marginTop: 12 }}>
            <div className="mb-subcard">
              <h3>Definition &amp; Architecture</h3>
              <p>{activeLesson.definition}</p>
              <p className="dim">{activeLesson.architecture}</p>
            </div>
            <div className="mb-subcard">
              <h3>Technical Diagram: {activeLesson.diagramTitle}</h3>
              <pre className="ser" style={{ borderRadius: 6, margin: 0 }}>{activeLesson.diagramAscii}</pre>
            </div>
          </div>

          <div className="mb-grid-2" style={{ marginTop: 12 }}>
            <div className="mb-subcard">
              <h3>Worked Example</h3>
              <p>{activeLesson.workedExample}</p>
              <h3>Practical Exercise</h3>
              <p>{activeLesson.practicalExercise}</p>
              {activeLesson.codeExample && (
                <>
                  <h3>Code Example</h3>
                  <pre className="ser" style={{ borderRadius: 6 }}>{activeLesson.codeExample}</pre>
                </>
              )}
            </div>
            <div className="mb-subcard">
              <h3>Troubleshooting</h3>
              <ul>
                {activeLesson.troubleshooting.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
              <h3>5 Interview Questions</h3>
              <ol>
                {activeLesson.interviewQuestions.map((q, i) => <li key={i}>{q}</li>)}
              </ol>
              <h3>Assignment</h3>
              <p>{activeLesson.assignment}</p>
            </div>
          </div>

          {/* 5 MCQs */}
          <div className="mb-subcard" style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ margin: 0 }}>Knowledge Assessment (5 MCQs)</h3>
              {quizMap[activeLesson.id] !== undefined && (
                <span className="mb-badge ok">Best Score: {quizMap[activeLesson.id]}/5</span>
              )}
            </div>
            {activeLesson.mcqs.map((m, idx) => (
              <fieldset key={idx} style={{ marginTop: 10 }}>
                <legend>{idx + 1}. {m.q}</legend>
                {m.options.map((opt, oi) => {
                  const chosen = quizAns[idx] === oi;
                  const cls = quizSubmitted ? (oi === m.answer ? 'yes' : chosen ? 'no' : '') : '';
                  return (
                    <label key={oi} className={cls}>
                      <input
                        type="radio"
                        name={`mb-q-${activeLesson.id}-${idx}`}
                        checked={chosen}
                        onChange={() => setQuizAns((p) => ({ ...p, [idx]: oi }))}
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
                {quizSubmitted && <small className="dim" style={{ marginTop: 4 }}>{m.explanation}</small>}
              </fieldset>
            ))}
            <div style={{ marginTop: 12 }}>
              <button type="button" className="pri" onClick={submitQuiz}>Submit Assessment</button>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

'use client';
import { useState } from 'react';
import { DV_LABS } from '@/engine/deltav/curriculum';
import { useDeltaV } from '@/state/deltavStore';

export default function Missions() {
  const { activeLabId, completedMissions, passedQuizzes, openMission, submitQuiz, setPage } = useDeltaV();
  const lab = DV_LABS.find((l) => l.id === activeLabId) ?? DV_LABS[0]!;
  const [selectedLevelIdx, setSelectedLevelIdx] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<{ score: number; passed: boolean; awarded: number } | null>(null);

  const level = lab.levels[selectedLevelIdx] ?? lab.levels[0]!;
  const prevLevel = selectedLevelIdx > 0 ? lab.levels[selectedLevelIdx - 1] : null;
  const levelUnlocked = !prevLevel || passedQuizzes[prevLevel.quiz.id] !== undefined;

  const handleQuizSubmit = () => {
    const qs = level.quiz.questions;
    const correct = qs.filter((q) => quizAnswers[q.id] === q.correctIndex).length;
    const score = Math.round((correct / qs.length) * 100);
    const res = submitQuiz(level.quiz.id, score, level.quiz.passScore);
    setQuizResult({ score, ...res });
  };

  return (
    <div className="split">
      <aside>
        <div className="pad">
          <button className="lnk" onClick={() => setPage('home')}>← Back to GridLab Home</button>
          <h2 style={{ margin: '8px 0 4px' }}>{lab.name}</h2>
          <p className="dim">{lab.levels.length} levels · {lab.levels.reduce((s, l) => s + l.missions.length, 0)} missions</p>
        </div>
        <ol className="lst">
          {lab.levels.map((lv, idx) => {
            const prev = idx > 0 ? lab.levels[idx - 1] : null;
            const unlocked = !prev || passedQuizzes[prev.quiz.id] !== undefined;
            const doneCount = lv.missions.filter((m) => completedMissions.includes(m.id)).length;
            return (
              <li key={lv.id}>
                <button
                  aria-current={idx === selectedLevelIdx}
                  onClick={() => { setSelectedLevelIdx(idx); setQuizAnswers({}); setQuizResult(null); }}
                >
                  <i className={passedQuizzes[lv.quiz.id] !== undefined ? 'dn' : ''}>{lv.number}</i>
                  <span>
                    {lv.title} {!unlocked ? '🔒' : ''}
                    <small>{doneCount}/{lv.missions.length} missions</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>

      <article className="les">
        <header className="ph">
          <div>
            <p className="dim">Level {level.number} of {lab.levels.length}</p>
            <h1>{level.title}</h1>
          </div>
          {!levelUnlocked && (
            <span className="note warn">Pass Level {prevLevel?.number} Quiz to unlock this level.</span>
          )}
        </header>

        <h2>Missions ({level.missions.length})</h2>
        <div className="dv-mission-list">
          {level.missions.map((m) => {
            const done = completedMissions.includes(m.id);
            return (
              <div key={m.id} className="dv-mission-card">
                <div className="dv-mission-head">
                  <b>Mission {m.number}: {m.title}</b>
                  <span className={done ? 'dv-tag open' : 'dv-tag'}>{done ? 'Completed' : `+${m.points} pts`}</span>
                </div>
                <p>{m.objective}</p>
                <p className="dim" style={{ fontSize: 13 }}>Required: {m.requiredComponents.join(', ')}</p>
                <button
                  className="pri"
                  disabled={!levelUnlocked}
                  onClick={() => openMission(lab.id, m.id)}
                >
                  {done ? 'Replay Mission' : 'Start Mission in Workspace'}
                </button>
              </div>
            );
          })}
        </div>

        <section className="dv-quiz-box">
          <h2>{level.quiz.title} (Pass: {level.quiz.passScore}%)</h2>
          {passedQuizzes[level.quiz.id] !== undefined && (
            <p className="dv-tag open">Passed (Best: {passedQuizzes[level.quiz.id]}%)</p>
          )}
          {level.quiz.questions.map((q, qi) => (
            <fieldset key={q.id}>
              <legend>{qi + 1}. {q.question}</legend>
              {q.options.map((opt, oi) => {
                const chosen = quizAnswers[q.id] === oi;
                const cls = quizResult
                  ? oi === q.correctIndex ? 'yes' : chosen ? 'no' : ''
                  : '';
                return (
                  <label key={opt} className={cls}>
                    <input
                      type="radio"
                      name={q.id}
                      checked={chosen}
                      onChange={() => setQuizAnswers({ ...quizAnswers, [q.id]: oi })}
                    />
                    {opt}
                  </label>
                );
              })}
              {quizResult && <p className="dim">{q.explanation}</p>}
            </fieldset>
          ))}
          <div className="dv-hero-actions">
            <button
              className="pri"
              disabled={!levelUnlocked || Object.keys(quizAnswers).length < level.quiz.questions.length}
              onClick={handleQuizSubmit}
            >
              Submit Quiz
            </button>
            {quizResult && (
              <span role="status">
                Score: {quizResult.score}% — {quizResult.passed ? `Passed! (+${quizResult.awarded} pts)` : 'Try again to unlock next level.'}
              </span>
            )}
          </div>
        </section>
      </article>
    </div>
  );
}

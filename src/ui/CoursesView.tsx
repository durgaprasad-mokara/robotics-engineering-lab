'use client';
import { useState } from 'react';
import { AZ_COURSES, azCompletionStats, buildAzTrainerPrompt, type LearningLevel } from '@/engine/coursesAZ';
import { PART_NAMES_I18N, tr } from '@/engine/i18n';
import { LANGS } from '@/engine/lessons';
import { PART } from '@/engine/parts';
import { download } from '@/platform/download';
import { useDeltaV } from '@/state/deltavStore';
import { useApp } from '@/state/store';
import Assistant from './Assistant';
import { Tabs } from './bits';
import TopicDiagram from './TopicDiagrams';

export default function CoursesView() {
  const { lang, progress } = useApp();
  const S = useApp.getState();
  const t = tr(lang);

  const coursesDone = progress.coursesDone ?? {};
  const coursesQuiz = progress.coursesQuiz ?? {};
  const allTopics = AZ_COURSES.flatMap((c) => c.modules.flatMap((m) => m.topics));
  const initialTopicId = progress.lastCourseTopic && allTopics.some((x) => x.id === progress.lastCourseTopic)
    ? progress.lastCourseTopic
    : 'c1-voltage';

  const [selectedTopicId, setSelectedTopicId] = useState(initialTopicId);
  const [levelFilter, setLevelFilter] = useState<'All' | LearningLevel>('All');
  const [mcqAns, setMcqAns] = useState<Record<number, number>>({});
  const [showTrainer, setShowTrainer] = useState(true);
  const setDvPage = useDeltaV((s) => s.setPage);
  const [savedTopics, setSavedTopics] = useState<Record<string, boolean>>(() => {
    if (typeof localStorage === 'undefined') return {};
    try { return JSON.parse(localStorage.getItem('ev_saved_topics') || '{}'); } catch { return {}; }
  });
  const toggleSavedTopic = (id: string) => {
    const next = { ...savedTopics };
    if (next[id]) delete next[id]; else next[id] = true;
    setSavedTopics(next);
    if (typeof localStorage !== 'undefined') try { localStorage.setItem('ev_saved_topics', JSON.stringify(next)); } catch { /* ignore */ }
  };
  const [notes, setNotes] = useState<Record<string, string>>(() => {
    if (typeof localStorage === 'undefined') return {};
    try { return JSON.parse(localStorage.getItem('ev_topic_notes') || '{}'); } catch { return {}; }
  });

  let curCourse = AZ_COURSES[0]!;
  let curMod = curCourse.modules[0]!;
  let curTopic = curMod.topics[0]!;
  for (const c of AZ_COURSES) {
    for (const m of c.modules) {
      for (const tp of m.topics) {
        if (tp.id === selectedTopicId) { curCourse = c; curMod = m; curTopic = tp; }
      }
    }
  }

  const pickTopic = (id: string) => {
    setSelectedTopicId(id);
    setMcqAns({});
    S.setLastCourseTopic(id);
  };

  const saveNote = (text: string) => {
    const next = { ...notes, [curTopic.id]: text };
    setNotes(next);
    if (typeof localStorage !== 'undefined') try { localStorage.setItem('ev_topic_notes', JSON.stringify(next)); } catch { /* ignore */ }
  };

  const azStats = azCompletionStats();
  const doneCount = allTopics.filter((x) => coursesDone[x.id]).length;
  const trainerPrompt = buildAzTrainerPrompt(curCourse, curMod, curTopic, lang);
  const partLabel = (pid: string) => PART_NAMES_I18N[lang][pid] ?? PART[pid]?.name ?? pid;
  const sample = curTopic.content[lang];

  const downloadNotes = () => {
    const body = `# ${curTopic.title[lang]}\n\n## Definition\n${sample.definition}\n\n## Working Principle\n${sample.workingPrinciple}\n\n## Formulas\n${sample.formulas}\n\n## Summary\n${sample.summary}\n`;
    download(`${curTopic.id}-notes.md`, body);
  };

  return (
    <div className="split" lang={lang}>
      <aside>
        <div className="pad">
          <b>Engineering Lab · {doneCount} / {azStats.totalTopics}</b>
          <div className="bar2"><b style={{ width: `${(doneCount / azStats.totalTopics) * 100}%` }} /></div>
          <p className="dim" style={{ fontSize: 12 }}>
            Learn. Understand. Experiment. Build. Innovate.
          </p>
          <select aria-label="Filter by level" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value as 'All' | LearningLevel)} style={{ width: '100%', marginTop: 4 }}>
            <option value="All">All Levels ({azStats.totalTopics})</option>
            {(['Beginner', 'Basic', 'Intermediate', 'Advanced', 'Professional'] as LearningLevel[]).map((lv) => (
              <option key={lv} value={lv}>{lv}</option>
            ))}
          </select>
        </div>

        {AZ_COURSES.map((c) => {
          const cTopics = c.modules.flatMap((m) => m.topics).filter((x) => levelFilter === 'All' || x.level === levelFilter);
          if (!cTopics.length) return null;
          const cDone = cTopics.filter((x) => coursesDone[x.id]).length;
          return (
            <details key={c.id} open={c.id === curCourse.id}>
              <summary className="pad" style={{ cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#93c5fd' }}>
                {c.number}. {c.title[lang]} <small className="dim">({cDone}/{cTopics.length})</small>
              </summary>
              {c.modules.map((m) => {
                const mTopics = m.topics.filter((x) => levelFilter === 'All' || x.level === levelFilter);
                if (!mTopics.length) return null;
                return (
                  <div key={m.id}>
                    <div style={{ padding: '2px 14px', fontSize: 11, color: 'var(--dim)' }}>{m.title[lang]}</div>
                    <ol className="lst">
                      {mTopics.map((tp) => (
                        <li key={tp.id}>
                          <button aria-current={tp.id === curTopic.id} onClick={() => pickTopic(tp.id)}>
                            <i className={coursesDone[tp.id] ? 'dn' : ''}>{coursesDone[tp.id] ? '✓' : tp.number}</i>
                            <span>
                              {tp.title[lang]} {savedTopics[tp.id] ? '🔖' : ''}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })}
            </details>
          );
        })}
      </aside>

      <article className="les">
        <header className="ph">
          <div>
            <p className="dim" style={{ margin: '0 0 4px', fontSize: 13 }}>
              {curCourse.number}. {curCourse.title[lang]} → {curMod.title[lang]} · <span className="dv-tag">{curTopic.level}</span> · ~{curTopic.estimatedMinutes} min
            </p>
            <h1>{curTopic.number}. {curTopic.title[lang]}</h1>
          </div>
          <Tabs
            label="Language"
            items={LANGS.map((l) => [l.id, l.name])}
            value={lang}
            on={(l) => S.set({ lang: l })}
          />
        </header>

        <div className="qs" style={{ marginBottom: 14 }}>
          <button className="pri" onClick={() => setShowTrainer(!showTrainer)}>
            {showTrainer ? t.courseHideTrainer : t.courseStartTrainer}
          </button>
          <button onClick={() => toggleSavedTopic(curTopic.id)}>
            {savedTopics[curTopic.id] ? 'Saved 🔖' : 'Save Lesson'}
          </button>
          <button onClick={downloadNotes}>Download Lesson Notes (.md)</button>
          <button onClick={() => S.go('calculators')}>{t.nav.calculators}</button>
          <button onClick={() => { setDvPage('home'); S.go('deltav'); }}>{t.nav.deltav}</button>
          {curTopic.projectId && (
            <button onClick={() => S.load(curTopic.projectId!)}>{t.courseOpenBench}</button>
          )}
          {curTopic.partIds?.map((pid) => (
            <button key={pid} onClick={() => S.go('components', pid)}>
              {t.coursePinout3D}: {partLabel(pid)}
            </button>
          ))}
        </div>

        {showTrainer && (
          <div className="askbox" style={{ marginBottom: 16 }}>
            <Assistant
              systemOverride={trainerPrompt}
              topic={{
                id: curTopic.id,
                courseTitle: curCourse.title[lang],
                moduleTitle: curMod.title[lang],
                title: curTopic.title[lang],
                content: curTopic.content[lang],
              }}
            />
          </div>
        )}

        {sample ? (
          <>
            <section><h2>1. Topic Introduction</h2><p>{sample.intro}</p></section>
            <section><h2>2. Definition</h2><p>{sample.definition}</p></section>
            <section><h2>3. Why Do We Use It?</h2><p>{sample.whyUse}</p></section>
            <section><h2>4. Working Principle</h2><p style={{ whiteSpace: 'pre-line' }}>{sample.workingPrinciple}</p></section>
            <section><h2>5. Types &amp; Classifications</h2><p style={{ whiteSpace: 'pre-line' }}>{sample.types}</p></section>
            <section><h2>6. Units, Ratings &amp; Specifications</h2><p style={{ whiteSpace: 'pre-line' }}>{sample.unitsSpecs}</p></section>

            <section>
              <h2>7. Technical Diagram</h2>
              <TopicDiagram kind={curTopic.diagram} caption={sample.diagramCaption} />
            </section>

            <section>
              <h2>8. Real-Time Examples</h2>
              <ul>{sample.examples3.map((ex) => <li key={ex}>{ex}</li>)}</ul>
            </section>

            <section><h2>9. Real Industrial Case Study</h2><p>{sample.caseStudy}</p></section>
            <section><h2>10. Practical Demonstration</h2><p style={{ whiteSpace: 'pre-line' }}>{sample.practicalDemo}</p></section>
            <section><h2>11. Calculations &amp; Formulas</h2><p style={{ whiteSpace: 'pre-line' }}>{sample.formulas}</p></section>

            <section>
              <h2>12. Comparison</h2>
              <table>
                <thead><tr>{sample.comparisonHeaders.map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                  {sample.comparisonRows.map((r) => (
                    <tr key={r.feature}><td><b>{r.feature}</b></td><td>{r.a}</td><td>{r.b}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section><h2>13. Advantages &amp; Limitations</h2><p>{sample.prosCons}</p></section>
            <section><h2>14. Safety Precautions</h2><p className="safe">{sample.safety}</p></section>
            <section><h2>15. Troubleshooting</h2><p>{sample.troubleshooting}</p></section>

            <section>
              <h2>16. Interview Preparation (5 Q&amp;A)</h2>
              {sample.interview.map((qa, idx) => (
                <div key={idx} style={{ marginBottom: 8 }}>
                  <b>Q{idx + 1}: {qa.q}</b>
                  <p style={{ margin: '2px 0 0' }}>{qa.a}</p>
                </div>
              ))}
            </section>

            <section>
              <h2>17. Knowledge Assessment (5 Questions)</h2>
              {sample.mcqs.map((q, i) => (
                <fieldset key={q.q}>
                  <legend>{i + 1}. {q.q}</legend>
                  {q.options.map((opt, oi) => (
                    <label
                      key={opt}
                      className={mcqAns[i] === undefined ? '' : oi === q.correct ? 'yes' : mcqAns[i] === oi ? 'no' : ''}
                    >
                      <input
                        type="radio"
                        name={`az-${curTopic.id}-${i}`}
                        checked={mcqAns[i] === oi}
                        onChange={() => {
                          const next = { ...mcqAns, [i]: oi };
                          setMcqAns(next);
                          if (Object.keys(next).length === sample.mcqs.length) {
                            const score = Math.round((sample.mcqs.filter((m, j) => next[j] === m.correct).length / sample.mcqs.length) * 100);
                            S.recordMultilingualQuiz(curTopic.id, score);
                          }
                        }}
                      />
                      {opt}
                    </label>
                  ))}
                  {mcqAns[i] !== undefined && <p className="dim">{q.why}</p>}
                </fieldset>
              ))}
              {coursesQuiz[curTopic.id] !== undefined && (
                <p className="dim">
                  Best Score: {coursesQuiz[curTopic.id]}% ·{' '}
                  <button className="lnk" onClick={() => setMcqAns({})}>Retry Quiz</button>
                </p>
              )}
            </section>

            <section><h2>18. Practical Assignment</h2><p>{sample.assignment}</p></section>
            <section><h2>19. Topic Summary</h2><p>{sample.summary}</p></section>
            <section><h2>20. Next Topic</h2><p>{sample.nextTopicNote}</p></section>
          </>
        ) : (
          <div className="note" style={{ marginBottom: 16 }}>
            <b>Structured Topic Outline (Awaiting Full 20-Section Authoring):</b>
            <p>
              Course: {curCourse.title[lang]} · Module: {curMod.title[lang]} · Topic #{curTopic.number}: {curTopic.title[lang]}
            </p>
            {curTopic.prerequisite && <p className="dim">Prerequisite: {curTopic.prerequisite}</p>}
            <p className="dim">Use the AI Engineering Trainer above to study this topic interactively in English, తెలుగు, or हिन्दी, or select one of the ★ flagship topics (Electricity, Voltage, Current, Resistance, AC &amp; DC) in Course 1.</p>
          </div>
        )}

        <section style={{ marginTop: 16 }}>
          <h2>Personal Study Notes</h2>
          <textarea
            value={notes[curTopic.id] ?? ''}
            onChange={(e) => saveNote(e.target.value)}
            placeholder="Write your notes for this topic (saved locally)..."
            style={{ width: '100%', minHeight: 80, padding: 8, borderRadius: 6, border: '1px solid var(--ln)', background: '#0b1322', color: '#e2e8f0' }}
          />
        </section>

        <footer className="fin">
          <button className={coursesDone[curTopic.id] ? '' : 'pri'} onClick={() => S.toggleMultilingualTopic(curTopic.id)}>
            {coursesDone[curTopic.id] ? t.courseMarkNotDone : t.courseConfirmDay}
          </button>
          {curTopic.nextTopicId && (
            <button onClick={() => pickTopic(curTopic.nextTopicId!)}>Next Topic →</button>
          )}
        </footer>
      </article>
    </div>
  );
}

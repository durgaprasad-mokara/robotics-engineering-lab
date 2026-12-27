'use client';
import { useEffect, useRef, useState } from 'react';
import { buildTrainerPrompt, COURSE_DAYS, COURSE_LANGS, DAILY_SCHEDULE, SAFETY_RULES } from '@/engine/course';
import { PART_NAMES_I18N, tr } from '@/engine/i18n';
import { PART } from '@/engine/parts';
import { useApp } from '@/state/store';
import Assistant from './Assistant';
import { Tabs } from './bits';

export default function Course() {
  const { progress, lang } = useApp();
  const S = useApp.getState();
  const t = tr(lang);
  const courseDays = progress.courseDays ?? {};
  const courseTopics = progress.courseTopics ?? {};

  const nextIncomplete = COURSE_DAYS.find((d) => !courseDays[d.day])?.day ?? 1;
  const [dayNum, setDayNum] = useState(nextIncomplete);
  const [showTrainer, setShowTrainer] = useState(true);
  const [showSafety, setShowSafety] = useState(false);
  const touched = useRef(false);

  useEffect(() => {
    if (!touched.current) setDayNum(nextIncomplete);
  }, [nextIncomplete]);

  const day = COURSE_DAYS[dayNum - 1] ?? COURSE_DAYS[0]!;
  const completedCount = Object.keys(courseDays).length;
  const completedTopics = day.topics.filter((tp) => !!courseTopics[`${day.day}:${tp}`]);
  const trainerPrompt = buildTrainerPrompt(day, lang, completedTopics);

  const pickDay = (d: number) => {
    touched.current = true;
    setDayNum(d);
  };

  const partLabel = (pid: string) => PART_NAMES_I18N[lang][pid] ?? PART[pid]?.name ?? pid;
  const weeks = [1, 2, 3, 4] as const;

  return (
    <div className="split" lang={lang}>
      <aside>
        <div className="pad">
          <b>{completedCount} / 30</b>
          <div className="bar2"><b style={{ width: `${(completedCount / 30) * 100}%` }} /></div>
          <p className="dim">90 hrs (3 hrs/day) · Day {nextIncomplete}</p>
          <button className="lnk" onClick={() => setShowSafety(!showSafety)}>
            {showSafety ? t.courseHideSafety : t.courseSafetyRules}
          </button>
          {showSafety && (
            <ul className="safe" style={{ marginTop: 8, fontSize: 13 }}>
              {SAFETY_RULES.map((r) => <li key={r}>{r}</li>)}
            </ul>
          )}
        </div>
        {weeks.map((w) => {
          const daysInWeek = COURSE_DAYS.filter((d) => d.week === w);
          return (
            <div key={w}>
              <div className="pad" style={{ paddingBottom: 4, fontSize: 12, color: 'var(--dim)', fontWeight: 600 }}>
                WEEK {w}
              </div>
              <ol className="lst days">
                {daysInWeek.map((d) => (
                  <li key={d.day}>
                    <button aria-current={d.day === day.day} onClick={() => pickDay(d.day)}>
                      <i className={courseDays[d.day] ? 'dn' : ''}>{d.day}</i>
                      <span>
                        {d.title}
                        {courseDays[d.day] ? <small>{t.courseCompleted}</small> : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </aside>

      <article className="les">
        <header className="ph">
          <div>
            <p className="dim" style={{ margin: '0 0 4px', fontSize: 13 }}>{day.weekTitle}</p>
            <h1>DAY {day.day} – {day.title}</h1>
          </div>
          <Tabs
            label="Explanation language"
            items={COURSE_LANGS.map((l) => [l.id, l.label])}
            value={lang}
            on={(l) => S.set({ lang: l })}
          />
        </header>

        <section style={{ marginBottom: 16 }}>
          <h2>{t.courseSchedule}</h2>
          <div className="two">
            {DAILY_SCHEDULE.map((s) => (
              <div key={s.num} style={{ padding: '8px 12px', border: '1px solid var(--ln)', borderRadius: 6, marginBottom: 8 }}>
                <b>Session {s.num}: {s.title} ({s.minutes} min)</b>
                <p className="dim" style={{ margin: '4px 0 0', fontSize: 13 }}>{s.items.join(' • ')}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginBottom: 16 }}>
          <h2>{t.courseTopics} ({completedTopics.length} / {day.topics.length})</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 6 }}>
            {day.topics.map((tp) => {
              const checked = !!courseTopics[`${day.day}:${tp}`];
              return (
                <label key={tp} className="ck" style={{ padding: '4px 6px', border: '1px solid var(--ln)', borderRadius: 4 }}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => S.toggleCourseTopic(day.day, tp)}
                  />
                  <span>{tp}</span>
                </label>
              );
            })}
          </div>
        </section>

        {day.components && (
          <section style={{ marginBottom: 16 }}>
            <h2>{t.courseComponents}</h2>
            <p>{day.components.join(', ')}</p>
          </section>
        )}

        <section style={{ marginBottom: 16 }}>
          <h2>{t.coursePractical}</h2>
          <ul>{day.practical.map((p) => <li key={p}>{p}</li>)}</ul>
          <h2>{t.courseAssignment}</h2>
          <p>{day.assignment}</p>
          {day.deliverables && (
            <>
              <h2>{t.courseDeliverables}</h2>
              <ul>{day.deliverables.map((d) => <li key={d}>{d}</li>)}</ul>
            </>
          )}
        </section>

        <div className="qs" style={{ marginBottom: 12 }}>
          <button className="pri" onClick={() => setShowTrainer(!showTrainer)}>
            {showTrainer ? t.courseHideTrainer : `${t.courseStartTrainer} (Day ${day.day})`}
          </button>
          {day.projectId && (
            <button onClick={() => S.load(day.projectId!)}>{t.courseOpenBench}</button>
          )}
          {day.partIds?.map((pid) => (
            <button key={pid} onClick={() => S.go('components', pid)}>
              {t.coursePinout3D}: {partLabel(pid)}
            </button>
          ))}
        </div>

        {showTrainer && (
          <div className="askbox">
            <Assistant systemOverride={trainerPrompt} />
          </div>
        )}

        <footer className="fin">
          {courseDays[day.day] ? (
            <>
              <span>{t.courseCompleted} {new Date(courseDays[day.day]!).toLocaleDateString()}</span>
              <button onClick={() => S.completeCourseDay(day.day, false)}>{t.courseMarkNotDone}</button>
            </>
          ) : (
            <button
              className="pri"
              onClick={() => {
                S.completeCourseDay(day.day, true);
                S.say(`Day ${day.day} — ${t.courseCompleted}`);
              }}
            >
              {t.courseConfirmDay} ({day.day})
            </button>
          )}
          {day.day < 30 && (
            <button onClick={() => pickDay(day.day + 1)}>{t.courseGoToDay} ({day.day + 1})</button>
          )}
        </footer>
      </article>
    </div>
  );
}

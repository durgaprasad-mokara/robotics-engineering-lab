'use client';
import { useEffect, useState } from 'react';
import { tr } from '@/engine/i18n';
import { type Lang, LANGS } from '@/engine/lessons';
import { boot, useApp, type View } from '@/state/store';
import Bench from './Bench';
import Course from './Course';
import CoursesView from './CoursesView';
import DeltaVApp from './deltav/DeltaVApp';
import LearningView from './LearningView';
import LinksView from './LinksView';
import SettingsView from './SettingsView';
import { Academy, Blueprint, Calculators, Circuits, Components, Projects } from './Views';

const ALL_KEYS: View[] = ['bench', 'components', 'circuits', 'calculators', 'academy', 'course', 'courses', 'learning', 'deltav', 'links', 'projects', 'blueprint'];

export default function App() {
  const { view, project, dirty, toast, lang, settings } = useApp(), S = useApp.getState();
  const t = tr(lang);
  const [up, setUp] = useState(false);

  const visibleKeys = ALL_KEYS.filter((k) => {
    if (k === 'academy') return settings.showAcademy;
    if (k === 'course') return settings.showCourse30;
    if (k === 'courses') return settings.showCourses12;
    if (k === 'learning') return settings.showLearning;
    if (k === 'deltav') return settings.showDeltaV;
    if (k === 'links') return settings.showLinks;
    if (k === 'blueprint') return settings.showBlueprint;
    return true;
  });

  useEffect(() => {
    boot();
    setUp(true);
    const h = () => {
      const v = location.hash.slice(1) as View;
      if ([...ALL_KEYS, 'settings'].includes(v)) useApp.setState({ view: v });
    };
    addEventListener('hashchange', h);
    return () => removeEventListener('hashchange', h);
  }, []);

  return (
    <div className="app">
      <header className="top">
        <a className="brand" href="#bench" onClick={(e) => { e.preventDefault(); S.go('bench'); }} title="Learn. Understand. Experiment. Build. Innovate.">
          <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
            <rect x="7" y="7" width="14" height="14" rx="2" fill="#ff7a3d" />
            <path d="M10 2v5M14 2v5M18 2v5M10 21v5M14 21v5M18 21v5M2 10h5M2 14h5M2 18h5M21 10h5M21 14h5M21 18h5" stroke="#5aa9ff" strokeWidth="1.8" />
          </svg>
          Engineering Lab
        </a>
        <nav aria-label="Main">
          {visibleKeys.map((k) => (
            <button key={k} aria-current={view === k ? 'page' : undefined} onClick={() => S.go(k)}>
              {t.nav[k]}
            </button>
          ))}
        </nav>
        <div className="cur">
          <select aria-label="Language" value={lang} onChange={(e) => S.set({ lang: e.target.value as Lang })} style={{ width: 'auto' }}>
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <button aria-current={view === 'settings' ? 'page' : undefined} onClick={() => S.go('settings')} title={t.nav.settings}>
            ⚙ {t.nav.settings}
          </button>
          <button className="lnk" onClick={() => S.go('projects')} title="Rename or export">{project.name}</button>
          <button onClick={() => void S.save()}>{dirty ? t.saveChanges : t.save}</button>
        </div>
      </header>
      <main>
        {!up ? <p className="pad dim">Loading EngineeringVerse AI…</p>
          : view === 'bench' ? <Bench />
          : view === 'components' ? <Components />
          : view === 'circuits' ? <Circuits />
          : view === 'calculators' ? <Calculators />
          : view === 'academy' ? <Academy />
          : view === 'course' ? <Course />
          : view === 'courses' ? <CoursesView />
          : view === 'learning' ? <LearningView />
          : view === 'deltav' ? <DeltaVApp />
          : view === 'links' ? <LinksView />
          : view === 'settings' ? <SettingsView />
          : view === 'projects' ? <Projects />
          : <Blueprint />}
      </main>
      <div className={`toast ${toast ? 'on' : ''}`} role="status">{toast}</div>
    </div>
  );
}

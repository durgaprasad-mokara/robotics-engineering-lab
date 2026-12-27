'use client';
import { useEffect, useMemo, useState } from 'react';
import { AZ_COURSES } from '@/engine/coursesAZ';
import { tr } from '@/engine/i18n';
import { type Lang, LANGS } from '@/engine/lessons';
import { PARTS } from '@/engine/parts';
import { TEMPLATES } from '@/engine/templates';
import { DASHBOARD_SECTIONS, resolveSectionTopic } from '@/engine/topicAssistant';
import { boot, useApp, type View } from '@/state/store';
import Bench from './Bench';
import Course from './Course';
import CoursesView from './CoursesView';
import DeltaVApp from './deltav/DeltaVApp';
import EmbeddedStudioView from './EmbeddedStudioView';
import FloatingAI from './FloatingAI';
import LearningView from './LearningView';
import LinksView from './LinksView';
import OverviewView from './OverviewView';
import RoboticsView from './RoboticsView';
import SettingsView from './SettingsView';
import { Academy, Blueprint, Calculators, Circuits, Components, Projects } from './Views';

const ALL_VIEWS: View[] = ['overview', 'bench', 'components', 'circuits', 'calculators', 'academy', 'course', 'courses', 'learning', 'deltav', 'links', 'projects', 'blueprint', 'settings', 'robotics', 'embedded'];

interface SearchResult {
  key: string;
  label: string;
  kind: string;
  run: () => void;
}

export default function App() {
  const { view, activeSection, partId, project, projects, progress, dirty, toast, lang, settings } = useApp();
  const S = useApp.getState();
  const t = tr(lang);
  const [up, setUp] = useState(false);
  const [gq, setGq] = useState('');
  const [navOpen, setNavOpen] = useState(true);

  const visibleSections = DASHBOARD_SECTIONS.filter((s) => {
    if (s.id === 'courses') return settings.showCourses12;
    if (s.id === 'learning') return settings.showLearning;
    if (s.id === 'links') return settings.showLinks;
    if (s.id === 'calculators') return settings.showCalculators;
    if (s.id === 'circuits') return settings.showCircuits;
    if (s.id === 'plc') return settings.showPlc;
    if (s.id === 'automotive') return settings.showAutomotive;
    if (s.id === 'robotics') return settings.showRobotics;
    if (s.id === 'comms') return settings.showComms;
    if (s.id === 'iot') return settings.showIot;
    if (s.id === 'embedded') return settings.showEmbedded;
    return true;
  });

  useEffect(() => {
    boot();
    setUp(true);
    const h = () => {
      const v = location.hash.slice(1) as View;
      if (ALL_VIEWS.includes(v)) useApp.setState({ view: v });
    };
    addEventListener('hashchange', h);
    return () => removeEventListener('hashchange', h);
  }, []);

  const activeTopic = useMemo(
    () => resolveSectionTopic(activeSection, lang, partId, progress.lastCourseTopic, progress.lastRoboticsLesson, progress.lastEmbeddedLesson),
    [activeSection, lang, partId, progress.lastCourseTopic, progress.lastRoboticsLesson, progress.lastEmbeddedLesson],
  );

  const searchResults = useMemo<SearchResult[]>(() => {
    const q = gq.trim().toLowerCase();
    if (!q) return [];
    const out: SearchResult[] = [];
    for (const p of PARTS) {
      if (`${p.name} ${p.mpn} ${p.category}`.toLowerCase().includes(q)) {
        out.push({ key: `part-${p.id}`, label: p.name, kind: `Component · ${p.category}`, run: () => { S.go('components', p.id); setGq(''); } });
      }
      if (out.length >= 6) break;
    }
    for (const tpl of TEMPLATES) {
      if (`${tpl.name} ${tpl.problem}`.toLowerCase().includes(q)) {
        out.push({ key: `tpl-${tpl.id}`, label: tpl.name, kind: 'Starter Project', run: () => { S.load(tpl.id); S.go('bench'); setGq(''); } });
      }
      if (out.length >= 10) break;
    }
    for (const c of AZ_COURSES) {
      for (const m of c.modules) {
        for (const tp of m.topics) {
          if (tp.title[lang].toLowerCase().includes(q) || tp.title.en.toLowerCase().includes(q)) {
            out.push({ key: `tp-${tp.id}`, label: tp.title[lang], kind: `Course · ${c.title[lang]}`, run: () => { S.setLastCourseTopic(tp.id); S.goSection('courses'); setGq(''); } });
          }
          if (out.length >= 14) break;
        }
        if (out.length >= 14) break;
      }
      if (out.length >= 14) break;
    }
    return out;
  }, [gq, lang, S]);

  return (
    <div className="app">
      <header className="top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="wb-mini"
            onClick={() => setNavOpen((o) => !o)}
            aria-label={navOpen ? 'Collapse navigation' : 'Expand navigation'}
            title={navOpen ? 'Hide sidebar' : 'Show sidebar'}
          >
            ☰
          </button>
          <a className="brand" href="#overview" onClick={(e) => { e.preventDefault(); S.goSection('overview'); }} title="Learn. Understand. Experiment. Build. Innovate.">
            <svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true">
              <rect x="7" y="7" width="14" height="14" rx="2" fill="#ff7a3d" />
              <path d="M10 2v5M14 2v5M18 2v5M10 21v5M14 21v5M18 21v5M2 10h5M2 14h5M2 18h5M21 10h5M21 14h5M21 18h5" stroke="#5aa9ff" strokeWidth="1.8" />
            </svg>
            Robotics Engineering Lab
          </a>
        </div>

        <div className="cur" style={{ flex: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <div className="wb-gsearch">
            <input
              type="search"
              aria-label="Global search"
              placeholder="Search parts, projects, topics…"
              value={gq}
              onChange={(e) => setGq(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') setGq(''); }}
            />
            {searchResults.length > 0 && (
              <div className="wb-gsearch-dd" role="listbox" aria-label="Search results">
                {searchResults.map((r) => (
                  <button key={r.key} type="button" onClick={r.run}>
                    <span>{r.label}</span>
                    <small>{r.kind}</small>
                  </button>
                ))}
              </div>
            )}
          </div>

          <select
            aria-label="Switch project"
            value={project.template ? `tpl:${project.template}` : `cur:${project.id}`}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'new:blank') { S.blank(); S.goSection('bench'); }
              else if (v.startsWith('tpl:')) { S.load(v.slice(4)); S.goSection('bench'); }
              else if (v.startsWith('saved:')) {
                const p = projects.find((x) => x.id === v.slice(6));
                if (p) { S.open(p); S.goSection('bench'); }
              }
            }}
            style={{ maxWidth: 175 }}
          >
            <option value={`cur:${project.id}`}>{project.name}</option>
            {projects.length > 0 && (
              <optgroup label="Saved Projects">
                {projects.map((p) => <option key={p.id} value={`saved:${p.id}`}>{p.name}</option>)}
              </optgroup>
            )}
            <optgroup label="Starter Projects">
              {TEMPLATES.map((tpl) => <option key={tpl.id} value={`tpl:${tpl.id}`}>{tpl.name}</option>)}
            </optgroup>
            <option value="new:blank">+ New Blank Project</option>
          </select>

          <select aria-label="Language" value={lang} onChange={(e) => S.set({ lang: e.target.value as Lang })} style={{ width: 'auto' }}>
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <button className={dirty ? 'pri' : ''} onClick={() => void S.save()}>{dirty ? t.saveChanges : t.save}</button>
        </div>
      </header>

      <div className="wb-shell">
        {navOpen && (
          <aside className="wb-left-nav" aria-label="Engineering Sections">
            {visibleSections.map((sec) => {
              const active = activeSection === sec.id || (sec.view === view && activeSection === sec.view);
              return (
                <button
                  key={sec.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => S.goSection(sec.id)}
                >
                  {sec.label[lang]}
                </button>
              );
            })}
          </aside>
        )}

        <main className="wb-center">
          {!up ? <p className="pad dim">Loading Engineering Lab…</p>
            : view === 'overview' ? <OverviewView />
            : view === 'bench' ? <Bench />
            : view === 'components' ? <Components />
            : view === 'circuits' ? <Circuits />
            : view === 'calculators' ? <Calculators />
            : view === 'academy' ? <Academy />
            : view === 'course' ? <Course />
            : view === 'courses' ? <CoursesView />
            : view === 'learning' ? <LearningView />
            : view === 'deltav' ? <DeltaVApp />
            : view === 'robotics' ? <RoboticsView />
            : view === 'embedded' ? <EmbeddedStudioView />
            : view === 'links' ? <LinksView />
            : view === 'settings' ? <SettingsView />
            : view === 'projects' ? <Projects />
            : <Blueprint />}
        </main>
      </div>

      <FloatingAI topic={activeTopic} />
      <div className={`toast ${toast ? 'on' : ''}`} role="status">{toast}</div>
    </div>
  );
}

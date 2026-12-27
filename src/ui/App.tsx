'use client';
import { useEffect, useMemo, useState } from 'react';
import { resolveSectionTopic } from '@/engine/topicAssistant';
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
import TopNavbar from './TopNavbar';
import { Academy, Blueprint, Calculators, Circuits, Components, Projects } from './Views';

const ALL_VIEWS: View[] = [
  'overview',
  'bench',
  'components',
  'circuits',
  'calculators',
  'academy',
  'course',
  'courses',
  'learning',
  'deltav',
  'links',
  'projects',
  'blueprint',
  'settings',
  'robotics',
  'embedded',
];

export default function App() {
  const { view, activeSection, partId, progress, toast, lang } = useApp();
  const [up, setUp] = useState(false);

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

  return (
    <div className="app">
      <TopNavbar />

      <main className="wb-center">
        {!up ? <p className="pad dim">Loading Robotics Engineering Lab…</p>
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

      <FloatingAI topic={activeTopic} />
      <div className={`toast ${toast ? 'on' : ''}`} role="status">{toast}</div>
    </div>
  );
}

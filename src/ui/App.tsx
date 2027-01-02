'use client';
import { useEffect, useMemo, useState } from 'react';
import { resolveSectionTopic } from '@/engine/topicAssistant';
import { boot, useApp, type View } from '@/state/store';
import Bench from './Bench';
import Course from './Course';
import CoursesView from './CoursesView';
import DataConverterView from './DataConverterView';
import DeltaVApp from './deltav/DeltaVApp';
import EmbeddedStudioView from './EmbeddedStudioView';
import FloatingAI from './FloatingAI';
import HexAnalyzerView from './HexAnalyzerView';
import Interactive3DLabView from './Interactive3DLabView';
import LearningView from './LearningView';
import LinksView from './LinksView';
import ModbusStudioView from './ModbusStudioView';
import OverviewView from './OverviewView';
import PlatformWorkspaceView from './PlatformWorkspaceView';
import RoboticsView from './RoboticsView';
import SettingsView from './SettingsView';
import TopNavbar from './TopNavbar';
import VideoAcademyView from './VideoAcademyView';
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
  'videoacademy',
  'deltav',
  'links',
  'projects',
  'blueprint',
  'settings',
  'robotics',
  'embedded',
  'modbus',
  'converter',
  'hexanalyzer',
  'workspace',
  'lab3d',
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
        {!up ? <p className="pad dim">Loading ROBOTICS &amp; IoT LAB…</p>
          : view === 'overview' ? <OverviewView />
          : view === 'bench' ? <Bench />
          : view === 'components' ? <Components />
          : view === 'circuits' ? <Circuits />
          : view === 'calculators' ? <Calculators />
          : view === 'academy' ? <Academy />
          : view === 'course' ? <Course />
          : view === 'courses' ? <CoursesView />
          : view === 'learning' ? <LearningView />
          : view === 'videoacademy' ? <VideoAcademyView />
          : view === 'deltav' ? <DeltaVApp />
          : view === 'robotics' ? <RoboticsView />
          : view === 'embedded' ? <EmbeddedStudioView />
          : view === 'modbus' ? <ModbusStudioView />
          : view === 'converter' ? <DataConverterView />
          : view === 'hexanalyzer' ? <HexAnalyzerView />
          : view === 'workspace' ? <PlatformWorkspaceView />
          : view === 'lab3d' ? <Interactive3DLabView />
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
